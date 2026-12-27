<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class Round8AdminSetupTest extends TestCase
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

    private function payload(array $over = []): array
    {
        return array_merge([
            'username' => 'Admin07',
            'email' => 'admin@example.test',
            'mobile' => '03001112222',
            'password' => 'TestPass9',
            'password_confirmation' => 'TestPass9',
        ], $over);
    }

    public function test_setup_allowed_when_no_super_admin_then_closed(): void
    {
        $this->getJson('/api/v1/admin/setup-status')->assertOk()->assertJson(['setup_required' => true]);

        $res = $this->postJson('/api/v1/admin/setup', $this->payload())->assertCreated()->json();
        $this->assertContains('super_admin', $res['roles']);
        $this->assertNotEmpty($res['token']);

        // Admin07 login chale.
        $login = $this->postJson('/api/v1/auth/login', ['mobile' => 'Admin07', 'password' => 'TestPass9'])
            ->assertOk()->json();
        $this->assertContains('super_admin', $login['roles']);

        // Dusri dafa setup band.
        $this->getJson('/api/v1/admin/setup-status')->assertOk()->assertJson(['setup_required' => false]);
        $this->postJson('/api/v1/admin/setup', $this->payload([
            'username' => 'Hacker99', 'email' => 'hacker@example.test', 'mobile' => '03009998888',
        ]))->assertForbidden();
        $this->assertSame(1, User::count());
    }

    public function test_setup_promotes_existing_mobile_account(): void
    {
        $existing = new User();
        $existing->forceFill([
            'name' => 'Existing', 'username' => null, 'email' => 'customer@example.test',
            'mobile' => '03001112222', 'password' => Hash::make('OldPass123'),
            'preferred_locale' => 'en', 'status' => 'active',
        ])->save();

        $this->postJson('/api/v1/admin/setup', $this->payload())->assertCreated();
        $this->assertSame(1, User::count());
        $this->postJson('/api/v1/auth/login', ['mobile' => 'Admin07', 'password' => 'TestPass9'])->assertOk();
    }

    public function test_setup_rejects_short_password_and_conflict(): void
    {
        $this->postJson('/api/v1/admin/setup', $this->payload([
            'password' => 'short', 'password_confirmation' => 'short',
        ]))->assertUnprocessable();

        $a = new User();
        $a->forceFill(['name' => 'A', 'username' => 'Admin07', 'email' => 'a@example.test',
            'mobile' => '03000000001', 'password' => Hash::make('OldPass123'),
            'preferred_locale' => 'en', 'status' => 'active'])->save();
        $b = new User();
        $b->forceFill(['name' => 'B', 'username' => null, 'email' => 'b@example.test',
            'mobile' => '03001112222', 'password' => Hash::make('OldPass123'),
            'preferred_locale' => 'en', 'status' => 'active'])->save();

        $this->postJson('/api/v1/admin/setup', $this->payload())->assertUnprocessable();
        $this->getJson('/api/v1/admin/setup-status')->assertJson(['setup_required' => true]);
    }
}
