<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\{User, CustomerProfile, ProviderProfile};
use App\Support\AppNotification;
use Illuminate\Support\Facades\{DB, Hash};
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    /** Normalize Pakistani mobiles: +92 300-1234567 / 923001234567 -> 03001234567. */
    public static function normalizeMobile(?string $mobile): string
    {
        $digits = preg_replace('/[^0-9]/', '', (string) $mobile);
        if (str_starts_with($digits, '92') && strlen($digits) === 12) $digits = '0' . substr($digits, 2);
        return $digits;
    }

    /** Accept skills as array or comma-separated text; return clean unique list. */
    public static function normalizeSkills($skills): array
    {
        if (is_string($skills)) $skills = explode(',', $skills);
        if (!is_array($skills)) return [];
        $clean = [];
        foreach ($skills as $skill) {
            $skill = trim((string) $skill);
            if ($skill !== '' && mb_strlen($skill) <= 100) $clean[mb_strtolower($skill)] = $skill;
        }
        return array_values(array_slice($clean, 0, 30));
    }

    public function register(Request $request)
    {
        // Normalize before validation so duplicates/login match however typed.
        $request->merge(['mobile' => self::normalizeMobile($request->input('mobile'))]);
        if ($request->input('email') === '') $request->merge(['email' => null]);
        $data = $request->validate([
            'name' => ['required','string','max:100'],
            'mobile' => ['required','string','regex:/^03\d{9}$/','unique:users,mobile'],
            'password' => ['required','confirmed',Password::min(8)],
            'role' => ['required','in:customer,provider'],
            'city' => ['required','string','max:100'],
            'province' => ['nullable','string','max:100'],
            'area' => ['nullable','string','max:100'],
            'email' => ['nullable','email','max:150','unique:users,email'],
            'consent' => ['accepted'],
            'locale' => ['nullable','in:en,ur,roman'],
            // Provider profile (registration ke sath hi mukammal profile).
            'category_id' => ['nullable','integer','exists:categories,id'],
            'category_slug' => ['nullable','string','max:100','exists:categories,slug'],
            'business_name' => ['nullable','string','max:150'],
            'description' => ['nullable','string','max:3000'],
            'skills' => ['nullable'],
            'skills.*' => ['string','max:100'],
            'experience_years' => ['nullable','integer','min:0','max:70'],
            'service_radius_km' => ['nullable','integer','min:1','max:500'],
            'languages' => ['nullable','array','max:20'],
            'languages.*' => ['string','max:50'],
            'latitude' => ['nullable','numeric','between:-90,90'],
            'longitude' => ['nullable','numeric','between:-180,180'],
        ]);
        if ($data['role'] === 'provider' && empty($data['category_id']) && empty($data['category_slug'])) {
            return response()->json(['message' => 'Please select your main service category', 'errors' => ['category_id' => ['Please select your main service category']]], 422);
        }
        if (empty($data['email']) && User::where('email', $data['mobile'].'@mobile.local')->exists()) {
            return response()->json(['message' => 'This mobile number is already registered. Please login.', 'errors' => ['mobile' => ['This mobile number is already registered.']]], 422);
        }
        $skills = self::normalizeSkills($data['skills'] ?? []);
        $locale = $data['locale'] ?? 'en';
        $result = DB::transaction(function () use ($data, $skills, $locale) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'] ?? preg_replace('/[^0-9]/','',(string)$data['mobile']).'@mobile.local',
                'mobile' => $data['mobile'],
                'password' => Hash::make($data['password']),
                'preferred_locale' => $locale,
            ]);
            $roleId = DB::table('roles')->where('name', $data['role'])->value('id');
            if ($roleId) DB::table('role_user')->insert(['role_id' => $roleId, 'user_id' => $user->id]);
            $profile = null;
            if ($data['role'] === 'customer') {
                CustomerProfile::create(['user_id' => $user->id, 'province' => $data['province'] ?? null, 'city' => $data['city'], 'area' => $data['area'] ?? null]);
                AppNotification::welcome($user->id);
            } else {
                $categoryId = $data['category_id'] ?? DB::table('categories')->where('slug', $data['category_slug'])->value('id');
                $profile = ProviderProfile::create([
                    'user_id' => $user->id,
                    'category_id' => $categoryId,
                    'business_name' => $data['business_name'] ?? $data['name'],
                    'description' => $data['description'] ?? '',
                    'province' => $data['province'] ?? null,
                    'city' => $data['city'],
                    'area' => $data['area'] ?? null,
                    'skills' => $skills ? implode(', ', $skills) : null,
                    'languages' => $data['languages'] ?? ['English', 'Urdu'],
                    'experience_years' => $data['experience_years'] ?? null,
                    'service_radius_km' => $data['service_radius_km'] ?? 10,
                    'latitude' => $data['latitude'] ?? null,
                    'longitude' => $data['longitude'] ?? null,
                    'application_status' => 'pending_review',
                    'is_active' => false,
                ]);
                foreach ($skills as $skill) {
                    DB::table('provider_skills')->insert(['provider_profile_id' => $profile->id, 'name' => $skill, 'created_at' => now(), 'updated_at' => now()]);
                }
                AppNotification::providerApplicationSubmitted($user->id);
            }
            DB::table('consent_records')->insert([
                'user_id'=>$user->id,'purpose'=>'account_registration','version'=>'1',
                'locale'=>$locale,'ip_address'=>request()->ip(),'accepted_at'=>now(),'created_at'=>now(),'updated_at'=>now(),
            ]);
            return [$user, $profile];
        });
        [$user, $profile] = $result;
        return response()->json([
            'token' => $user->createToken('web')->plainTextToken,
            'user' => $user,
            'provider_profile' => $profile ? array_merge($profile->toArray(), ['skills_list' => $skills]) : null,
            'popup' => $data['role'] === 'provider' ? 'provider_application_submitted' : 'welcome',
        ], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate(['mobile' => ['required','string'], 'password' => ['required','string']]);
        $identifier = trim($data['mobile']);
        if (str_contains($identifier, '@')) {
            $user = User::where('email', $identifier)->first();
        } elseif (preg_match('/^[+\d][\d\s-]*$/', $identifier)) {
            $user = User::where('mobile', self::normalizeMobile($identifier))->first();
        } else {
            $user = User::whereRaw('LOWER(username) = ?', [mb_strtolower($identifier)])->first();
        }
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Invalid mobile number or password'], 422);
        }
        if($user->status !== 'active'){
            return response()->json(['message'=>'This account is inactive or suspended'],403);
        }
        return response()->json(['token' => $user->createToken('web')->plainTextToken, 'user' => $user, 'roles' => self::rolesOf($user->id)]);
    }
    public static function rolesOf(int $userId): array
    {
        return DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$userId)->pluck('roles.name')->all();
    }
    public function me(Request $request)
    {
        $user = $request->user();
        return response()->json(array_merge($user->toArray(), ['roles' => self::rolesOf($user->id)]));
    }
    public function changePassword(Request $request)
    {
        $user = $request->user();
        $isSuperAdmin = in_array('super_admin', self::rolesOf($user->id), true);
        $data = $request->validate([
            'current_password' => ['required','string'],
            'password' => ['required','confirmed', Password::min(8)],
        ]);
        if (! Hash::check($data['current_password'], $user->password)) {
            return response()->json(['message' => 'Current password is incorrect', 'errors' => ['current_password' => ['Current password is incorrect']]], 422);
        }
        if (Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'New password must be different from the current password', 'errors' => ['password' => ['New password must be different from the current password']]], 422);
        }
        $user->update(['password' => Hash::make($data['password'])]);
        // Dusre sessions/tokens revoke, current session chalta rahe.
        $currentTokenId = $user->currentAccessToken()?->id;
        $user->tokens()->when($currentTokenId, fn ($q) => $q->where('id','!=',$currentTokenId))->delete();
        DB::table('audit_logs')->insert([
            'user_id'=>$user->id,'action'=>'auth.password.changed',
            'auditable_type'=>User::class,'auditable_id'=>$user->id,
            'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['message' => 'Password changed successfully. Other sessions have been signed out.']);
    }
    public function logout(Request $request) {
        $token = $request->user()->currentAccessToken();
        if ($token && method_exists($token, 'delete')) $token->delete();
        return response()->json(['message' => 'Logged out']);
    }
    public function deleteAccount(Request $request)
    {
        $request->validate(['confirmation'=>['required','in:DELETE']]);
        $user=$request->user();
        abort_if(in_array('super_admin', self::rolesOf($user->id), true), 422, 'Super Admin account cannot be deleted this way. Transfer the role first.');
        DB::transaction(function() use($user){
            $user->update([
                'name'=>'Deleted User',
                'username'=>null,
                'email'=>'deleted-'.$user->id.'@deleted.local',
                'mobile'=>substr('del'.$user->id.now()->timestamp, 0, 20),
                'status'=>'inactive',
            ]);
            DB::table('users')->where('id',$user->id)->update(['deleted_at'=>now()]);
            $user->tokens()->delete();
            DB::table('role_user')->where('user_id',$user->id)->delete();
            DB::table('provider_profiles')->where('user_id',$user->id)->update(['deleted_at'=>now(),'is_active'=>false,'business_name'=>'Deleted Provider','description'=>'','skills'=>null,'profile_photo_path'=>null,'latitude'=>null,'longitude'=>null,'updated_at'=>now()]);
            DB::table('provider_skills')->whereIn('provider_profile_id', DB::table('provider_profiles')->where('user_id',$user->id)->pluck('id'))->delete();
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
            'mobile'=>['required','string','max:20'],
            'code'=>['required','digits:6'],
            'password'=>['required','confirmed',Password::min(8)],
        ]);
        $mobile=self::normalizeMobile($data['mobile']);
        $user=User::where('mobile',$mobile)->first();
        // Enumeration rokne ke liye ghalat number par bhi wahi message.
        $invalid=['message'=>'Invalid or expired code. Please request a new code and try again.'];
        if (!$user) return response()->json($invalid,422);
        $record=DB::table('otp_verifications')
            ->where('mobile',$mobile)->where('purpose','password_reset')
            ->latest('id')->first();
        // Code isi request mein lazmi verify hota hai; sirf number jaan kar
        // verified-window mein password set karna band hai (takeover rok).
        if (!$record || $record->verified_at || now()->gt($record->expires_at)) {
            return response()->json($invalid,422);
        }
        if ($record->attempts>=5) {
            return response()->json(['message'=>'Too many wrong attempts. Please request a new code.'],429);
        }
        if (!Hash::check($data['code'],$record->code_hash)) {
            DB::table('otp_verifications')->where('id',$record->id)->increment('attempts');
            return response()->json($invalid,422);
        }
        $user->update(['password'=>Hash::make($data['password'])]);
        $user->tokens()->delete();
        // Code aik hi dafa istemal hota hai.
        DB::table('otp_verifications')->where('id',$record->id)
            ->update(['verified_at'=>null,'expires_at'=>now(),'updated_at'=>now()]);
        return response()->json(['message'=>'Password reset successfully. Please login with your new password.']);
    }
    public function activateProvider(Request $request)
    {
        $data=$request->validate([
            'mobile'=>['required','string','max:20'],
            'code'=>['required','digits:6'],
            'password'=>['required','confirmed',Password::min(8)],
        ]);
        $data['mobile']=self::normalizeMobile($data['mobile']);
        $user=User::where('mobile',$data['mobile'])->first();
        abort_unless($user,422,'Invalid mobile number');
        $profile=DB::table('provider_profiles')->where('user_id',$user->id)->first();
        abort_unless($profile && $profile->application_status==='approved' && $profile->is_active,403,'Provider approval is required');
        $verified=DB::table('otp_verifications')
            ->where('mobile',$data['mobile'])->where('purpose','provider_activation')
            ->latest('id')->first();
        abort_unless($verified && !$verified->verified_at && now()->lt($verified->expires_at) && $verified->attempts<5,403,'Invalid or expired activation code');
        if (!Hash::check($data['code'],$verified->code_hash)) {
            DB::table('otp_verifications')->where('id',$verified->id)->increment('attempts');
            abort(403,'Invalid or expired activation code');
        }
        $user->update(['password'=>Hash::make($data['password'])]);
        DB::table('provider_profiles')->where('id',$profile->id)->update(['activated_at'=>now(),'updated_at'=>now()]);
        DB::table('otp_verifications')->where('id',$verified->id)->update(['verified_at'=>null,'expires_at'=>now(),'updated_at'=>now()]);
        $user->tokens()->delete();
        return response()->json(['message'=>'Provider account activated']);
    }
}
