<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class Round6AdminSetupTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['customer', 'provider', 'super_admin', 'staff'] as $role) {
            DB::table('roles')->insert(['name' => $role, 'display_name' => ucfirst($role),
                'created_at' => now(), 'updated_at' => now()]);
        }
    }

    public function test_create_super_admin_with_9_char_password_verifies_and_login_works(): void
    {
        // Test password sirf test ke liye hai (9 chars), kisi asal account ka nahi.
        $this->artisan('service-marketplace:create-super-admin', [
            '--username' => 'Admin07', '--email' => 'admin@example.test', '--mobile' => '03009999999',
        ])
            ->expectsQuestion('Admin password', 'TestPass9')
            ->expectsQuestion('Confirm admin password', 'TestPass9')
            ->expectsOutputToContain('ADMIN LOGIN READY: username Admin07')
            ->assertExitCode(0);

        $login = $this->postJson('/api/v1/auth/login', ['mobile' => 'Admin07', 'password' => 'TestPass9'])
            ->assertOk()->json();
        $this->assertContains('super_admin', $login['roles']);
        $this->postJson('/api/v1/auth/login', ['mobile' => 'Admin07', 'password' => 'wrong-password'])->assertStatus(422);
    }

    public function test_create_super_admin_rejects_password_under_8_chars(): void
    {
        $this->artisan('service-marketplace:create-super-admin', [
            '--username' => 'Admin07', '--email' => 'admin@example.test', '--mobile' => '03009999999',
        ])
            ->expectsQuestion('Admin password', 'Short12')
            ->expectsQuestion('Confirm admin password', 'Short12')
            ->assertExitCode(1);
        $this->assertDatabaseMissing('users', ['username' => 'Admin07']);
    }

    public function test_panel_password_change_accepts_9_char_password_for_super_admin(): void
    {
        $this->artisan('service-marketplace:create-super-admin', [
            '--username' => 'Admin07', '--email' => 'admin@example.test', '--mobile' => '03009999999',
        ])
            ->expectsQuestion('Admin password', 'TestPass9')
            ->expectsQuestion('Confirm admin password', 'TestPass9')
            ->assertExitCode(0);
        $token = $this->postJson('/api/v1/auth/login', ['mobile' => 'Admin07', 'password' => 'TestPass9'])
            ->assertOk()->json('token');
        $this->withToken($token)->postJson('/api/v1/auth/password/change', [
            'current_password' => 'TestPass9',
            'password' => 'NewPass99', 'password_confirmation' => 'NewPass99',
        ])->assertOk();
        $this->postJson('/api/v1/auth/login', ['mobile' => 'Admin07', 'password' => 'NewPass99'])->assertOk();
    }
}
