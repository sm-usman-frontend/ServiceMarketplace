<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class CreateSuperAdmin extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'service-marketplace:create-super-admin {--name=Super Admin} {--username=} {--email=} {--mobile=}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Create an initial local or production super administrator';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $name=(string)$this->option('name');
        $email=(string)$this->option('email');
        $mobile=(string)$this->option('mobile');
        $username=trim((string)$this->option('username'));
        if($username!=='' && !preg_match('/^[A-Za-z0-9_.-]{3,50}$/',$username)) {
            $this->error('Username must be 3-50 characters: letters, numbers, dot, dash or underscore.');
            return self::FAILURE;
        }
        if($email==='') $email=(string)$this->ask('Admin email');
        if($mobile==='') $mobile=(string)$this->ask('Verified admin mobile');
        $password=$this->secret('Admin password');
        $confirm=$this->secret('Confirm admin password');
        if($password===null || $password!==$confirm) {
            $this->error('Passwords do not match.');
            return self::FAILURE;
        }
        if(strlen($password)<8) {
            $this->error('Use at least 8 characters for the super-admin password. A longer, stronger password is recommended.');
            return self::FAILURE;
        }
        $roleId=DB::table('roles')->where('name','super_admin')->value('id');
        if(!$roleId) {
            $this->error('Run database seeders before creating the administrator.');
            return self::FAILURE;
        }
        if($username!=='') {
            $owner=User::whereRaw('LOWER(username) = ?',[mb_strtolower($username)])->first();
            if($owner && $owner->email!==$email) {
                $this->error('That username already belongs to another account.');
                return self::FAILURE;
            }
        }
        $user=User::updateOrCreate(
            ['email'=>$email],
            ['name'=>$name,'username'=>$username!==''?$username:null,'mobile'=>$mobile,'password'=>Hash::make($password),'preferred_locale'=>'en','status'=>'active','mobile_verified_at'=>now()]
        );
        DB::table('role_user')->updateOrInsert(['role_id'=>$roleId,'user_id'=>$user->id]);
        // Creation ke baad khud verify: username se dhoondho, password match aur role confirm.
        $verify = $username !== ''
            ? User::whereRaw('LOWER(username) = ?', [mb_strtolower($username)])->first()
            : User::find($user->id);
        $hasRole = $verify && DB::table('role_user')->where('user_id', $verify->id)->where('role_id', $roleId)->exists();
        if (!$verify || !Hash::check($password, $verify->password) || !$hasRole || $verify->status !== 'active') {
            $this->error('ADMIN LOGIN VERIFY FAILED: account bana lekin login verify nahi hua. Dobara command chalao ya error screenshot bhejo.');
            return self::FAILURE;
        }
        $this->info('Super admin created'.($username!==''?" with username {$username}":'').'. Login with the username, email or mobile. No password is stored in logs or source code.');
        if (strlen($password) < 12) {
            $this->warn('Note: password 12 characters se chhota hai. Panel se baad mein lamba, mazboot password rakhna behtar hai.');
        }
        $this->info('ADMIN LOGIN READY: username '.($username !== '' ? $username : $email));
        return self::SUCCESS;
    }
}
