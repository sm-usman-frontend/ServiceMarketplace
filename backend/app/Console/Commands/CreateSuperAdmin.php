<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Http\Controllers\Api\V1\AuthController;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class CreateSuperAdmin extends Command
{
    protected $signature = 'service-marketplace:create-super-admin {--name=Super Admin} {--username=} {--email=} {--mobile=}';

    protected $description = 'Create or promote the super administrator (existing account with same username, email or mobile is reused)';

    public function handle()
    {
        $name = (string) $this->option('name');
        $email = mb_strtolower(trim((string) $this->option('email')));
        $mobileRaw = trim((string) $this->option('mobile'));
        $username = trim((string) $this->option('username'));
        if ($username !== '' && !preg_match('/^[A-Za-z0-9_.-]{3,50}$/', $username)) {
            $this->error('Username must be 3-50 characters: letters, numbers, dot, dash or underscore.');
            return self::FAILURE;
        }
        if ($email === '') $email = mb_strtolower(trim((string) $this->ask('Admin email')));
        if ($mobileRaw === '') $mobileRaw = trim((string) $this->ask('Verified admin mobile'));
        // Mobile hamesha ek hi format mein: +92 / 92 / 03 sab 03... ban jata hai.
        $mobile = AuthController::normalizeMobile($mobileRaw);

        $password = $this->secret('Admin password');
        $confirm = $this->secret('Confirm admin password');
        if ($password === null || $password !== $confirm) {
            $this->error('Passwords do not match.');
            return self::FAILURE;
        }
        if (strlen($password) < 8) {
            $this->error('Use at least 8 characters for the super-admin password. A longer, stronger password is recommended.');
            return self::FAILURE;
        }
        $roleId = DB::table('roles')->where('name', 'super_admin')->value('id');
        if (!$roleId) {
            $this->error('Run database seeders before creating the administrator.');
            return self::FAILURE;
        }

        // Existing account username, email ya mobile — kisi se bhi mile to wahi
        // account Super Admin banta hai. Pehle sirf email match hota tha, is liye
        // mobile par pehle se account ho to duplicate-mobile crash aa jata tha.
        $matches = []; // user id => kin identifiers se mila
        $addMatch = function (?User $found, string $via) use (&$matches) {
            if ($found) $matches[$found->id][] = $via;
        };
        if ($username !== '') {
            $addMatch(User::whereRaw('LOWER(username) = ?', [mb_strtolower($username)])->first(), 'username');
        }
        if ($email !== '') {
            $addMatch(User::whereRaw('LOWER(email) = ?', [$email])->first(), 'email');
        }
        if ($mobile !== '') {
            // Purane accounts mein mobile +92 / 92 format mein bhi ho sakta hai.
            $variants = array_unique(array_filter([
                $mobile,
                $mobileRaw,
                str_starts_with($mobile, '0') ? '92' . substr($mobile, 1) : null,
                str_starts_with($mobile, '0') ? '+92' . substr($mobile, 1) : null,
            ]));
            $addMatch(User::whereIn('mobile', $variants)->first(), 'mobile');
        }

        if (count($matches) > 1) {
            $parts = [];
            foreach ($matches as $vias) $parts[] = implode('+', $vias);
            $this->error('CONFLICT: username, email aur mobile alag alag accounts par hain (' . implode(' / ', $parts) . '). '
                . 'Pehle woh accounts theek karo ya dusra username/email/mobile istemal karo. Koi change nahi kiya gaya.');
            return self::FAILURE;
        }

        $existing = $matches ? User::find(array_key_first($matches)) : null;

        $user = DB::transaction(function () use ($existing, $name, $username, $email, $mobile, $password, $roleId) {
            $attributes = [
                'name' => $name,
                'username' => $username !== '' ? $username : ($existing?->username),
                'email' => $email !== '' ? $email : ($existing?->email),
                'mobile' => $mobile !== '' ? $mobile : ($existing?->mobile),
                'password' => Hash::make($password),
                'preferred_locale' => $existing?->preferred_locale ?: 'en',
                'status' => 'active',
                'mobile_verified_at' => now(),
            ];
            if ($existing) {
                $existing->forceFill($attributes)->save();
                $user = $existing->fresh();
            } else {
                $user = new User();
                $user->forceFill($attributes)->save();
            }
            DB::table('role_user')->updateOrInsert(['role_id' => $roleId, 'user_id' => $user->id]);
            return $user;
        });

        // Creation/promotion ke baad khud verify: username se dhoondho, password match aur role confirm.
        $verify = $username !== ''
            ? User::whereRaw('LOWER(username) = ?', [mb_strtolower($username)])->first()
            : User::find($user->id);
        $hasRole = $verify && DB::table('role_user')->where('user_id', $verify->id)->where('role_id', $roleId)->exists();
        if (!$verify || $verify->id !== $user->id || !Hash::check($password, $verify->password) || !$hasRole || $verify->status !== 'active') {
            $this->error('ADMIN LOGIN VERIFY FAILED: account bana lekin login verify nahi hua. Dobara command chalao ya error screenshot bhejo.');
            return self::FAILURE;
        }
        $this->info(($existing ? 'Existing account ko Super Admin bana diya gaya' : 'Super admin created')
            . ($username !== '' ? " with username {$username}" : '')
            . '. Login with the username, email or mobile. No password is stored in logs or source code.');
        if (strlen($password) < 12) {
            $this->warn('Note: password 12 characters se chhota hai. Panel se baad mein lamba, mazboot password rakhna behtar hai.');
        }
        $this->info('ADMIN LOGIN READY: username ' . ($username !== '' ? $username : $email));
        return self::SUCCESS;
    }
}
