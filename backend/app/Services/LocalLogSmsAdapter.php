<?php

namespace App\Services;

use App\Contracts\SmsNotificationAdapter;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class LocalLogSmsAdapter implements SmsNotificationAdapter
{
    public function send(string $to, string $message, array $context = []): bool
    {
        $webhook=config('services.sms.webhook_url');
        try {
            if ($webhook) {
                $response=\Illuminate\Support\Facades\Http::timeout(10)->withHeaders([
                    'Authorization'=>'Bearer '.(string)config('services.sms.token',''),
                ])->post($webhook,['to'=>$to,'message'=>$message]+$context);
                $status=$response->successful()?'sent':'failed';
                $error=$response->successful()?null:'HTTP '.$response->status();
            } else {
                $status='disabled';
                $error='SMS webhook provider is not configured';
            }
        } catch (\Throwable $exception) {
            $status='failed';
            $error=$exception->getMessage();
        }
        DB::table('notification_delivery_logs')->insert([
            'user_id'=>$context['user_id']??null,'channel'=>'sms','template'=>$context['template']??'generic',
            'status'=>$status,'attempt_count'=>1,'error'=>$error,'created_at'=>now(),'updated_at'=>now(),
        ]);
        Log::info('Local SMS notification adapter', [
            'delivery'=>$status,
            'to_masked' => substr($to, 0, 4).'****'.substr($to, -3),
            'context' => $context,
            'error'=>$error,
        ]);
        return $status==='sent';
    }
}
