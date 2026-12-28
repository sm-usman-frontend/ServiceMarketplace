<?php
use App\Support\CategoryCatalog;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
/** Round 11: har category ki related background image; admin-changed image overwrite nahi hoti. */
return new class extends Migration {
    public function up(): void {
        if (!Schema::hasColumn('categories', 'image_path')) {
            Schema::table('categories', fn (Blueprint $t) => $t->string('image_path')->nullable()->after('slug'));
        }
        CategoryCatalog::sync();
    }
    public function down(): void {
        if (Schema::hasColumn('categories', 'image_path')) Schema::table('categories', fn (Blueprint $t) => $t->dropColumn('image_path'));
    }
};
