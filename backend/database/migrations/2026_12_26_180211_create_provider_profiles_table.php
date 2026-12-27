<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('provider_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->constrained();
            $table->string('business_name')->nullable();
            $table->text('description');
            $table->string('city');
            $table->string('area')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->unsignedInteger('service_radius_km')->nullable();
            $table->text('skills')->nullable();
            $table->unsignedInteger('experience_years')->nullable();
            $table->decimal('indicative_rate', 12, 2)->nullable();
            $table->enum('application_status', ['pending_review', 'approved', 'rejected', 'changes_requested'])->default('pending_review');
            $table->text('admin_reason')->nullable();
            $table->boolean('is_active')->default(false);
            $table->timestamp('approved_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['application_status', 'is_active']);
            $table->index(['city', 'area']);
        });
        Schema::create('provider_portfolios', function (Blueprint $table) {
            $table->id();
            $table->foreignId('provider_profile_id')->constrained()->cascadeOnDelete();
            $table->string('path');
            $table->string('title')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('provider_portfolios');
        Schema::dropIfExists('provider_profiles');
    }
};
