<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class Round7AdminDuplicateMobileTest extends TestCase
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

    private function makeUser(array $attrs): User
    {
        $user = new User();
        $user->forceFill(array_merge([
            'name' => 'Existing User',
            'username' => null,
            'email' => 'existing@example.test',
            'mobile' => '03001112222',
            'password' => Hash::make('OldPass123'),
            'preferred_locale' => 'en',
            'status' => 'active',
        ], $attrs))->save();
        return $user;
    }

    private function runCommand(string $email = 'admin@example.test', string $mobile = '03001112222', string $username = 'Admin07')
    {
        return $this->artisan('service-marketplace:create-super-admin', [
            '--username' => $username, '--email' => $email, '--mobile' => $mobile,
        ])
            ->expectsQuestion('Admin password', 'TestPass9')
            ->expectsQuestion('Confirm admin password', 'TestPass9');
    }

    public function test_existing_mobile_account_is_promoted_not_duplicated(): void
    {
        // Bilkul user wala case: mobile par pehle se account, email alag.
        $existing = $this->makeUser(['email' => 'customer@example.test', 'mobile' => '03001112222']);
        DB::table('role_user')->insert([
            'role_id' => DB::table('roles')->where('name', 'customer')->value('id'),
            'user_id' => $existing->id,
        ]);

        $this->runCommand()
            ->expectsOutputToContain('ADMIN LOGIN READY: username Admin07')
            ->assertExitCode(0);

        $this->assertSame(1, User::count(), 'Naya duplicate account nahi banna chahiye');
        $admin = User::first();
        $this->assertSame($existing->id, $admin->id);
        $this->assertSame('Admin07', $admin->username);
        $this->assertSame('admin@example.test', $admin->email);
        $this->assertSame('03001112222', $admin->mobile);

        $login = $this->postJson('/api/v1/auth/login', ['mobile' => 'Admin07', 'password' => 'TestPass9'])
            ->assertOk()->json();
        $this->assertContains('super_admin', $login['roles']);
        // Mobile ke +92 format se bhi wahi account login ho.
        $this->postJson('/api/v1/auth/login', ['mobile' => '+92 300-1112222', 'password' => 'TestPass9'])->assertOk();
    }

    public function test_existing_account_with_plus92_mobile_is_promoted(): void
    {
        $this->makeUser(['email' => 'customer@example.test', 'mobile' => '+923001112222']);

        $this->runCommand(mobile: '03001112222')
            ->expectsOutputToContain('ADMIN LOGIN READY: username Admin07')
            ->assertExitCode(0);

        $this->assertSame(1, User::count());
        $this->assertSame('03001112222', User::first()->mobile, 'Mobile normalize ho jana chahiye');
        $this->postJson('/api/v1/auth/login', ['mobile' => 'admin07', 'password' => 'TestPass9'])->assertOk();
    }

    public function test_email_typo_account_is_reused_and_email_corrected(): void
    {
        // Pehle email.com typo se bana account, ab sahi gmail se command.
        $this->makeUser(['username' => 'Admin07', 'email' => 'admin@email.test', 'mobile' => '03001112222']);

        $this->runCommand(email: 'admin@example.test')
            ->expectsOutputToContain('ADMIN LOGIN READY: username Admin07')
            ->assertExitCode(0);

        $this->assertSame(1, User::count());
        $this->assertSame('admin@example.test', User::first()->email);
        $login = $this->postJson('/api/v1/auth/login', ['mobile' => 'Admin07', 'password' => 'TestPass9'])
            ->assertOk()->json();
        $this->assertContains('super_admin', $login['roles']);
    }

    public function test_conflicting_identifiers_give_clear_error_not_crash(): void
    {
        $this->makeUser(['username' => 'Admin07', 'email' => 'one@example.test', 'mobile' => '03001112222']);
        $this->makeUser(['email' => 'two@example.test', 'mobile' => '03003334444']);

        // Username pehle account ka, mobile dusre ka -> wazeh conflict, koi change nahi.
        $this->runCommand(email: 'new@example.test', mobile: '03003334444')
            ->expectsOutputToContain('CONFLICT')
            ->assertExitCode(1);

        $this->assertSame(2, User::count());
        $this->assertDatabaseMissing('users', ['email' => 'new@example.test']);
        $this->assertSame('one@example.test', User::where('username', 'Admin07')->value('email'));
    }

    public function test_fresh_create_still_works_and_is_idempotent(): void
    {
        $this->runCommand()
            ->expectsOutputToContain('ADMIN LOGIN READY: username Admin07')
            ->assertExitCode(0);
        // Dobara chalane par bhi duplicate nahi, wahi account update hota hai.
        $this->runCommand()
            ->expectsOutputToContain('ADMIN LOGIN READY: username Admin07')
            ->assertExitCode(0);
        $this->assertSame(1, User::count());
        $this->postJson('/api/v1/auth/login', ['mobile' => 'Admin07', 'password' => 'TestPass9'])->assertOk();
    }
}
