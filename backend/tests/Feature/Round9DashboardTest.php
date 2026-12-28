<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class Round9DashboardTest extends TestCase
{
    use RefreshDatabase;

    private int $categoryId;

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['customer', 'provider', 'super_admin', 'staff'] as $role) {
            DB::table('roles')->insert(['name' => $role, 'display_name' => ucfirst($role),
                'created_at' => now(), 'updated_at' => now()]);
        }
        $this->categoryId = DB::table('categories')->where('slug', 'plumber')->value('id')
            ?? DB::table('categories')->insertGetId([
                'name' => 'Plumber', 'slug' => 'plumber', 'is_active' => true,
                'created_at' => now(), 'updated_at' => now(),
            ]);
    }

    private function makeUser(string $role, string $mobile): User
    {
        $user = new User();
        $user->forceFill([
            'name' => ucfirst($role) . ' ' . $mobile, 'email' => $mobile . '@example.test',
            'mobile' => $mobile, 'password' => Hash::make('TestPass123'),
            'preferred_locale' => 'en', 'status' => 'active',
        ])->save();
        DB::table('role_user')->insert([
            'role_id' => DB::table('roles')->where('name', $role)->value('id'),
            'user_id' => $user->id,
        ]);
        return $user;
    }

    private function makeProvider(string $mobile, string $status = 'approved'): User
    {
        $user = $this->makeUser('provider', $mobile);
        $profileId = DB::table('provider_profiles')->insertGetId([
            'user_id' => $user->id, 'category_id' => $this->categoryId,
            'business_name' => 'Ali Plumbing', 'description' => 'Pipe repair expert',
            'province' => 'Punjab', 'city' => 'Lahore', 'area' => 'Johar Town',
            'experience_years' => 5, 'application_status' => $status,
            'is_active' => $status === 'approved',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        DB::table('provider_skills')->insert([
            'provider_profile_id' => $profileId, 'name' => 'Pipe repair',
            'created_at' => now(), 'updated_at' => now(),
        ]);
        return $user;
    }

    private function makeRequest(int $customerId, int $providerId, string $status): int
    {
        return DB::table('service_requests')->insertGetId([
            'customer_id' => $customerId, 'provider_id' => $providerId,
            'title' => 'Tap repair', 'description' => 'Tap leak hai',
            'location' => 'Secret home address', 'contact_preference' => 'chat',
            'status' => $status, 'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    public function test_provider_dashboard_shows_own_real_stats_only(): void
    {
        $provider = $this->makeProvider('03001110001');
        $other = $this->makeProvider('03001110002');
        $customer = $this->makeUser('customer', '03001110003');
        $this->makeRequest($customer->id, $provider->id, 'pending');
        $done = $this->makeRequest($customer->id, $provider->id, 'completed');
        $this->makeRequest($customer->id, $other->id, 'pending'); // dusre provider ki
        DB::table('reviews')->insert([
            'service_request_id' => $done, 'customer_id' => $customer->id,
            'provider_id' => $provider->id, 'rating' => 5, 'comment' => 'Bohat acha kaam',
            'moderation_status' => 'approved', 'created_at' => now(), 'updated_at' => now(),
        ]);

        $res = $this->actingAs($provider, 'sanctum')->getJson('/api/v1/me/dashboard')
            ->assertOk()->json('data');
        $this->assertTrue($res['is_provider']);
        $this->assertSame('Ali Plumbing', $res['provider']['business_name']);
        $this->assertSame(['Pipe repair'], $res['provider']['skills']);
        $this->assertSame(2, $res['stats']['total_requests']);
        $this->assertSame(1, $res['stats']['pending']);
        $this->assertSame(1, $res['stats']['completed']);
        $this->assertSame(1, $res['stats']['reviews_count']);
        $this->assertEquals(5.0, $res['stats']['rating_average']);
        $this->assertGreaterThan(0, $res['provider']['profile_completeness']);
        // Privacy: location unlock se pehle nahi dikhti.
        foreach ($res['recent_requests'] as $r) $this->assertNull($r['location']);
    }

    public function test_guest_dashboard_blocked_and_customer_sees_own(): void
    {
        $this->getJson('/api/v1/me/dashboard')->assertUnauthorized();
        $provider = $this->makeProvider('03001110011');
        $customer = $this->makeUser('customer', '03001110012');
        $this->makeRequest($customer->id, $provider->id, 'in_progress');
        $res = $this->actingAs($customer, 'sanctum')->getJson('/api/v1/me/dashboard')
            ->assertOk()->json('data');
        $this->assertFalse($res['is_provider']);
        $this->assertSame(1, $res['stats']['total_requests']);
        $this->assertSame(1, $res['stats']['in_progress']);
    }

    public function test_provider_accepts_and_completes_own_request_other_blocked(): void
    {
        $provider = $this->makeProvider('03001110021');
        $other = $this->makeProvider('03001110022');
        $customer = $this->makeUser('customer', '03001110023');
        $id = $this->makeRequest($customer->id, $provider->id, 'pending');

        $this->actingAs($other, 'sanctum')
            ->patchJson("/api/v1/service-requests/{$id}", ['status' => 'approved'])->assertForbidden();
        $this->actingAs($provider, 'sanctum')
            ->patchJson("/api/v1/service-requests/{$id}", ['status' => 'approved'])->assertOk();
        $this->actingAs($provider, 'sanctum')
            ->patchJson("/api/v1/service-requests/{$id}", ['status' => 'in_progress'])->assertOk();
        $this->actingAs($provider, 'sanctum')
            ->patchJson("/api/v1/service-requests/{$id}", ['status' => 'completed'])->assertOk();
        $this->assertSame('completed', DB::table('service_requests')->where('id', $id)->value('status'));
    }

    public function test_availability_skills_category_and_photo_update(): void
    {
        Storage::fake('public');
        $provider = $this->makeProvider('03001110031');
        $this->actingAs($provider, 'sanctum')->patchJson('/api/v1/providers/me', [
            'business_name' => 'Ali Plumbing Pro', 'description' => 'Pipe repair expert',
            'city' => 'Lahore', 'province' => 'Punjab', 'area' => 'Model Town',
            'category_id' => $this->categoryId, 'availability_status' => 'busy',
            'experience_years' => 7, 'skills' => ['Pipe repair', 'Water tank'],
        ])->assertOk();
        $res = $this->actingAs($provider, 'sanctum')->getJson('/api/v1/me/dashboard')->json('data');
        $this->assertSame('busy', $res['provider']['availability_status']);
        $this->assertSame(['Pipe repair', 'Water tank'], $res['provider']['skills']);
        $this->assertSame(7, $res['provider']['experience_years']);

        // A checked-in 1x1 PNG avoids relying on GD in the test environment.
        $tinyPng = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aQAAAABJRU5ErkJggg==');
        $this->actingAs($provider, 'sanctum')->postJson('/api/v1/providers/me/photo', [
            'photo' => UploadedFile::fake()->createWithContent('me.png', $tinyPng),
        ])->assertOk()->assertJsonStructure(['data' => ['profile_photo_url']]);

        // Customer photo upload nahi kar sakta.
        $customer = $this->makeUser('customer', '03001110032');
        $this->actingAs($customer, 'sanctum')->postJson('/api/v1/providers/me/photo', [
            'photo' => UploadedFile::fake()->createWithContent('me.png', $tinyPng),
        ])->assertForbidden();
    }

    public function test_pending_provider_status_visible(): void
    {
        $provider = $this->makeProvider('03001110041', 'pending_review');
        $res = $this->actingAs($provider, 'sanctum')->getJson('/api/v1/me/dashboard')
            ->assertOk()->json('data');
        $this->assertSame('pending_review', $res['provider']['application_status']);
        $this->assertFalse($res['provider']['is_active']);
    }
}
