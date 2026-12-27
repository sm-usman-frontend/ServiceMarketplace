<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class Round4AdminPanelTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private string $adminToken;

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['customer', 'provider', 'super_admin', 'staff'] as $role) {
            DB::table('roles')->insert(['name' => $role, 'display_name' => ucfirst($role),
                'created_at' => now(), 'updated_at' => now()]);
        }
        (new CategorySeeder())->run();
        $this->admin = User::create(['name' => 'Super Admin', 'username' => 'Admin07',
            'email' => 'admin@example.test', 'mobile' => '03009999999',
            'password' => Hash::make('InitialAdminPass123'), 'preferred_locale' => 'en', 'status' => 'active']);
        DB::table('role_user')->insert(['role_id' => DB::table('roles')->where('name', 'super_admin')->value('id'), 'user_id' => $this->admin->id]);
        $this->adminToken = $this->admin->createToken('test')->plainTextToken;
    }

    private function makeUser(string $role, string $mobile): User
    {
        $user = User::create(['name' => ucfirst($role) . ' User', 'email' => $role . $mobile . '@example.test',
            'mobile' => $mobile, 'password' => Hash::make('StrongPassword123'),
            'preferred_locale' => 'en', 'status' => 'active']);
        DB::table('role_user')->insert(['role_id' => DB::table('roles')->where('name', $role)->value('id'), 'user_id' => $user->id]);
        return $user;
    }

    public function test_admin_logs_in_with_username_case_insensitive_and_gets_roles(): void
    {
        $login = $this->postJson('/api/v1/auth/login', ['mobile' => 'admin07', 'password' => 'InitialAdminPass123'])
            ->assertOk()->json();
        $this->assertContains('super_admin', $login['roles']);
        $this->assertSame('Admin07', $login['user']['username']);
        // Email aur mobile se bhi login chalta hai.
        $this->postJson('/api/v1/auth/login', ['mobile' => 'admin@example.test', 'password' => 'InitialAdminPass123'])->assertOk();
        $this->postJson('/api/v1/auth/login', ['mobile' => '03009999999', 'password' => 'InitialAdminPass123'])->assertOk();
        $this->postJson('/api/v1/auth/login', ['mobile' => 'Admin07', 'password' => 'wrong-password'])->assertStatus(422);
    }

    public function test_password_change_from_panel_wrong_current_rejected_and_other_sessions_revoked(): void
    {
        $otherToken = $this->admin->createToken('other-device')->plainTextToken;
        // Ghalat current password.
        $this->withToken($this->adminToken)->postJson('/api/v1/auth/password/change', [
            'current_password' => 'not-the-password',
            'password' => 'BrandNewAdminPass456', 'password_confirmation' => 'BrandNewAdminPass456',
        ])->assertStatus(422);
        // Super admin ke liye 12 se chhota password reject.
        $this->withToken($this->adminToken)->postJson('/api/v1/auth/password/change', [
            'current_password' => 'InitialAdminPass123',
            'password' => 'Short123', 'password_confirmation' => 'Short123',
        ])->assertStatus(422);
        // Sahi change.
        $this->withToken($this->adminToken)->postJson('/api/v1/auth/password/change', [
            'current_password' => 'InitialAdminPass123',
            'password' => 'BrandNewAdminPass456', 'password_confirmation' => 'BrandNewAdminPass456',
        ])->assertOk();
        // Current session chalta hai, dusra token revoke ho gaya.
        $this->withToken($this->adminToken)->getJson('/api/v1/auth/me')->assertOk();
        $this->defaultHeaders = [];
        auth()->forgetGuards();
        $this->withToken($otherToken)->getJson('/api/v1/auth/me')->assertStatus(401);
        // Purana password fail, naya username ke sath pass.
        $this->postJson('/api/v1/auth/login', ['mobile' => 'Admin07', 'password' => 'InitialAdminPass123'])->assertStatus(422);
        $this->postJson('/api/v1/auth/login', ['mobile' => 'Admin07', 'password' => 'BrandNewAdminPass456'])->assertOk();
        $this->assertDatabaseHas('audit_logs', ['action' => 'auth.password.changed', 'user_id' => $this->admin->id]);
    }

    public function test_admin_endpoints_blocked_for_guest_and_customer(): void
    {
        $this->getJson('/api/v1/admin/dashboard')->assertStatus(401);
        $this->getJson('/api/v1/admin/users')->assertStatus(401);
        $customer = $this->makeUser('customer', '03001111111');
        $token = $customer->createToken('test')->plainTextToken;
        foreach (['/api/v1/admin/dashboard', '/api/v1/admin/providers', '/api/v1/admin/users',
                  '/api/v1/admin/service-requests', '/api/v1/admin/reviews', '/api/v1/admin/notifications',
                  '/api/v1/admin/staff'] as $url) {
            $this->withToken($token)->getJson($url)->assertStatus(403);
        }
    }

    public function test_admin_panel_data_and_provider_approve_flow(): void
    {
        // Pending provider register karo.
        $registered = $this->postJson('/api/v1/auth/register', [
            'name' => 'Ali Plumber', 'mobile' => '03001234567',
            'password' => 'StrongPassword123', 'password_confirmation' => 'StrongPassword123',
            'role' => 'provider', 'province' => 'Punjab', 'city' => 'Lahore', 'area' => 'Johar Town',
            'consent' => true, 'locale' => 'roman', 'category_slug' => 'plumber',
            'business_name' => 'Ali Plumbing', 'description' => 'Pipe ka kaam',
            'skills' => ['Pipe Fitting'], 'experience_years' => 5,
        ])->assertCreated()->json();
        $profileId = $registered['provider_profile']['id'];

        $dashboard = $this->withToken($this->adminToken)->getJson('/api/v1/admin/dashboard')->assertOk()->json();
        $this->assertSame(1, $dashboard['pending_providers']);
        $this->assertGreaterThanOrEqual(73, $dashboard['categories']);

        $pending = $this->withToken($this->adminToken)->getJson('/api/v1/admin/providers/pending')->assertOk()->json('data.data');
        $this->assertSame('Ali Plumbing', $pending[0]['business_name']);
        $this->assertSame('Ali Plumber', $pending[0]['user_name']);

        $this->withToken($this->adminToken)
            ->patchJson("/api/v1/admin/providers/{$profileId}", ['status' => 'approved'])->assertOk();
        $all = $this->withToken($this->adminToken)->getJson('/api/v1/admin/providers?search=Ali')->assertOk()->json('data.data');
        $this->assertSame('approved', $all[0]['application_status']);
        $this->assertEquals(1, $all[0]['is_active']);

        // Suspend phir activate.
        $this->withToken($this->adminToken)
            ->patchJson("/api/v1/admin/providers/{$profileId}/status", ['action' => 'suspend'])->assertOk()
            ->assertJsonPath('data.is_active', false);
        $this->withToken($this->adminToken)
            ->patchJson("/api/v1/admin/providers/{$profileId}/status", ['action' => 'activate'])->assertOk()
            ->assertJsonPath('data.is_active', true);

        // Users list + deactivate customer.
        $customer = $this->makeUser('customer', '03002222222');
        $users = $this->withToken($this->adminToken)->getJson('/api/v1/admin/users?role=customer')->assertOk()->json('data.data');
        $this->assertNotEmpty($users);
        $this->withToken($this->adminToken)
            ->patchJson("/api/v1/admin/users/{$customer->id}/status", ['status' => 'suspended'])->assertOk();
        $this->postJson('/api/v1/auth/login', ['mobile' => '03002222222', 'password' => 'StrongPassword123'])->assertStatus(403);
        // Apna status khud change nahi kar sakta.
        $this->withToken($this->adminToken)
            ->patchJson("/api/v1/admin/users/{$this->admin->id}/status", ['status' => 'inactive'])->assertStatus(422);

        // Baqi sections khali hon tab bhi 200.
        foreach (['/api/v1/admin/service-requests', '/api/v1/admin/reviews', '/api/v1/admin/notifications',
                  '/api/v1/admin/categories', '/api/v1/admin/audit-logs', '/api/v1/admin/settings'] as $url) {
            $this->withToken($this->adminToken)->getJson($url)->assertOk();
        }
    }

    public function test_staff_limited_super_admin_only_sections(): void
    {
        $staff = $this->makeUser('staff', '03003333333');
        $token = $staff->createToken('test')->plainTextToken;
        $this->withToken($token)->getJson('/api/v1/admin/dashboard')->assertOk();
        $this->withToken($token)->getJson('/api/v1/admin/staff')->assertStatus(403);
        $categoryId = DB::table('categories')->value('id');
        $this->withToken($token)->deleteJson("/api/v1/admin/categories/{$categoryId}")->assertStatus(403);
        // Staff super admin ko suspend nahi kar sakta.
        $this->withToken($token)->patchJson("/api/v1/admin/users/{$this->admin->id}/status", ['status' => 'suspended'])
            ->assertStatus(403);
    }
}
