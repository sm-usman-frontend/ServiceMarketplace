<?php
namespace Tests\Feature;
use App\Models\User;
use App\Support\CategoryCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class Round11CategoryImagesTest extends TestCase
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
    private function makeUser(string $role, string $mobile): User
    {
        $u = new User();
        $u->forceFill(['name'=>ucfirst($role),'email'=>$mobile.'@example.test','mobile'=>$mobile,
            'password'=>Hash::make('TestPass123'),'preferred_locale'=>'en','status'=>'active'])->save();
        DB::table('role_user')->insert(['role_id'=>DB::table('roles')->where('name',$role)->value('id'),'user_id'=>$u->id]);
        return $u;
    }
    public function test_all_73_categories_have_default_related_image(): void
    {
        $rows = DB::table('categories')->whereNull('deleted_at')->get();
        $this->assertCount(73, $rows);
        foreach ($rows as $row) {
            $this->assertSame('/images/categories/'.$row->slug.'.svg', $row->image_path, $row->slug);
            $this->assertFileExists(base_path('../frontend/public/images/categories/'.$row->slug.'.svg'), $row->slug);
        }
        $this->getJson('/api/v1/categories')->assertOk()
            ->assertJsonPath('data.0.image_url', '/images/categories/plumber.svg');
    }
    public function test_admin_can_upload_url_and_reset_category_image(): void
    {
        Storage::fake('public');
        $admin = $this->makeUser('super_admin', '03002220001');
        $id = DB::table('categories')->where('slug','plumber')->value('id');
        $this->actingAs($admin)->postJson("/api/v1/admin/categories/{$id}/image", [
            'image' => UploadedFile::fake()->image('plumber.jpg', 640, 400),
        ])->assertOk()->assertJsonPath('data.is_custom_image', true);
        $path = DB::table('categories')->where('id',$id)->value('image_path');
        Storage::disk('public')->assertExists($path);
        $this->getJson('/api/v1/categories')->assertOk()
            ->assertJsonPath('data.0.image_url', '/storage/'.$path);
        // Sync (migrate) admin-changed image overwrite na kare
        CategoryCatalog::sync();
        $this->assertSame($path, DB::table('categories')->where('id',$id)->value('image_path'));
        $this->actingAs($admin)->postJson("/api/v1/admin/categories/{$id}/image", [
            'image_url' => 'https://example.com/custom-plumber.jpg',
        ])->assertOk()->assertJsonPath('data.image_url', 'https://example.com/custom-plumber.jpg');
        Storage::disk('public')->assertMissing($path);
        $this->actingAs($admin)->postJson("/api/v1/admin/categories/{$id}/image", ['reset'=>true])
            ->assertOk()->assertJsonPath('data.image_url', '/images/categories/plumber.svg')
            ->assertJsonPath('data.is_custom_image', false);
    }
    public function test_guest_and_customer_cannot_change_category_image(): void
    {
        $id = DB::table('categories')->where('slug','electrician')->value('id');
        $this->postJson("/api/v1/admin/categories/{$id}/image", ['reset'=>true])->assertUnauthorized();
        $customer = $this->makeUser('customer', '03002220002');
        $this->actingAs($customer)->postJson("/api/v1/admin/categories/{$id}/image", ['reset'=>true])->assertForbidden();
        $this->assertSame('/images/categories/electrician.svg',
            DB::table('categories')->where('id',$id)->value('image_path'));
    }
    public function test_invalid_upload_rejected(): void
    {
        $admin = $this->makeUser('super_admin', '03002220003');
        $id = DB::table('categories')->where('slug','painter')->value('id');
        $this->actingAs($admin)->postJson("/api/v1/admin/categories/{$id}/image", [
            'image' => UploadedFile::fake()->create('evil.php', 10, 'application/x-php'),
        ])->assertUnprocessable();
    }
}
