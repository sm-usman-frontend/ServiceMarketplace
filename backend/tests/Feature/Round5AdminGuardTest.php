<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/**
 * Round 5: /admin baghair Super Admin login ke nahi khulna chahiye.
 * Frontend guard ke sath backend ke tamam admin endpoints bhi check:
 * guest ko 401, customer/provider ko 403, koi data leak nahi.
 */
class Round5AdminGuardTest extends TestCase
{
    use RefreshDatabase;

    /** [method, url] — tamam admin API endpoints. */
    private function adminEndpoints(): array
    {
        return [
            ['get', '/api/v1/admin/dashboard'],
            ['get', '/api/v1/admin/providers/pending'],
            ['get', '/api/v1/admin/providers'],
            ['patch', '/api/v1/admin/providers/1/status'],
            ['patch', '/api/v1/admin/providers/1'],
            ['get', '/api/v1/admin/users'],
            ['patch', '/api/v1/admin/users/1/status'],
            ['get', '/api/v1/admin/service-requests'],
            ['patch', '/api/v1/admin/service-requests/1/status'],
            ['get', '/api/v1/admin/reviews'],
            ['patch', '/api/v1/admin/reviews/1/moderation'],
            ['get', '/api/v1/admin/review-reports'],
            ['patch', '/api/v1/admin/review-reports/1'],
            ['get', '/api/v1/admin/notifications'],
            ['get', '/api/v1/admin/categories'],
            ['post', '/api/v1/admin/categories'],
            ['patch', '/api/v1/admin/categories/1'],
            ['delete', '/api/v1/admin/categories/1'],
            ['get', '/api/v1/admin/subcategories'],
            ['post', '/api/v1/admin/subcategories'],
            ['patch', '/api/v1/admin/subcategories/1'],
            ['get', '/api/v1/admin/category-proposals'],
            ['patch', '/api/v1/admin/category-proposals/1'],
            ['get', '/api/v1/admin/settings'],
            ['put', '/api/v1/admin/settings'],
            ['get', '/api/v1/admin/audit-logs'],
            ['get', '/api/v1/admin/contractor-inquiries'],
            ['get', '/api/v1/admin/export'],
            ['get', '/api/v1/admin/staff'],
            ['post', '/api/v1/admin/staff'],
            ['delete', '/api/v1/admin/staff/1'],
        ];
    }

    private function makeUser(string $role, string $mobile): User
    {
        $user = User::create(['name' => ucfirst($role) . ' User', 'email' => $role . $mobile . '@example.test',
            'mobile' => $mobile, 'password' => Hash::make('StrongPassword123'),
            'preferred_locale' => 'en', 'status' => 'active']);
        DB::table('role_user')->insert(['role_id' => DB::table('roles')->where('name', $role)->value('id'), 'user_id' => $user->id]);
        return $user;
    }

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['customer', 'provider', 'super_admin', 'staff'] as $role) {
            DB::table('roles')->insert(['name' => $role, 'display_name' => ucfirst($role),
                'created_at' => now(), 'updated_at' => now()]);
        }
    }

    public function test_every_admin_endpoint_returns_401_for_guest(): void
    {
        foreach ($this->adminEndpoints() as [$method, $url]) {
            $this->json(strtoupper($method), $url)->assertStatus(401, "{$method} {$url} guest ke liye band hona chahiye");
        }
    }

    public function test_guest_without_json_header_gets_401_not_redirect_or_500(): void
    {
        // Browser se direct API URL kholne par bhi saaf 401, login redirect nahi.
        $this->get('/api/v1/admin/dashboard')->assertStatus(401);
        $this->get('/api/v1/admin/users')->assertStatus(401);
    }

    public function test_every_admin_endpoint_returns_403_for_customer_and_provider(): void
    {
        foreach (['customer' => '03001111111', 'provider' => '03002222222'] as $role => $mobile) {
            $token = $this->makeUser($role, $mobile)->createToken('test')->plainTextToken;
            foreach ($this->adminEndpoints() as [$method, $url]) {
                $this->withToken($token)->json(strtoupper($method), $url)
                    ->assertStatus(403, "{$method} {$url} {$role} ke liye band hona chahiye");
            }
            $this->defaultHeaders = [];
            auth()->forgetGuards();
        }
    }

    public function test_expired_or_revoked_token_cannot_open_admin_and_me_reports_roles(): void
    {
        $admin = User::create(['name' => 'Super Admin', 'username' => 'Admin07',
            'email' => 'admin@example.test', 'mobile' => '03009999999',
            'password' => Hash::make('InitialAdminPass123'), 'preferred_locale' => 'en', 'status' => 'active']);
        DB::table('role_user')->insert(['role_id' => DB::table('roles')->where('name', 'super_admin')->value('id'), 'user_id' => $admin->id]);
        $token = $admin->createToken('test')->plainTextToken;

        // Frontend guard /auth/me ke roles se faisla karta hai.
        $me = $this->withToken($token)->getJson('/api/v1/auth/me')->assertOk()->json();
        $this->assertContains('super_admin', $me['roles']);
        $this->withToken($token)->getJson('/api/v1/admin/dashboard')->assertOk();

        // Logout ke baad wahi token admin nahi khol sakta.
        $this->withToken($token)->postJson('/api/v1/auth/logout')->assertOk();
        $this->defaultHeaders = [];
        auth()->forgetGuards();
        $this->withToken($token)->getJson('/api/v1/auth/me')->assertStatus(401);
        $this->withToken($token)->getJson('/api/v1/admin/dashboard')->assertStatus(401);
    }
}
