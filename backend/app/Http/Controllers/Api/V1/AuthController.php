<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\{User, CustomerProfile};
use Illuminate\Support\Facades\{DB, Hash};
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required','string','max:100'],
            'mobile' => ['required','string','max:20','unique:users,mobile'],
            'password' => ['required','confirmed',Password::min(8)],
            'role' => ['required','in:customer,provider'],
            'city' => ['required','string','max:100'],
            'province' => ['nullable','string','max:100'],
            'area' => ['nullable','string','max:100'],
            'email' => ['nullable','email','max:150','unique:users,email'],
            'consent' => ['accepted'],
        ]);
        $user = DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'] ?? preg_replace('/[^0-9]/','',(string)$data['mobile']).'@mobile.local',
                'mobile' => $data['mobile'],
                'password' => Hash::make($data['password']),
                'preferred_locale' => 'en',
            ]);
            $roleId = DB::table('roles')->where('name', $data['role'])->value('id');
            if ($roleId) DB::table('role_user')->insert(['role_id' => $roleId, 'user_id' => $user->id]);
            if ($data['role'] === 'customer') {
                CustomerProfile::create(['user_id' => $user->id, 'province' => $data['province'] ?? null, 'city' => $data['city'], 'area' => $data['area'] ?? null]);
            }
            DB::table('consent_records')->insert([
                'user_id'=>$user->id,'purpose'=>'account_registration','version'=>'1',
                'locale'=>'en','ip_address'=>request()->ip(),'accepted_at'=>now(),'created_at'=>now(),'updated_at'=>now(),
            ]);
            return $user;
        });
        return response()->json(['token' => $user->createToken('web')->plainTextToken, 'user' => $user], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate(['mobile' => ['required','string'], 'password' => ['required','string']]);
        $user = User::where('mobile', $data['mobile'])->first();
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Invalid mobile number or password'], 422);
        }
        if($user->status !== 'active'){
            return response()->json(['message'=>'This account is inactive or suspended'],403);
        }
        return response()->json(['token' => $user->createToken('web')->plainTextToken, 'user' => $user]);
    }
    public function me(Request $request) { return $request->user(); }
    public function logout(Request $request) {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Logged out']);
    }
    public function deleteAccount(Request $request)
    {
        $request->validate(['confirmation'=>['required','in:DELETE']]);
        $user=$request->user();
        DB::transaction(function() use($user){
            $user->update([
                'name'=>'Deleted User',
                'email'=>null,
                'mobile'=>'deleted-'.$user->id.'-'.now()->timestamp,
                'status'=>'inactive',
            ]);
            $user->tokens()->delete();
            DB::table('provider_profiles')->where('user_id',$user->id)->update(['deleted_at'=>now(),'is_active'=>false,'updated_at'=>now()]);
            DB::table('customer_profiles')->where('user_id',$user->id)->update(['deleted_at'=>now(),'updated_at'=>now()]);
            DB::table('notification_preferences')->where('user_id',$user->id)->delete();
        });
        DB::table('audit_logs')->insert([
            'user_id'=>$user->id,'action'=>'account.deleted',
            'auditable_type'=>User::class,'auditable_id'=>$user->id,
            'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['message'=>'Account deletion request recorded']);
    }
    public function resetPassword(Request $request)
    {
        $data=$request->validate([
            'mobile'=>['required','string','max:20','exists:users,mobile'],
            'password'=>['required','confirmed',Password::min(8)],
        ]);
        $verified=DB::table('otp_verifications')
            ->where('mobile',$data['mobile'])->where('purpose','password_reset')
            ->whereNotNull('verified_at')->latest('id')->first();
        abort_unless($verified && now()->lt(now()->parse($verified->verified_at)->addMinutes(30)),403,'Verified password-reset OTP required');
        $user=User::where('mobile',$data['mobile'])->firstOrFail();
        $user->update(['password'=>Hash::make($data['password'])]);
        $user->tokens()->delete();
        DB::table('otp_verifications')->where('id',$verified->id)->update(['verified_at'=>null,'updated_at'=>now()]);
        return response()->json(['message'=>'Password reset successfully']);
    }
    public function activateProvider(Request $request)
    {
        $data=$request->validate([
            'mobile'=>['required','string','max:20','exists:users,mobile'],
            'password'=>['required','confirmed',Password::min(12)],
        ]);
        $user=User::where('mobile',$data['mobile'])->firstOrFail();
        $profile=DB::table('provider_profiles')->where('user_id',$user->id)->first();
        abort_unless($profile && $profile->application_status==='approved' && $profile->is_active,403,'Provider approval is required');
        $verified=DB::table('otp_verifications')
            ->where('mobile',$data['mobile'])->where('purpose','provider_activation')
            ->whereNotNull('verified_at')->latest('id')->first();
        abort_unless($verified && now()->lt(now()->parse($verified->verified_at)->addMinutes(30)),403,'Verified provider activation OTP required');
        $user->update(['password'=>Hash::make($data['password'])]);
        DB::table('provider_profiles')->where('id',$profile->id)->update(['activated_at'=>now(),'updated_at'=>now()]);
        DB::table('otp_verifications')->where('id',$verified->id)->update(['verified_at'=>null,'updated_at'=>now()]);
        $user->tokens()->delete();
        return response()->json(['message'=>'Provider account activated']);
    }
}
