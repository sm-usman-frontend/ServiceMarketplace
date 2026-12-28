<?php
namespace Tests\Feature;
use App\Models\User;
use App\Support\CategoryCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class Round12VerifiedProvidersTest extends TestCase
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
    private function provider(string $mobile, string $status, bool $active, string $userStatus='active'): int
    {
        $u = new User();
        $u->forceFill(['name'=>'Provider '.$mobile,'email'=>$mobile.'@example.test','mobile'=>$mobile,
            'password'=>Hash::make('TestPass123'),'preferred_locale'=>'en','status'=>$userStatus])->save();
        DB::table('role_user')->insert(['role_id'=>DB::table('roles')->where('name','provider')->value('id'),'user_id'=>$u->id]);
        return DB::table('provider_profiles')->insertGetId([
            'user_id'=>$u->id,
            'category_id'=>DB::table('categories')->where('slug','plumber')->value('id'),
            'business_name'=>'Verified Plumbing '.$mobile,'description'=>'Pipe fitting expert',
            'province'=>'Punjab','city'=>'Lahore','area'=>'Johar Town','skills'=>'Pipe Fitting',
            'application_status'=>$status,'is_active'=>$active,
            'approved_at'=>$status==='approved' ? now() : null,
            'created_at'=>now(),'updated_at'=>now(),
        ]);
    }
    public function test_verified_list_shows_only_approved_active_with_badge_and_rating(): void
    {
        $good = $this->provider('03003330001', 'approved', true);
        $this->provider('03003330002', 'pending_review', false);
        $this->provider('03003330003', 'approved', false);
        $this->provider('03003330004', 'approved', true, 'suspended');
        $customer = new User();
        $customer->forceFill(['name'=>'Customer','email'=>'c12@example.test','mobile'=>'03003330009',
            'password'=>Hash::make('TestPass123'),'preferred_locale'=>'en','status'=>'active'])->save();
        $providerUserId = DB::table('provider_profiles')->where('id',$good)->value('user_id');
        $requestId = DB::table('service_requests')->insertGetId([
            'customer_id'=>$customer->id,'provider_id'=>$providerUserId,'title'=>'Pipe repair',
            'description'=>'Pipe leak','location'=>'Johar Town, Lahore','status'=>'completed',
            'created_at'=>now(),'updated_at'=>now(),
        ]);
        DB::table('reviews')->insert([
            'service_request_id'=>$requestId,
            'customer_id'=>$customer->id,'provider_id'=>$providerUserId,'rating'=>5,
            'comment'=>'Bohat acha kaam','moderation_status'=>'approved',
            'created_at'=>now(),'updated_at'=>now(),
        ]);
        $response = $this->getJson('/api/v1/providers?verified=1&per_page=8')->assertOk();
        $response->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $good)
            ->assertJsonPath('data.0.is_verified', true)
            ->assertJsonPath('data.0.reviews_count', 1);
        $this->assertEquals(5, $response->json('data.0.rating_average'));
        $this->getJson("/api/v1/providers/{$good}")->assertOk()
            ->assertJsonPath('data.is_verified', true)
            ->assertJsonPath('data.reviews_count', 1);
    }
    public function test_no_approved_provider_returns_empty_not_fake(): void
    {
        $this->provider('03003330005', 'pending_review', false);
        $this->getJson('/api/v1/providers?verified=1')->assertOk()->assertJsonCount(0, 'data');
    }
}
