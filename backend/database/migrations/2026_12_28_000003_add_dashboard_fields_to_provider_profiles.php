<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::table('provider_profiles', function (Blueprint $table) {
            if (!Schema::hasColumn('provider_profiles','availability_status')) {
                $table->string('availability_status', 20)->default('available');
            }
            if (!Schema::hasColumn('provider_profiles','profile_photo_path')) {
                $table->string('profile_photo_path')->nullable();
            }
        });
    }
    public function down(): void {
        Schema::table('provider_profiles', function (Blueprint $table) {
            foreach (['availability_status','profile_photo_path'] as $column) {
                if (Schema::hasColumn('provider_profiles',$column)) $table->dropColumn($column);
            }
        });
    }
};
