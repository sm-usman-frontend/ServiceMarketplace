<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RoleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach ([
            ['name' => 'super_admin', 'display_name' => 'Super Admin'],
            ['name' => 'provider', 'display_name' => 'Service Provider'],
            ['name' => 'customer', 'display_name' => 'Customer'],
            ['name' => 'staff', 'display_name' => 'Staff'],
        ] as $role) {
            DB::table('roles')->updateOrInsert(['name' => $role['name']], $role);
        }
    }
}
