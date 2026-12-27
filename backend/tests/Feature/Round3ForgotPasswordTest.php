<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class Round3ForgotPasswordTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(string $mobile = '03005555555'): User
    {
        return User::create([
            'name' => 'Forgot User', 'email' => 'forgot-'.$mobile.'@example.test',
            'mobile' => $mobile, 'password' => Hash::make('oldpassword123'),
            'preferred_locale' => 'en', 'status' => 'active',
        ]);
    }

    private function requestCode(string $mobile): string
    {
        config(['app.env' => 'local', 'app.demo_otp_enabled' => true]);
        $send = $this->postJson('/api/v1/otp/send', ['mobile' => $mobile, 'purpose' => 'password_reset'])->assertOk();
        $this->assertNotEmpty($send->json('demo_otp'));
        return $send->json('demo_otp');
    }

    public function test_forgot_password_full_flow_with_code(): void
    {
        $user = $this->makeUser();
        // +92 format se code mango, phir code ke sath reset karo.
        $code = $this->requestCode('+92 300-5555555');
        $this->postJson('/api/v1/auth/password/reset', [
            'mobile' => '03005555555', 'code' => $code,
            'password' => 'newpassword123', 'password_confirmation' => 'newpassword123',
        ])->assertOk();
        // Purana password fail, naya pass.
        $this->postJson('/api/v1/auth/login', ['mobile' => '03005555555', 'password' => 'oldpassword123'])
            ->assertUnprocessable();
        $this->postJson('/api/v1/auth/login', ['mobile' => '03005555555', 'password' => 'newpassword123'])
            ->assertOk()->assertJsonStructure(['token']);
        // Wahi code dobara istemal nahi ho sakta.
        $this->postJson('/api/v1/auth/password/reset', [
            'mobile' => '03005555555', 'code' => $code,
            'password' => 'anotherpass123', 'password_confirmation' => 'anotherpass123',
        ])->assertUnprocessable();
    }

    public function test_wrong_and_expired_code_rejected(): void
    {
        $this->makeUser('03006666666');
        $code = $this->requestCode('03006666666');
        $wrong = $code === '000000' ? '111111' : '000000';
        $this->postJson('/api/v1/auth/password/reset', [
            'mobile' => '03006666666', 'code' => $wrong,
            'password' => 'newpassword123', 'password_confirmation' => 'newpassword123',
        ])->assertUnprocessable();
        // Code expire kar do, sahi code bhi reject ho.
        DB::table('otp_verifications')->where('mobile', '03006666666')
            ->update(['expires_at' => now()->subMinute()]);
        $this->postJson('/api/v1/auth/password/reset', [
            'mobile' => '03006666666', 'code' => $code,
            'password' => 'newpassword123', 'password_confirmation' => 'newpassword123',
        ])->assertUnprocessable();
    }

    public function test_unregistered_number_gets_generic_message_no_code(): void
    {
        config(['app.env' => 'local', 'app.demo_otp_enabled' => true]);
        $this->postJson('/api/v1/otp/send', ['mobile' => '03007777777', 'purpose' => 'password_reset'])
            ->assertOk()
            ->assertJsonMissingPath('demo_otp')
            ->assertJsonPath('message', 'If this mobile number is registered, a 6-digit code has been sent.');
        $this->assertDatabaseMissing('otp_verifications', ['mobile' => '03007777777']);
        // Reset par bhi wahi aam ghalti, account ka pata nahi chalta.
        $this->postJson('/api/v1/auth/password/reset', [
            'mobile' => '03007777777', 'code' => '123456',
            'password' => 'newpassword123', 'password_confirmation' => 'newpassword123',
        ])->assertUnprocessable();
    }

    public function test_resend_cooldown_blocks_immediate_second_code(): void
    {
        $this->makeUser('03008888888');
        $this->requestCode('03008888888');
        config(['app.env' => 'local', 'app.demo_otp_enabled' => true]);
        $this->postJson('/api/v1/otp/send', ['mobile' => '03008888888', 'purpose' => 'password_reset'])
            ->assertStatus(429);
    }
}
