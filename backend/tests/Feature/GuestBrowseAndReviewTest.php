<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class GuestBrowseAndReviewTest extends TestCase
{
    use RefreshDatabase;

    private int $categoryId;
    private int $approvedProfileId;
    private User $providerUser;
    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['customer', 'provider'] as $role) {
            DB::table('roles')->insert(['name' => $role, 'display_name' => ucfirst($role),
                'created_at' => now(), 'updated_at' => now()]);
        }
        // Round-2 migration categories pehle se sync kar deti hai.
        $this->categoryId = DB::table('categories')->where('slug', 'plumber')->value('id')
            ?? DB::table('categories')->insertGetId([
                'name' => 'Plumber', 'slug' => 'plumber', 'sort_order' => 1, 'is_active' => true,
                'created_at' => now(), 'updated_at' => now(),
            ]);
        $this->providerUser = $this->makeUser('Provider One', '03001000001', 'provider');
        $this->approvedProfileId = $this->makeProfile($this->providerUser, 'approved', true, 31.5204, 74.3587);
        // Pending + inactive providers must never appear in guest browse.
        $pending = $this->makeUser('Pending Provider', '03001000002', 'provider');
        $this->makeProfile($pending, 'pending_review', false, 31.5205, 74.3588);
        $inactive = $this->makeUser('Inactive Provider', '03001000003', 'provider');
        $this->makeProfile($inactive, 'approved', false, 31.5206, 74.3589);
        $this->customer = $this->makeUser('Customer One', '03001000004', 'customer');
    }

    private function makeUser(string $name, string $mobile, string $role): User
    {
        $user = User::create(['name' => $name, 'email' => $mobile.'@example.test', 'mobile' => $mobile,
            'password' => Hash::make('password123'), 'preferred_locale' => 'en']);
        DB::table('role_user')->insert([
            'role_id' => DB::table('roles')->where('name', $role)->value('id'), 'user_id' => $user->id,
        ]);
        return $user;
    }

    private function makeProfile(User $user, string $status, bool $active, float $lat, float $lng): int
    {
        return DB::table('provider_profiles')->insertGetId([
            'user_id' => $user->id, 'category_id' => $this->categoryId,
            'business_name' => $user->name.' Services', 'description' => 'Pipe repair expert',
            'province' => 'Punjab', 'city' => 'Lahore', 'area' => 'Johar Town',
            'latitude' => $lat, 'longitude' => $lng, 'service_radius_km' => 10,
            'skills' => 'pipe fitting', 'experience_years' => 5, 'indicative_rate' => 1500,
            'application_status' => $status, 'is_active' => $active,
            'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    public function test_guest_can_browse_only_approved_active_providers_without_private_fields(): void
    {
        $response = $this->getJson('/api/v1/providers')->assertOk();
        $response->assertJsonCount(1, 'data');
        $response->assertJsonPath('data.0.id', $this->approvedProfileId);
        $json = strtolower(json_encode($response->json()));
        foreach (['mobile', 'latitude', 'longitude', '03001000001'] as $private) {
            $this->assertStringNotContainsString($private, $json);
        }
        $this->getJson('/api/v1/categories')->assertOk();
        $this->getJson('/api/v1/locations')->assertOk()
            ->assertJsonPath('data.provinces.0', 'Punjab')
            ->assertJsonPath('data.cities.0', 'Lahore');
        $this->getJson('/api/v1/providers/'.$this->approvedProfileId)->assertOk();
        $this->getJson('/api/v1/providers/'.$this->approvedProfileId.'/reviews')->assertOk();
    }

    public function test_guest_voice_style_alias_search_and_nearest_sort(): void
    {
        // Messy Roman Urdu speech: service alias + city detected, stop-words ignored.
        $this->getJson('/api/v1/providers?search='.urlencode('mujhe plumber chahiye Lahore mein hoon'))
            ->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/providers?search='.urlencode('نل والا چاہیے'))
            ->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/providers?service=nal&province=Punjab&city=Lahore&area=Johar')
            ->assertOk()->assertJsonCount(1, 'data');
        $near = $this->getJson('/api/v1/providers?lat=31.5204&lng=74.3587')->assertOk();
        $near->assertJsonPath('data.0.distance_km', 0);
        $this->assertStringNotContainsString('latitude', strtolower(json_encode($near->json())));
    }

    public function test_guest_cannot_review_or_comment(): void
    {
        $this->postJson('/api/v1/reviews', ['service_request_id' => 1, 'rating' => 5, 'comment' => 'Great'])
            ->assertUnauthorized();
    }

    public function test_review_requires_customer_role_and_completed_interaction(): void
    {
        $completedId = DB::table('service_requests')->insertGetId([
            'customer_id' => $this->customer->id, 'provider_id' => $this->providerUser->id,
            'title' => 'Pipe repair', 'description' => 'Leak fix', 'location' => 'Johar Town',
            'status' => 'completed', 'created_at' => now(), 'updated_at' => now(),
        ]);
        $pendingId = DB::table('service_requests')->insertGetId([
            'customer_id' => $this->customer->id, 'provider_id' => $this->providerUser->id,
            'title' => 'Pipe repair 2', 'description' => 'Leak fix', 'location' => 'Johar Town',
            'status' => 'pending', 'created_at' => now(), 'updated_at' => now(),
        ]);

        // Provider role cannot review, even for a completed request id.
        $this->actingAs($this->providerUser, 'sanctum')
            ->postJson('/api/v1/reviews', ['service_request_id' => $completedId, 'rating' => 5])
            ->assertForbidden();
        // Customer cannot review an incomplete interaction.
        $this->actingAs($this->customer, 'sanctum')
            ->postJson('/api/v1/reviews', ['service_request_id' => $pendingId, 'rating' => 5])
            ->assertForbidden();
        // Eligible: authenticated customer + own completed interaction.
        $this->actingAs($this->customer, 'sanctum')
            ->postJson('/api/v1/reviews', ['service_request_id' => $completedId, 'rating' => 5, 'comment' => 'Great work'])
            ->assertCreated();
        // Guest can then read the approved review.
        $this->getJson('/api/v1/providers/'.$this->approvedProfileId.'/reviews')
            ->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.customer_name', 'Customer');
    }

    public function test_demo_otp_never_exposed_in_production(): void
    {
        config(['app.env' => 'production', 'app.demo_otp_enabled' => true]);
        $this->postJson('/api/v1/otp/send', ['mobile' => '03009999999', 'purpose' => 'registration'])
            ->assertOk()->assertJsonMissingPath('demo_otp');

        config(['app.env' => 'local', 'app.demo_otp_enabled' => false]);
        $this->postJson('/api/v1/otp/send', ['mobile' => '03009999998', 'purpose' => 'registration'])
            ->assertOk()->assertJsonMissingPath('demo_otp');
    }

    public function test_robots_txt_points_to_env_sitemap(): void
    {
        config(['app.url' => 'https://example.com']);
        $this->get('/robots.txt')->assertOk()
            ->assertSee('Sitemap: https://example.com/sitemap.xml', false);
    }
}
