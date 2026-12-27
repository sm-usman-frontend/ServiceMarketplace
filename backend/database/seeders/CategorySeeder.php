<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $names = [
            'Plumber','Electrician','Carpenter','Painter','Mason','Construction Labour','Tile Fixer','Marble Worker',
            'Steel Fabricator','Welder','Aluminium Worker','Glass Worker','Door/Window Repair','AC Technician',
            'Refrigerator Repair','Washing Machine Repair','Solar Installer','CCTV Installer','Internet/Networking Technician',
            'Generator Repair','Water Pump Repair','Water Tank Cleaning','House Cleaner','Deep Cleaner','Pest Control',
            'Gardener','Landscaper','Furniture Repair','Appliance Repair','Home Renovation','Roofer','Waterproofing',
            'Kitchen Installer','Bathroom Renovation','POP/Ceiling Worker','Labour/Helper','Loading/Shifting',
            'General Home Maintenance','Other Services'
        ];
        foreach ($names as $index => $name) {
            $slug = str($name)->slug()->toString();
            DB::table('categories')->updateOrInsert(
                ['slug' => $slug],
                ['name' => $name, 'slug' => $slug, 'sort_order' => $index + 1, 'is_active' => true]
            );
        }
    }
}
