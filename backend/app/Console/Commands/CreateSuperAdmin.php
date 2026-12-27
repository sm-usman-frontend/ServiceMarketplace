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
    protected $signature = 'service-marketplace:create-super-admin {--name=Super Admin} {--email=} {--mobile=}';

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
        if($email==='') $email=(string)$this->ask('Admin email');
        if($mobile==='') $mobile=(string)$this->ask('Verified admin mobile');
        $password=$this->secret('Admin password');
        $confirm=$this->secret('Confirm admin password');
        if($password===null || $password!==$confirm) {
            $this->error('Passwords do not match.');
            return self::FAILURE;
        }
        if(strlen($password)<12) {
            $this->error('Use at least 12 characters for the super-admin password.');
            return self::FAILURE;
        }
        $roleId=DB::table('roles')->where('name','super_admin')->value('id');
        if(!$roleId) {
            $this->error('Run database seeders before creating the administrator.');
            return self::FAILURE;
        }
        $user=User::updateOrCreate(
            ['email'=>$email],
            ['name'=>$name,'mobile'=>$mobile,'password'=>Hash::make($password),'preferred_locale'=>'en','status'=>'active','mobile_verified_at'=>now()]
        );
        DB::table('role_user')->updateOrInsert(['role_id'=>$roleId,'user_id'=>$user->id]);
        $this->info('Super admin created. No password is stored in logs or source code.');
        return self::SUCCESS;
    }
}
