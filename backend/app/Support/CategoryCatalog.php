<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Single source of truth for the trades/services catalog (Round 2).
 * Used by CategorySeeder and the round-2 migration so `git pull` +
 * `php artisan migrate` alone brings every Popular Services category
 * with English / Urdu / Roman Urdu names. Idempotent.
 */
class CategoryCatalog
{
    public static function all(): array
    {
        return [
        ['name' => "Plumber", 'ur' => "پلمبر", 'roman' => "Plumber"],
        ['name' => "Electrician", 'ur' => "الیکٹریشن", 'roman' => "Electrician"],
        ['name' => "Carpenter", 'ur' => "بڑھئی", 'roman' => "Carpenter"],
        ['name' => "Painter", 'ur' => "پینٹر", 'roman' => "Painter"],
        ['name' => "Mason", 'ur' => "مستری", 'roman' => "Mason / Mistri"],
        ['name' => "Construction Labour", 'ur' => "تعمیراتی مزدور", 'roman' => "Construction Labour"],
        ['name' => "Tile Fixer", 'ur' => "ٹائل فکسر", 'roman' => "Tile Fixer"],
        ['name' => "Marble Worker", 'ur' => "ماربل ورکر", 'roman' => "Marble Worker"],
        ['name' => "Steel Fabricator", 'ur' => "اسٹیل فیبریکیٹر", 'roman' => "Steel Fabricator"],
        ['name' => "Steel Fixer", 'ur' => "اسٹیل فکسر", 'roman' => "Steel Fixer"],
        ['name' => "Welder", 'ur' => "ویلڈر", 'roman' => "Welder"],
        ['name' => "Aluminium Worker", 'ur' => "ایلومینیم ورکر", 'roman' => "Aluminium Worker"],
        ['name' => "Glass Worker", 'ur' => "شیشہ ورکر", 'roman' => "Glass Worker"],
        ['name' => "Door/Window Repair", 'ur' => "دروازہ/کھڑکی مرمت", 'roman' => "Door/Window Repair"],
        ['name' => "AC Technician", 'ur' => "اے سی ٹیکنیشن", 'roman' => "AC Technician"],
        ['name' => "Refrigerator Repair", 'ur' => "فریج مرمت", 'roman' => "Fridge Repair"],
        ['name' => "Washing Machine Repair", 'ur' => "واشنگ مشین مرمت", 'roman' => "Washing Machine Repair"],
        ['name' => "Solar Installer", 'ur' => "سولر انسٹالر", 'roman' => "Solar Installer"],
        ['name' => "CCTV Installer", 'ur' => "سی سی ٹی وی انسٹالر", 'roman' => "CCTV Installer"],
        ['name' => "Internet/Networking Technician", 'ur' => "انٹرنیٹ/نیٹ ورکنگ ٹیکنیشن", 'roman' => "Internet Technician"],
        ['name' => "Generator Repair", 'ur' => "جنریٹر مرمت", 'roman' => "Generator Repair"],
        ['name' => "Water Pump Repair", 'ur' => "واٹر پمپ مرمت", 'roman' => "Water Pump Repair"],
        ['name' => "Water Tank Cleaning", 'ur' => "پانی کی ٹینکی صفائی", 'roman' => "Water Tank Cleaning"],
        ['name' => "House Cleaner", 'ur' => "گھر کی صفائی", 'roman' => "House Cleaner"],
        ['name' => "Deep Cleaner", 'ur' => "ڈیپ کلینر", 'roman' => "Deep Cleaner"],
        ['name' => "Pest Control", 'ur' => "کیڑے مار سروس", 'roman' => "Pest Control"],
        ['name' => "Gardener", 'ur' => "مالی", 'roman' => "Gardener / Mali"],
        ['name' => "Landscaper", 'ur' => "لینڈ اسکیپر", 'roman' => "Landscaper"],
        ['name' => "Furniture Repair", 'ur' => "فرنیچر مرمت", 'roman' => "Furniture Repair"],
        ['name' => "Appliance Repair", 'ur' => "گھریلو آلات مرمت", 'roman' => "Appliance Repair"],
        ['name' => "Home Renovation", 'ur' => "گھر کی تزئین و آرائش", 'roman' => "Home Renovation"],
        ['name' => "Roofer", 'ur' => "چھت ورکر", 'roman' => "Roofer"],
        ['name' => "Waterproofing", 'ur' => "واٹر پروفنگ", 'roman' => "Waterproofing"],
        ['name' => "Kitchen Installer", 'ur' => "کچن انسٹالر", 'roman' => "Kitchen Installer"],
        ['name' => "Bathroom Renovation", 'ur' => "باتھ روم تزئین", 'roman' => "Bathroom Renovation"],
        ['name' => "POP/Ceiling Worker", 'ur' => "پی او پی/سیلنگ ورکر", 'roman' => "POP/Ceiling Worker"],
        ['name' => "Labour/Helper", 'ur' => "مزدور/ہیلپر", 'roman' => "Labour/Helper"],
        ['name' => "Loading/Shifting", 'ur' => "لوڈنگ/شفٹنگ", 'roman' => "Loading/Shifting"],
        ['name' => "Packers and Movers", 'ur' => "پیکرز اینڈ موورز", 'roman' => "Packers and Movers"],
        ['name' => "General Home Maintenance", 'ur' => "عام گھریلو دیکھ بھال", 'roman' => "Home Maintenance"],
        ['name' => "Mechanic", 'ur' => "مکینک", 'roman' => "Mechanic"],
        ['name' => "Car Mechanic", 'ur' => "کار مکینک", 'roman' => "Car Mechanic"],
        ['name' => "Motorcycle Mechanic", 'ur' => "موٹر سائیکل مکینک", 'roman' => "Motorcycle Mechanic"],
        ['name' => "Driver", 'ur' => "ڈرائیور", 'roman' => "Driver"],
        ['name' => "Cook", 'ur' => "باورچی", 'roman' => "Cook / Bawarchi"],
        ['name' => "Home Chef", 'ur' => "گھریلو شیف", 'roman' => "Home Chef"],
        ['name' => "Tailor", 'ur' => "درزی", 'roman' => "Tailor / Darzi"],
        ['name' => "Barber", 'ur' => "حجام", 'roman' => "Barber / Hajjam"],
        ['name' => "Beautician", 'ur' => "بیوٹیشن", 'roman' => "Beautician"],
        ['name' => "Tutor", 'ur' => "استاد/ٹیوٹر", 'roman' => "Tutor"],
        ['name' => "Mobile Repair", 'ur' => "موبائل مرمت", 'roman' => "Mobile Repair"],
        ['name' => "Computer Repair", 'ur' => "کمپیوٹر مرمت", 'roman' => "Computer Repair"],
        ['name' => "IT Support", 'ur' => "آئی ٹی سپورٹ", 'roman' => "IT Support"],
        ['name' => "Event Decorator", 'ur' => "ایونٹ ڈیکوریٹر", 'roman' => "Event Decorator"],
        ['name' => "Caterer", 'ur' => "کیٹرر", 'roman' => "Caterer"],
        ['name' => "Photographer", 'ur' => "فوٹوگرافر", 'roman' => "Photographer"],
        ['name' => "Security Guard", 'ur' => "سیکیورٹی گارڈ", 'roman' => "Security Guard"],
        ['name' => "House Maid", 'ur' => "گھریلو ملازمہ", 'roman' => "House Maid"],
        ['name' => "Babysitter", 'ur' => "بچوں کی دیکھ بھال", 'roman' => "Babysitter"],
        ['name' => "Elder Care", 'ur' => "بزرگوں کی دیکھ بھال", 'roman' => "Elder Care"],
        ['name' => "Plaster Worker", 'ur' => "پلستر ورکر", 'roman' => "Plaster Worker"],
        ['name' => "Shuttering Carpenter", 'ur' => "شٹرنگ بڑھئی", 'roman' => "Shuttering Carpenter"],
        ['name' => "Scaffolding Worker", 'ur' => "سکیفولڈنگ ورکر", 'roman' => "Scaffolding Worker"],
        ['name' => "Crane Operator", 'ur' => "کرین آپریٹر", 'roman' => "Crane Operator"],
        ['name' => "Excavator Operator", 'ur' => "ایکسکیویٹر آپریٹر", 'roman' => "Excavator Operator"],
        ['name' => "Borewell Drilling", 'ur' => "بور ویل ڈرلنگ", 'roman' => "Borewell Drilling"],
        ['name' => "Gas Pipeline Technician", 'ur' => "گیس پائپ لائن ٹیکنیشن", 'roman' => "Gas Pipeline Technician"],
        ['name' => "Lift Technician", 'ur' => "لفٹ ٹیکنیشن", 'roman' => "Lift Technician"],
        ['name' => "Fire Safety Technician", 'ur' => "فائر سیفٹی ٹیکنیشن", 'roman' => "Fire Safety Technician"],
        ['name' => "Sign Board Maker", 'ur' => "سائن بورڈ میکر", 'roman' => "Sign Board Maker"],
        ['name' => "Printing Services", 'ur' => "پرنٹنگ سروسز", 'roman' => "Printing Services"],
        ['name' => "Laundry Services", 'ur' => "لانڈری سروسز", 'roman' => "Laundry Services"],
        ['name' => "Other Services", 'ur' => "دیگر خدمات", 'roman' => "Other Services"]
        ];
    }

