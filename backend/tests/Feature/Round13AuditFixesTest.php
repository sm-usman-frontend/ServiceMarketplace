<?php
namespace Tests\Feature;
use App\Models\User;
use App\Support\CategoryCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class Round13AuditFixesTest extends TestCase
{
    use RefreshDatabase;
    protected function setUp(): void
    {
        parent::setUp();
        foreach (['customer','provider','super_admin','staff'] as $role) {
            DB::table('roles')->updateOrInsert(['name'=>$role], ['display_name'=>ucfirst($role),'created_at'=>now(),'updated_at'=>now()]);
        }
        CategoryCatalog::sync();
    }
    private function user(string $mobile, string $role): User
    {
        $u = new User();
        $u->forceFill(['name'=>'User '.$mobile,'email'=>$mobile.'@example.test','mobile'=>$mobile,
            'password'=>Hash::make('TestPass123'),'preferred_locale'=>'en','status'=>'active'])->save();
        DB::table('role_user')->insert(['role_id'=>DB::table('roles')->where('name',$role)->value('id'),'user_id'=>$u->id]);
        return $u;
    }
    private function providerProfile(User $u): int
    {
        return DB::table('provider_profiles')->insertGetId([
            'user_id'=>$u->id,'category_id'=>DB::table('categories')->where('slug','plumber')->value('id'),
            'business_name'=>'Plumbing '.$u->id,'description'=>'Expert','province'=>'Punjab','city'=>'Lahore',
            'area'=>'Johar Town','skills'=>'Pipe Fitting','application_status'=>'approved','is_active'=>true,
            'availability_status'=>'available','approved_at'=>now(),'created_at'=>now(),'updated_at'=>now(),
        ]);
    }

    public function test_export_never_contains_password_hash_and_staff_cannot_export(): void
    {
        $admin = $this->user('03004440001', 'super_admin');
        $staff = $this->user('03004440002', 'staff');
        $this->actingAs($staff, 'sanctum')->get('/api/v1/admin/export?type=users')->assertForbidden();
        $response = $this->actingAs($admin, 'sanctum')->get('/api/v1/admin/export?type=users')->assertOk();
        $body = $response->getContent();
        $this->assertStringNotContainsString('$2y$', $body);
        $this->assertStringNotContainsString('remember_token', $body);
        $this->assertDatabaseHas('audit_logs', ['action' => 'admin.export']);
    }

    public function test_service_request_state_machine_and_location_privacy(): void
    {
        $customer = $this->user('03004440003', 'customer');
        $providerUser = $this->user('03004440004', 'provider');
        $this->providerProfile($providerUser);
        $created = $this->actingAs($customer, 'sanctum')->postJson('/api/v1/service-requests', [
            'provider_id' => $providerUser->id, 'title' => 'Leak', 'description' => 'Pipe leak',
            'location' => 'Secret Home Address 123', 'contact_preference' => 'phone', 'consent' => true,
        ])->assertCreated();
        $id = $created->json('data.id');
        $this->assertDatabaseHas('notifications', ['notifiable_id' => $providerUser->id, 'type' => 'service_request_new']);
        // Provider khud complete nahi kar sakta, location bhi chhupa rahega.
        $this->actingAs($providerUser, 'sanctum')->patchJson("/api/v1/service-requests/{$id}", ['status' => 'completed'])
            ->assertStatus(422);
        $accepted = $this->actingAs($providerUser, 'sanctum')->patchJson("/api/v1/service-requests/{$id}", ['status' => 'approved'])
            ->assertOk();
        $this->assertNull($accepted->json('data.location'));
        // Customer seedha completed nahi kar sakta.
        $this->actingAs($customer, 'sanctum')->patchJson("/api/v1/service-requests/{$id}", ['status' => 'completed'])
            ->assertStatus(422);
        // Self request band.
        $this->actingAs($providerUser, 'sanctum')->postJson('/api/v1/service-requests', [
            'provider_id' => $providerUser->id, 'title' => 'Self', 'description' => 'Self job', 'location' => 'Here', 'contact_preference' => 'phone', 'consent' => true,
        ])->assertStatus(422);
    }

    public function test_array_query_params_do_not_500(): void
    {
        $this->getJson('/api/v1/providers?city[]=Lahore')->assertStatus(422);
        $admin = $this->user('03004440005', 'super_admin');
        $this->actingAs($admin, 'sanctum')->getJson('/api/v1/admin/users?search[]=x')->assertStatus(422);
    }

    public function test_duplicate_category_slug_is_422_not_500(): void
    {
        $admin = $this->user('03004440006', 'super_admin');
        $this->actingAs($admin, 'sanctum')->postJson('/api/v1/admin/categories', [
            'name' => 'Plumber Again', 'slug' => 'plumber',
        ])->assertStatus(422);
    }

    public function test_activate_requires_code_in_same_request(): void
    {
        $this->postJson('/api/v1/auth/provider/activate', [
            'mobile' => '03004440007', 'password' => 'TestPass123', 'password_confirmation' => 'TestPass123',
        ])->assertStatus(422);
    }

    public function test_delete_account_anonymizes_and_super_admin_blocked(): void
    {
        $admin = $this->user('03004440008', 'super_admin');
        $this->actingAs($admin, 'sanctum')->deleteJson('/api/v1/auth/account', ['confirmation' => 'DELETE'])
            ->assertStatus(422);
        $customer = $this->user('03004440009', 'customer');
        $this->actingAs($customer, 'sanctum')->deleteJson('/api/v1/auth/account', ['confirmation' => 'DELETE'])
            ->assertOk();
        $row = DB::table('users')->where('id', $customer->id)->first();
        $this->assertNotNull($row->deleted_at);
        $this->assertStringContainsString('@deleted.local', $row->email);
    }

    public function test_search_sort_and_available_filter(): void
    {
        $providerUser = $this->user('03004440010', 'provider');
        $this->providerProfile($providerUser);
        $this->getJson('/api/v1/providers?available=1&sort=rating')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/providers?sort=invalid')->assertStatus(422);
    }
}
