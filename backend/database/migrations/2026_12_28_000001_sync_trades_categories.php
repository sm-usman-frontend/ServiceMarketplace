<?php

use App\Support\CategoryCatalog;
use Illuminate\Database\Migrations\Migration;

/**
 * Round 2: bring every trades/mazdoori category (with Urdu/Roman names)
 * into Popular Services on `php artisan migrate` alone. Idempotent;
 * existing provider profiles keep pointing at the same category rows.
 */
return new class extends Migration
{
    public function up(): void
    {
        CategoryCatalog::sync();
    }

    public function down(): void
    {
        // Categories may already have providers attached; never delete here.
    }
};
