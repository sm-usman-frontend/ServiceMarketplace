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
        Schema::create('category_proposals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('provider_id')->constrained('users')->cascadeOnDelete();
            $table->string('name');
            $table->string('subcategory')->nullable();
            $table->text('description')->nullable();
            $table->enum('status',['pending','approved','rejected'])->default('pending');
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->text('admin_reason')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('category_proposals');
    }
};