    public static function sync(): void
    {
        foreach (self::all() as $index => $entry) {
            $slug = Str::slug($entry['name']);
            $existing = DB::table('categories')->where('slug', $slug)->first();
            $defaultImage = CategoryImage::defaultPath($slug);
            // Super Admin ki badli hui image kabhi overwrite na ho.
            $imagePath = ($existing && !empty($existing->image_path ?? null) && !CategoryImage::isDefault($existing->image_path, $slug))
                ? $existing->image_path : $defaultImage;
            $values = ['name' => $entry['name'], 'slug' => $slug, 'sort_order' => $index + 1,
                 'is_active' => true, 'deleted_at' => null, 'updated_at' => now(), 'created_at' => $existing->created_at ?? now()];
            if (\Illuminate\Support\Facades\Schema::hasColumn('categories', 'image_path')) $values['image_path'] = $imagePath;
            DB::table('categories')->updateOrInsert(['slug' => $slug], $values);
            $categoryId = DB::table('categories')->where('slug', $slug)->value('id');
            foreach (['en' => $entry['name'], 'ur' => $entry['ur'], 'roman' => $entry['roman']] as $locale => $name) {
                DB::table('category_translations')->updateOrInsert(
                    ['category_id' => $categoryId, 'locale' => $locale],
                    ['name' => $name]
                );
            }
        }
    }
}
