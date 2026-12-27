<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * In-app notifications with trilingual title/message payloads.
 * `popup` notifications are shown once as a modal when the user next
 * opens/logs into the app, then marked read; they stay in the
 * notification list afterwards.
 */
class AppNotification
{
    public static function send(int $userId, string $type, array $title, array $message, bool $popup = false, array $extra = []): string
    {
        $id = (string) Str::uuid();
        DB::table('notifications')->insert([
            'id' => $id,
            'type' => $type,
            'notifiable_type' => \App\Models\User::class,
            'notifiable_id' => $userId,
            'data' => json_encode(array_merge([
                'type' => $type,
                'title' => $title,
                'message' => $message,
                'popup' => $popup,
            ], $extra), JSON_UNESCAPED_UNICODE),
            'read_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        return $id;
    }

    public static function providerApplicationSubmitted(int $userId): string
    {
        return self::send($userId, 'provider_application_submitted',
            ['en' => 'Application received', 'ur' => 'درخواست موصول ہو گئی', 'roman' => 'Application mil gayi hai'],
            ['en' => 'Your registration form has been sent to the Super Admin. After approval (usually within 12 hours) your profile will go live and you will see a confirmation here.',
             'ur' => 'آپ کا رجسٹریشن فارم سپر ایڈمن کو بھیج دیا گیا ہے۔ منظوری کے بعد (عموماً 12 گھنٹے کے اندر) آپ کی پروفائل لائیو ہو جائے گی اور آپ کو یہاں تصدیق نظر آئے گی۔',
             'roman' => 'Aap ka registration form Super Admin ko bhej diya gaya hai. Approval ke baad (aam taur par 12 ghante ke andar) aap ki profile live ho jayegi aur aap ko yahan confirmation nazar aayega.'],
            true);
    }

    public static function providerApproved(int $userId): string
    {
        // Approval popup purane "application submitted" popup ki jagah le.
        DB::table('notifications')->where('notifiable_type', \App\Models\User::class)
            ->where('notifiable_id', $userId)->where('type', 'provider_application_submitted')
            ->whereNull('read_at')->update(['read_at' => now(), 'updated_at' => now()]);
        return self::send($userId, 'provider_approved',
            ['en' => 'Congratulations! You are approved', 'ur' => 'مبارک ہو! آپ کی منظوری ہو گئی', 'roman' => 'Mubarak ho! Aap approve ho gaye hain'],
            ['en' => 'The Super Admin has approved your registration. Your provider profile is now live and customers can find you in your service category.',
             'ur' => 'سپر ایڈمن نے آپ کی رجسٹریشن منظور کر لی ہے۔ آپ کی پروفائل اب لائیو ہے اور گاہک آپ کو آپ کی سروس کی قسم میں تلاش کر سکتے ہیں۔',
             'roman' => 'Super Admin ne aap ki registration approve kar di hai. Aap ki profile ab live hai aur customers aap ko aap ki service category mein dhoond sakte hain.'],
            true);
    }

    public static function providerModerated(int $userId, string $status, ?string $reason = null): string
    {
        $approved = $status === 'approved';
        if ($approved) return self::providerApproved($userId);
        $changes = $status === 'changes_requested';
        return self::send($userId, $changes ? 'provider_changes_requested' : 'provider_rejected',
            $changes
                ? ['en' => 'Changes requested', 'ur' => 'تبدیلیاں درکار ہیں', 'roman' => 'Changes chahiye hain']
                : ['en' => 'Application not approved', 'ur' => 'درخواست منظور نہیں ہوئی', 'roman' => 'Application approve nahi hui'],
            ['en' => ($changes ? 'The Super Admin asked for changes in your application.' : 'The Super Admin could not approve your application.') . ($reason ? ' Reason: ' . $reason : ''),
             'ur' => ($changes ? 'سپر ایڈمن نے آپ کی درخواست میں تبدیلیاں مانگی ہیں۔' : 'سپر ایڈمن آپ کی درخواست منظور نہیں کر سکے۔') . ($reason ? ' وجہ: ' . $reason : ''),
             'roman' => ($changes ? 'Super Admin ne aap ki application mein changes mange hain.' : 'Super Admin aap ki application approve nahi kar sake.') . ($reason ? ' Wajah: ' . $reason : '')],
            true);
    }

    public static function welcome(int $userId): string
    {
        return self::send($userId, 'welcome',
            ['en' => 'Welcome to ServiceMarketplace', 'ur' => 'سروس مارکیٹ پلیس میں خوش آمدید', 'roman' => 'ServiceMarketplace mein khush aamdeed'],
            ['en' => 'Your account is ready. Find trusted local providers near you.',
             'ur' => 'آپ کا اکاؤنٹ تیار ہے۔ اپنے قریب قابلِ اعتماد مقامی فراہم کنندگان تلاش کریں۔',
             'roman' => 'Aap ka account tayyar hai. Apne qareeb trusted local providers dhoonden.'],
            false);
    }
}
