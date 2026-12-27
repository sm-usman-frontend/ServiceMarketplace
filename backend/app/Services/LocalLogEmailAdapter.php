<?php

namespace App\Services;

use App\Contracts\EmailNotificationAdapter;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class LocalLogEmailAdapter implements EmailNotificationAdapter
{
    public function send(string $to, string $subject, string $body, array $context = []): bool
    {
        try {
            if (config('mail.default') === 'smtp' || config('mail.default') === 'sendmail') {
                \Illuminate\Support\Facades\Mail::raw($body, function($message) use($to,$subject){ $message->to($to)->subject($subject); });
                $status='sent';
                $error=null;
            } else {
                $status='disabled';
                $error='SMTP email provider is not configured';
            }
        } catch (\Throwable $exception) {
            $status='failed';
            $error=$exception->getMessage();
        }
        DB::table('notification_delivery_logs')->insert([
            'user_id'=>$context['user_id']??null,'channel'=>'email','template'=>$context['template']??'generic',
            'status'=>$status,'attempt_count'=>1,'error'=>$error,'created_at'=>now(),'updated_at'=>now(),
        ]);
        Log::info('Email notification adapter', ['delivery'=>$status,'to'=>$to,'subject'=>$subject,'error'=>$error]);
        return $status==='sent';
    }
}
