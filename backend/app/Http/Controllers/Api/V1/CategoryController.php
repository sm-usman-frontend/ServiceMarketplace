<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use App\Support\CategoryImage;

class CategoryController extends Controller
{
    public function index(Request $request)
    {
        $locale = in_array($request->query('locale'), ['en','ur','roman']) ? $request->query('locale') : 'en';
        $categories = DB::table('categories')
            ->leftJoin('category_translations', function ($join) use ($locale) {
                $join->on('categories.id','=','category_translations.category_id')->where('category_translations.locale',$locale);
            })
            ->whereNull('categories.deleted_at')->where('categories.is_active', true)
            ->orderBy('categories.sort_order')
            ->get(array_filter(['categories.id','categories.slug','category_translations.name as translated_name','categories.name', Schema::hasColumn('categories','image_path') ? 'categories.image_path' : null]));
        return response()->json(['data' => $categories->map(fn ($c) => [
            'id' => $c->id, 'slug' => $c->slug, 'name' => $c->translated_name ?: $c->name, 'image_url' => CategoryImage::url($c->image_path ?? null, $c->slug),
        ])]);
    }
}
