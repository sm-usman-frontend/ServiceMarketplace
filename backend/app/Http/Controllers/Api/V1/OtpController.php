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
        $existing=DB::table('otp_verifications')->where('mobile',$data['mobile'])->where('purpose',$data['purpose'])->latest()->first();
        if ($existing && $existing->last_sent_at && now()->lt(now()->parse($existing->last_sent_at)->addSeconds(60))) {
            return response()->json(['message'=>'Please wait before requesting another OTP'],429);
        }
        $code=(string)random_int(100000,999999);
        DB::table('otp_verifications')->insert([
            'mobile'=>$data['mobile'],'purpose'=>$data['purpose'],'code_hash'=>Hash::make($code),
            'attempts'=>0,'expires_at'=>now()->addMinutes(10),'last_sent_at'=>now(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        $smsDelivered=false;
        $emailDelivered=false;
        $sms=app(SmsNotificationAdapter::class);
        $smsDelivered=$sms->send($data['mobile'],'Your ServiceMarketplace OTP is '.$code.'. It expires in 10 minutes.',[
            'template'=>'otp','purpose'=>$data['purpose'],'user_id'=>DB::table('users')->where('mobile',$data['mobile'])->value('id'),
        ]);
        $emailAddress=DB::table('users')->where('mobile',$data['mobile'])->value('email');
        if($emailAddress){
            $email=app(EmailNotificationAdapter::class);
            $emailDelivered=$email->send($emailAddress,'Your ServiceMarketplace OTP','Your OTP is '.$code.'. It expires in 10 minutes.',[
                'template'=>'otp','purpose'=>$data['purpose'],'user_id'=>DB::table('users')->where('mobile',$data['mobile'])->value('id'),
            ]);
        }
        $response=['message'=>'OTP sent','expires_in'=>600];
        // Demo OTP is exposed only when explicitly enabled AND never in production.
        if (config('app.demo_otp_enabled') && in_array(config('app.env'),['local','testing'],true)) {
            $response['demo_otp']=$code;
        }
        $response['delivery']=['sms'=>$smsDelivered,'email'=>$emailDelivered];
        return response()->json($response);
    }
    public function verify(Request $request)
    {
        $data=$request->validate(['mobile'=>['required','string','max:20'],'purpose'=>['required','in:registration,password_reset,provider_activation'],'code'=>['required','digits:6']]);
        $record=DB::table('otp_verifications')->where('mobile',$data['mobile'])->where('purpose',$data['purpose'])->latest('id')->first();
        if (!$record || $record->verified_at || now()->gt($record->expires_at)) return response()->json(['message'=>'OTP expired or invalid'],422);
        if ($record->attempts>=5) return response()->json(['message'=>'Too many OTP attempts'],429);
        if (!Hash::check($data['code'],$record->code_hash)) {
            DB::table('otp_verifications')->where('id',$record->id)->increment('attempts');
            return response()->json(['message'=>'Invalid OTP'],422);
        }
        DB::table('otp_verifications')->where('id',$record->id)->update(['verified_at'=>now(),'updated_at'=>now()]);
        DB::table('users')->where('mobile',$data['mobile'])->update(['mobile_verified_at'=>now(),'updated_at'=>now()]);
        return response()->json(['message'=>'Mobile verified']);
    }
}
