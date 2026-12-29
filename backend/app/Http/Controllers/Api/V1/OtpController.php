<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use App\Contracts\SmsNotificationAdapter;
use App\Contracts\EmailNotificationAdapter;

class OtpController extends Controller
{
    public function send(Request $request)
    {
        $data=$request->validate(['mobile'=>['required','string','max:20'],'purpose'=>['required','in:registration,password_reset,provider_activation']]);
        // Mobile hamesha aik hi format mein store/check ho, chahe user
        // +92 wala format likhe ya 03 wala.
        $mobile=AuthController::normalizeMobile($data['mobile']);
        $user=DB::table('users')->where('mobile',$mobile)->first();
        // Account enumeration rokne ke liye: password reset / activation par
        // agar number registered nahi, tab bhi wahi aam message jata hai,
        // code nahi banta aur pata nahi chalta ke account hai ya nahi.
        if (in_array($data['purpose'],['password_reset','provider_activation'],true) && !$user) {
            return response()->json([
                'message'=>'If this mobile number is registered, a 6-digit code has been sent.',
                'expires_in'=>600,
                'delivery'=>['sms'=>false,'email'=>false],
            ]);
        }
        $sentToday=DB::table('otp_verifications')->where('mobile',$mobile)->where('created_at','>=',now()->startOfDay())->count();
        if ($sentToday>=10) return response()->json(['message'=>'Too many codes requested today. Please try again tomorrow.'],429);
        $existing=DB::table('otp_verifications')->where('mobile',$mobile)->where('purpose',$data['purpose'])->latest('id')->first();
        if ($existing && $existing->last_sent_at) {
            $retryAfter=60-now()->diffInSeconds(now()->parse($existing->last_sent_at),true);
            if ($retryAfter>0 && now()->lt(now()->parse($existing->last_sent_at)->addSeconds(60))) {
                return response()->json(['message'=>'Please wait before requesting another code','retry_after'=>(int)ceil($retryAfter)],429);
            }
        }
        $code=(string)random_int(100000,999999);
        DB::table('otp_verifications')->insert([
            'mobile'=>$mobile,'purpose'=>$data['purpose'],'code_hash'=>Hash::make($code),
            'attempts'=>0,'expires_at'=>now()->addMinutes(10),'last_sent_at'=>now(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        // Asal SMS sirf tab jata hai jab SMS provider configure ho.
        // Provider na ho to adapter false deta hai, jhoota claim nahi hota.
        $smsDelivered=app(SmsNotificationAdapter::class)->send($mobile,'Your ServiceMarketplace code is '.$code.'. It expires in 10 minutes.',[
            'template'=>'otp','purpose'=>$data['purpose'],'user_id'=>$user->id ?? null,
        ]);
        $emailDelivered=false;
        if($user && $user->email && !str_ends_with($user->email,'@mobile.local')){
            $emailDelivered=app(EmailNotificationAdapter::class)->send($user->email,'Your ServiceMarketplace code','Your code is '.$code.'. It expires in 10 minutes.',[
                'template'=>'otp','purpose'=>$data['purpose'],'user_id'=>$user->id,
            ]);
        }
        $response=[
            'message'=>'If this mobile number is registered, a 6-digit code has been sent.',
            'expires_in'=>600,
            'delivery'=>['sms'=>$smsDelivered,'email'=>$emailDelivered],
        ];
        // Demo code sirf local/testing demo mode mein screen par dikhta hai,
        // production mein kabhi nahi.
        $demoSetting=DB::table('platform_settings')->where('key','demo_otp_enabled')->value('value');
        $demoEnabled=$demoSetting===null ? config('app.demo_otp_enabled') : $demoSetting==='true';
        if ($demoEnabled && in_array(config('app.env'),['local','testing'],true)) {
            $response['demo_otp']=$code;
        }
        return response()->json($response);
    }

    public function verify(Request $request)
    {
        $data=$request->validate(['mobile'=>['required','string','max:20'],'purpose'=>['required','in:registration,password_reset,provider_activation'],'code'=>['required','digits:6']]);
        $mobile=AuthController::normalizeMobile($data['mobile']);
        $record=DB::table('otp_verifications')->where('mobile',$mobile)->where('purpose',$data['purpose'])->latest('id')->first();
        if (!$record || $record->verified_at || now()->gt($record->expires_at)) return response()->json(['message'=>'Code expired or invalid. Please request a new code.'],422);
        if ($record->attempts>=5) return response()->json(['message'=>'Too many wrong attempts. Please request a new code.'],429);
        if (!Hash::check($data['code'],$record->code_hash)) {
            DB::table('otp_verifications')->where('id',$record->id)->increment('attempts');
            return response()->json(['message'=>'Invalid code. Please check and try again.'],422);
        }
        DB::table('otp_verifications')->where('id',$record->id)->update(['verified_at'=>now(),'updated_at'=>now()]);
        DB::table('users')->where('mobile',$mobile)->update(['mobile_verified_at'=>now(),'updated_at'=>now()]);
        return response()->json(['message'=>'Mobile verified']);
    }
}
