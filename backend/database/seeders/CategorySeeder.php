<?php

namespace Database\Seeders;

use App\Support\CategoryCatalog;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        CategoryCatalog::sync();
    }
}
