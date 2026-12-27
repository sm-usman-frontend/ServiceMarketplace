<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach(['provider_profiles','customer_profiles'] as $tableName){
            if(Schema::hasTable($tableName) && !Schema::hasColumn($tableName,'province')){
                Schema::table($tableName,function(Blueprint $table){
                    $table->string('province',100)->nullable()->after('city');
                });
            }
        }
    }

    public function down(): void
    {
        foreach(['provider_profiles','customer_profiles'] as $tableName){
            if(Schema::hasTable($tableName) && Schema::hasColumn($tableName,'province')){
                Schema::table($tableName,function(Blueprint $table){
                    $table->dropColumn('province');
                });
            }
        }
    }
};
