<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class PlatformSettingSeeder extends Seeder
{
    public function run(): void
    {
        $settings=[
            'contact_unlock_fee'=>['0','decimal'],
            'lead_fee'=>['0','decimal'],
            'commission_percent'=>['0','decimal'],
            'subscription_enabled'=>['false','boolean'],
            'featured_listings_enabled'=>['false','boolean'],
            'premium_profiles_enabled'=>['false','boolean'],
            'contractor_project_fee'=>['0','decimal'],
            'manual_request_approval'=>['true','boolean'],
            'contact_unlock_manual_approval'=>['true','boolean'],
            'payment_mode'=>['free_manual','string'],
            'paid_gateway_enabled'=>['false','boolean'],
        ];
        foreach($settings as $key=>$setting){
            DB::table('platform_settings')->updateOrInsert(['key'=>$key],[
                'key'=>$key,'value'=>$setting[0],'type'=>$setting[1],'updated_at'=>now(),'created_at'=>now(),
            ]);
        }
    }
}
