<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class ApiHealthTest extends TestCase
{
    use RefreshDatabase;
    public function test_health_endpoint_returns_ok(): void
    {
        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertJson(['status' => 'ok', 'version' => 'v1']);
    }

    public function test_categories_are_public(): void
    {
        $this->getJson('/api/v1/categories')->assertOk();
    }

    public function test_demo_otp_can_be_requested_and_verified(): void
    {
        config(['app.env' => 'local', 'app.demo_otp_enabled' => true]);
        $send=$this->postJson('/api/v1/otp/send',['mobile'=>'03001234567','purpose'=>'registration']);
        $send->assertOk()->assertJsonStructure(['message','expires_in','demo_otp']);

        $code=$send->json('demo_otp');
        $this->postJson('/api/v1/otp/verify',['mobile'=>'03001234567','purpose'=>'registration','code'=>$code])
            ->assertOk()
            ->assertJson(['message'=>'Mobile verified']);
    }

    public function test_contractor_inquiry_requires_consent(): void
    {
        $this->postJson('/api/v1/contractor-inquiries',[
            'name'=>'Test User','phone'=>'03001234567','project_type'=>'Renovation',
            'location'=>'Lahore','description'=>'Bathroom renovation','consent'=>true,
        ])->assertCreated();

        $this->postJson('/api/v1/contractor-inquiries',[
            'name'=>'Test User','phone'=>'03001234567','project_type'=>'Renovation',
            'location'=>'Lahore','description'=>'Bathroom renovation','consent'=>false,
        ])->assertUnprocessable();
    }

    public function test_provider_application_requires_provider_role(): void
    {
        $roleId=DB::table('roles')->insertGetId(['name'=>'customer','display_name'=>'Customer','created_at'=>now(),'updated_at'=>now()]);
        $user=User::create(['name'=>'Customer','email'=>'customer1@example.test','mobile'=>'03001111111','password'=>Hash::make('password123'),'preferred_locale'=>'en']);
        DB::table('role_user')->insert(['role_id'=>$roleId,'user_id'=>$user->id]);

        $this->actingAs($user,'sanctum')->postJson('/api/v1/providers/apply',[
            'category_id'=>1,'description'=>'Test service','city'=>'Lahore',
        ])->assertForbidden();
    }

    public function test_admin_dashboard_requires_admin_role(): void
    {
        $user=User::create(['name'=>'Customer','email'=>'customer2@example.test','mobile'=>'03002222222','password'=>Hash::make('password123'),'preferred_locale'=>'en']);
        $this->actingAs($user,'sanctum')->getJson('/api/v1/admin/dashboard')->assertForbidden();
    }
    public function test_password_reset_requires_verified_password_otp(): void
    {
        $user=User::create(['name'=>'Reset User','email'=>'reset@example.test','mobile'=>'03003333333','password'=>Hash::make('oldpassword'),'preferred_locale'=>'en']);

        config(['app.env'=>'local','app.demo_otp_enabled'=>true]);
        $send=$this->postJson('/api/v1/otp/send',['mobile'=>$user->mobile,'purpose'=>'password_reset'])->assertOk();
        $code=$send->json('demo_otp');
        // Round 13: code reset request mein lazmi hai; bina code reset band hai
        // (verified-window takeover rok), code ke sath reset chalta hai.
        $this->postJson('/api/v1/auth/password/reset',[
            'mobile'=>$user->mobile,'password'=>'newpassword123','password_confirmation'=>'newpassword123',
        ])->assertStatus(422);
        $this->postJson('/api/v1/auth/password/reset',[
            'mobile'=>$user->mobile,'code'=>$code,'password'=>'newpassword123','password_confirmation'=>'newpassword123',
        ])->assertOk();
    }
    public function test_sitemap_is_public_xml(): void
    {
        $this->get('/sitemap.xml')->assertOk()->assertHeader('content-type','application/xml; charset=UTF-8');
    }
    public function test_subcategories_endpoint_is_public(): void
    {
        $this->getJson('/api/v1/subcategories')->assertOk();
    }
    public function test_public_provider_listing_hides_private_fields(): void
    {
        $response=$this->getJson('/api/v1/providers');
        $response->assertOk();
        $json=json_encode($response->json());
        $this->assertStringNotContainsString('mobile',strtolower($json));
        $this->assertStringNotContainsString('latitude',strtolower($json));
        $this->assertStringNotContainsString('longitude',strtolower($json));
    }
    public function test_admin_can_create_edit_and_translate_subcategory(): void
    {
        $roleId=DB::table('roles')->insertGetId([
            'name'=>'super_admin','display_name'=>'Super Admin','created_at'=>now(),'updated_at'=>now(),
        ]);
        $user=User::create([
            'name'=>'Admin','email'=>'admin-subcategory@example.test','mobile'=>'03004444444',
            'password'=>Hash::make('password123'),'preferred_locale'=>'en',
        ]);
        DB::table('role_user')->insert(['role_id'=>$roleId,'user_id'=>$user->id]);
        $categoryId=DB::table('categories')->insertGetId([
            'name'=>'Repairs','slug'=>'repairs','sort_order'=>1,'is_active'=>true,
            'created_at'=>now(),'updated_at'=>now(),
        ]);

        $created=$this->actingAs($user,'sanctum')->postJson('/api/v1/admin/subcategories',[
            'category_id'=>$categoryId,'name'=>'AC Repair','slug'=>'ac-repair','is_active'=>true,
            'translations'=>['en'=>'AC Repair','ur'=>'ای سی مرمت','roman'=>'AC Repair'],
        ]);
        $created->assertCreated();
        $id=$created->json('data.id');

        $this->actingAs($user,'sanctum')->patchJson("/api/v1/admin/subcategories/$id",[
            'name'=>'Air Conditioner Repair','is_active'=>false,
            'translations'=>['en'=>'Air Conditioner Repair','ur'=>'ایئر کنڈیشنر مرمت','roman'=>'AC Repair'],
        ])->assertOk();

        $this->actingAs($user,'sanctum')->getJson('/api/v1/admin/subcategories')
            ->assertOk()
            ->assertJsonFragment(['name'=>'Air Conditioner Repair','is_active'=>0]);
        $this->assertDatabaseHas('subcategory_translations',[
            'subcategory_id'=>$id,'locale'=>'ur','name'=>'ایئر کنڈیشنر مرمت',
        ]);
    }
    public function test_customer_registration_and_login_without_email(): void
    {
        DB::table('roles')->insert([
            'name'=>'customer','display_name'=>'Customer','created_at'=>now(),'updated_at'=>now(),
        ]);
        $mobile='03008888888';
        $this->postJson('/api/v1/auth/register',[
            'name'=>'Mobile Customer','mobile'=>$mobile,'password'=>'StrongPassword123',
            'password_confirmation'=>'StrongPassword123','role'=>'customer','province'=>'Punjab','city'=>'Lahore','area'=>'Johar Town','consent'=>true,
        ])->assertCreated()->assertJsonStructure(['token','user']);

        $this->postJson('/api/v1/auth/login',['mobile'=>$mobile,'password'=>'StrongPassword123'])
            ->assertOk()->assertJsonStructure(['token','user']);
        $this->assertDatabaseHas('customer_profiles',['province'=>'Punjab','city'=>'Lahore','area'=>'Johar Town']);
    }

    public function test_free_manual_payment_mode_can_be_activated_securely(): void
    {
        $roleId=DB::table('roles')->insertGetId([
            'name'=>'super_admin','display_name'=>'Super Admin','created_at'=>now(),'updated_at'=>now(),
        ]);
        $user=User::create([
            'name'=>'Free Mode Admin','email'=>'free-mode-admin@example.test','mobile'=>'03005555555',
            'password'=>Hash::make('password123'),'preferred_locale'=>'en',
        ]);
        DB::table('role_user')->insert(['role_id'=>$roleId,'user_id'=>$user->id]);

        $this->actingAs($user,'sanctum')->putJson('/api/v1/admin/settings',[
            'payment_mode'=>'free_manual',
            'paid_gateway_enabled'=>false,
            'contact_unlock_manual_approval'=>true,
            'contact_unlock_fee'=>0,
            'lead_fee'=>0,
            'commission_percent'=>0,
        ])->assertOk();

        $this->assertDatabaseHas('platform_settings',['key'=>'payment_mode','value'=>'free_manual']);
        $this->assertDatabaseHas('platform_settings',['key'=>'paid_gateway_enabled','value'=>'false']);
        $this->assertDatabaseHas('platform_settings',['key'=>'contact_unlock_manual_approval','value'=>'true']);
    }
}
