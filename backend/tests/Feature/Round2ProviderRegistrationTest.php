<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class Round2ProviderRegistrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['customer', 'provider', 'super_admin'] as $role) {
            DB::table('roles')->insert(['name' => $role, 'display_name' => ucfirst($role),
                'created_at' => now(), 'updated_at' => now()]);
        }
        (new CategorySeeder())->run();
    }

    private function registerProvider(array $overrides = []): array
    {
        $response = $this->postJson('/api/v1/auth/register', array_merge([
            'name' => 'Ali Plumber',
            'mobile' => '+92 300-1234567',
            'password' => 'StrongPassword123',
            'password_confirmation' => 'StrongPassword123',
            'role' => 'provider',
            'province' => 'Punjab', 'city' => 'Lahore', 'area' => 'Johar Town',
            'consent' => true,
            'locale' => 'roman',
            'category_slug' => 'plumber',
            'business_name' => 'Ali Plumbing Services',
            'description' => 'Pipe, motor aur tanki ka kaam',
            'skills' => ['Pipe Fitting', 'Water Pump Repair', 'electrician'],
            'experience_years' => 6,
        ], $overrides));
        $response->assertCreated();
        return $response->json();
    }

    public function test_provider_registers_with_multiple_skills_and_pending_profile(): void
    {
        $data = $this->registerProvider();
        $this->assertSame('03001234567', $data['user']['mobile']);
        $this->assertSame('pending_review', $data['provider_profile']['application_status']);
        $this->assertSame(['Pipe Fitting', 'Water Pump Repair', 'electrician'], $data['provider_profile']['skills_list']);
        $this->assertDatabaseCount('provider_skills', 3);
        // Pending provider guest listing mein nahi aana chahiye.
        $this->getJson('/api/v1/providers?category=plumber')->assertOk()->assertJsonCount(0, 'data');
        // Registration notification record ho, popup flag ke sath.
        $token = $data['token'];
        $popup = $this->withToken($token)->getJson('/api/v1/notifications/unread-popup')->assertOk()->json('data');
        $this->assertSame('provider_application_submitted', $popup['type']);
        $this->assertStringContainsString('12 ghante', $popup['data']['message']['roman']);
        $this->assertStringContainsString('12 گھنٹے', $popup['data']['message']['ur']);
    }

    public function test_admin_approval_sends_popup_notification_and_provider_goes_live_in_skill_categories(): void
    {
        $data = $this->registerProvider();
        $profileId = $data['provider_profile']['id'];

        $admin = User::create(['name' => 'Admin', 'email' => 'admin@example.test', 'mobile' => '03009999999',
            'password' => Hash::make('AdminPassword123'), 'preferred_locale' => 'en']);
        DB::table('role_user')->insert(['role_id' => DB::table('roles')->where('name', 'super_admin')->value('id'), 'user_id' => $admin->id]);

        $this->withToken($admin->createToken('test')->plainTextToken)
            ->patchJson("/api/v1/admin/providers/{$profileId}", ['status' => 'approved'])
            ->assertOk();

        $this->defaultHeaders = [];
        auth()->forgetGuards();
        // Provider login (mobile kisi bhi format mein) + approval popup.
        $login = $this->postJson('/api/v1/auth/login', ['mobile' => '923001234567', 'password' => 'StrongPassword123'])
            ->assertOk()->json();
        $popup = $this->withToken($login['token'])->getJson('/api/v1/notifications/unread-popup')->assertOk()->json('data');
        $this->assertSame('provider_approved', $popup['type']);
        $this->assertStringContainsString('registration approve kar di', $popup['data']['message']['roman']);

        // Popup band karne par dobara nahi aata, lekin list mein rehta hai.
        $this->withToken($login['token'])->patchJson("/api/v1/notifications/{$popup['id']}/read")->assertOk();
        $next = $this->withToken($login['token'])->getJson('/api/v1/notifications/unread-popup')->assertOk()->json('data');
        $this->assertNotSame('provider_approved', $next['type'] ?? null);
        $list = $this->withToken($login['token'])->getJson('/api/v1/notifications')->assertOk()->json('data');
        $this->assertContains('provider_approved', array_column($list, 'type'));

        // Main category + skill category dono mein live listing.
        $this->getJson('/api/v1/providers?category=plumber&city=Lahore')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.skills_list', 'Pipe Fitting, Water Pump Repair, electrician');
        $this->getJson('/api/v1/providers?category=electrician')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/providers?search=' . urlencode('mujhe plumber chahiye Lahore mein'))
            ->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_all_trades_categories_seeded_with_translations(): void
    {
        $this->assertGreaterThanOrEqual(70, DB::table('categories')->where('is_active', true)->count());
        foreach (['mechanic', 'driver', 'cook', 'tailor', 'barber', 'beautician', 'tutor',
                  'mobile-repair', 'computer-repair', 'packers-and-movers', 'event-decorator', 'steel-fixer'] as $slug) {
            $this->assertDatabaseHas('categories', ['slug' => $slug, 'is_active' => true]);
        }
        $ur = $this->getJson('/api/v1/categories?locale=ur')->assertOk()->json('data');
        $plumber = collect($ur)->firstWhere('slug', 'plumber');
        $this->assertSame('پلمبر', $plumber['name']);
        $roman = $this->getJson('/api/v1/categories?locale=roman')->assertOk()->json('data');
        $this->assertSame('Mason / Mistri', collect($roman)->firstWhere('slug', 'mason')['name']);
    }

    public function test_customer_registration_and_login_with_email(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Customer One', 'mobile' => '0300 5554443', 'email' => 'cust@example.test',
            'password' => 'StrongPassword123', 'password_confirmation' => 'StrongPassword123',
            'role' => 'customer', 'city' => 'Karachi', 'consent' => true, 'locale' => 'ur',
        ])->assertCreated()->assertJsonPath('user.preferred_locale', 'ur');
        $this->postJson('/api/v1/auth/login', ['mobile' => 'cust@example.test', 'password' => 'StrongPassword123'])->assertOk();
        $this->postJson('/api/v1/auth/login', ['mobile' => '+923005554443', 'password' => 'StrongPassword123'])->assertOk();
        $this->postJson('/api/v1/auth/login', ['mobile' => '03005554443', 'password' => 'wrong-password'])->assertStatus(422);
    }

    public function test_provider_registration_requires_category(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'No Category', 'mobile' => '03007776665',
            'password' => 'StrongPassword123', 'password_confirmation' => 'StrongPassword123',
            'role' => 'provider', 'city' => 'Lahore', 'consent' => true,
        ])->assertStatus(422);
    }
}
