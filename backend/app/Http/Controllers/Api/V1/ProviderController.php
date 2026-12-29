<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\ProviderProfile;
use App\Support\AppNotification;
use App\Support\CategoryImage;
use Illuminate\Support\Facades\Storage;

class ProviderController extends Controller
{
    public function proposeCategory(Request $request)
    {
        $isProvider=DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->where('roles.name','provider')->exists();
        abort_unless($isProvider,403,'A provider account is required');
        $data=$request->validate([
            'name'=>['required','string','max:100','unique:categories,name'],
            'subcategory'=>['nullable','string','max:100'],
            'description'=>['nullable','string','max:2000'],
        ]);
        $proposal=DB::table('category_proposals')->insertGetId([
            'provider_id'=>$request->user()->id,'name'=>$data['name'],'subcategory'=>$data['subcategory']??null,
            'description'=>$data['description']??null,'status'=>'pending','created_at'=>now(),'updated_at'=>now(),
        ]);
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'category.proposed',
            'auditable_type'=>'category_proposal','auditable_id'=>$proposal,
            'new_values'=>json_encode($data),'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>['id'=>$proposal,'status'=>'pending']],201);
    }
    public function apply(Request $request)
    {
        $isProvider=DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->where('roles.name','provider')->exists();
        abort_unless($isProvider,403,'A provider account is required');
        $data = $request->validate([
            'category_id' => ['required','integer','exists:categories,id'],
            'business_name' => ['nullable','string','max:150'],
            'description' => ['required','string','max:3000'],
            'city' => ['required','string','max:100'],
            'province' => ['nullable','string','max:100'],
            'area' => ['nullable','string','max:100'],
            'service_radius_km' => ['nullable','integer','min:1','max:500'],
            'skills' => ['nullable'],
            'skills.*' => ['string','max:100'],
            'languages' => ['nullable','array','max:20'],
            'languages.*' => ['string','max:50'],
            'experience_years' => ['nullable','integer','min:0','max:70'],
            'indicative_rate' => ['nullable','numeric','min:0','max:10000000'],
            'latitude'=>['nullable','numeric','between:-90,90'],
            'longitude'=>['nullable','numeric','between:-180,180'],
        ]);
        $skills = AuthController::normalizeSkills($data['skills'] ?? []);
        $data['skills'] = $skills ? implode(', ', $skills) : null;
        $existing = ProviderProfile::withTrashed()->where('user_id', $request->user()->id)->first();
        if ($existing && $existing->trashed()) $existing->restore();
        $keepApproved = $existing && $existing->application_status === 'approved';
        $profile = ProviderProfile::updateOrCreate(
            ['user_id' => $request->user()->id],
            [...$data,
             'application_status' => $keepApproved ? 'approved' : 'pending_review',
             'is_active' => $keepApproved ? (bool) $existing->is_active : false]
        );
        DB::table('provider_skills')->where('provider_profile_id', $profile->id)->delete();
        foreach ($skills as $skill) {
            DB::table('provider_skills')->insert(['provider_profile_id' => $profile->id, 'name' => $skill, 'created_at' => now(), 'updated_at' => now()]);
        }
        AppNotification::providerApplicationSubmitted($request->user()->id);
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'provider.application.submitted',
            'auditable_type'=>ProviderProfile::class,'auditable_id'=>$profile->id,
            'new_values'=>json_encode($profile->only(array_keys($data))),'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>array_merge($profile->toArray(),['skills_list'=>$skills]),'popup'=>'provider_application_submitted'],201);
    }
    public function mine(Request $request)
    {
        $profile = ProviderProfile::where('user_id',$request->user()->id)->first();
        return $profile ? response()->json(['data'=>$profile]) : response()->json(['message'=>'Application not submitted'],404);
    }
    public function updateMine(Request $request)
    {
        $profile=ProviderProfile::where('user_id',$request->user()->id)->firstOrFail();
        $data=$request->validate([
            'category_id'=>['nullable','integer','exists:categories,id'],
            'availability_status'=>['nullable','in:available,busy,offline'],
            'business_name'=>['nullable','string','max:150'],
            'description'=>['nullable','string','max:3000'],
            'city'=>['required','string','max:100'],
            'province'=>['nullable','string','max:100'],
            'area'=>['nullable','string','max:100'],
            'service_radius_km'=>['nullable','integer','min:1','max:500'],
            'skills'=>['nullable'],
            'skills.*'=>['string','max:100'],
            'languages'=>['nullable','array','max:20'],
            'languages.*'=>['string','max:50'],
            'experience_years'=>['nullable','integer','min:0','max:70'],
            'indicative_rate'=>['nullable','numeric','min:0'],
            'latitude'=>['nullable','numeric','between:-90,90'],
            'longitude'=>['nullable','numeric','between:-180,180'],
        ]);
        if (array_key_exists('description', $data) && $data['description'] === null) $data['description'] = '';
        $skills = array_key_exists('skills', $data) ? AuthController::normalizeSkills($data['skills']) : null;
        if ($skills !== null) $data['skills'] = $skills ? implode(', ', $skills) : null;
        $profile->update($data);
        if ($skills !== null) {
            DB::table('provider_skills')->where('provider_profile_id', $profile->id)->delete();
            foreach ($skills as $skill) {
                DB::table('provider_skills')->insert(['provider_profile_id' => $profile->id, 'name' => $skill, 'created_at' => now(), 'updated_at' => now()]);
            }
        }
        return response()->json(['data'=>array_merge($profile->fresh()->toArray(),['skills_list'=>$skills ?? []])]);
    }
    public function domain(Request $request)
    {
        $profile=ProviderProfile::where('user_id',$request->user()->id)->firstOrFail();
        return response()->json([
            'data'=>[
                'skills'=>DB::table('provider_skills')->where('provider_profile_id',$profile->id)->get(),
                'areas'=>DB::table('provider_service_areas')->where('provider_profile_id',$profile->id)->get(),
                'availability'=>DB::table('provider_availability')->where('provider_profile_id',$profile->id)->get(),
                'documents'=>DB::table('provider_documents')->where('provider_profile_id',$profile->id)->get(['id','title','mime_type','status','created_at']),
            ],
        ]);
    }
    public function updateDomain(Request $request)
    {
        $profile=ProviderProfile::where('user_id',$request->user()->id)->firstOrFail();
        $data=$request->validate([
            'skills'=>['nullable','array','max:50'],
            'skills.*'=>['string','max:100'],
            'areas'=>['nullable','array','max:50'],
            'areas.*.city'=>['required_with:areas','string','max:100'],
            'areas.*.area'=>['nullable','string','max:100'],
            'areas.*.radius_km'=>['nullable','integer','min:1','max:500'],
            'availability'=>['nullable','array','max:7'],
            'availability.*.day_of_week'=>['required_with:availability','integer','min:0','max:6'],
            'availability.*.starts_at'=>['nullable','date_format:H:i'],
            'availability.*.ends_at'=>['nullable','date_format:H:i'],
            'availability.*.is_available'=>['boolean'],
        ]);
        DB::transaction(function() use ($profile,$data){
            if(array_key_exists('skills',$data)){
                DB::table('provider_skills')->where('provider_profile_id',$profile->id)->delete();
                foreach(array_unique($data['skills'] ?? []) as $skill){
                    DB::table('provider_skills')->insert(['provider_profile_id'=>$profile->id,'name'=>$skill,'created_at'=>now(),'updated_at'=>now()]);
                }
            }
            if(array_key_exists('areas',$data)){
                DB::table('provider_service_areas')->where('provider_profile_id',$profile->id)->delete();
                foreach($data['areas'] ?? [] as $area){
                    DB::table('provider_service_areas')->insert(['provider_profile_id'=>$profile->id,'city'=>$area['city'],'area'=>$area['area']??null,'radius_km'=>$area['radius_km']??10,'created_at'=>now(),'updated_at'=>now()]);
                }
            }
            if(array_key_exists('availability',$data)){
                foreach($data['availability'] ?? [] as $availability){
                    DB::table('provider_availability')->updateOrInsert(
                        ['provider_profile_id'=>$profile->id,'day_of_week'=>$availability['day_of_week']],
                        ['starts_at'=>$availability['starts_at']??null,'ends_at'=>$availability['ends_at']??null,'is_available'=>$availability['is_available']??true,'updated_at'=>now(),'created_at'=>now()]
                    );
                }
            }
        });
        return $this->domain(request());
    }
    /** Roman Urdu / Urdu / English service aliases -> category slug. */
    private function serviceAliases(): array
    {
        return [
            'plumber' => 'plumber', 'nal' => 'plumber', 'nalkay' => 'plumber', 'pipe' => 'plumber',
            'پلمبر' => 'plumber', 'نل' => 'plumber', 'پائپ' => 'plumber',
            'electrician' => 'electrician', 'bijli' => 'electrician', 'bijli wala' => 'electrician',
            'electrical' => 'electrician', 'بجلی' => 'electrician', 'الیکٹریشن' => 'electrician',
            'ac' => 'ac-technician', 'a/c' => 'ac-technician', 'air conditioner' => 'ac-technician',
            'ac technician' => 'ac-technician', 'cooling' => 'ac-technician',
            'ای سی' => 'ac-technician', 'اے سی' => 'ac-technician',
            'carpenter' => 'carpenter', 'lakri' => 'carpenter', 'بڑھئی' => 'carpenter', 'لکڑی' => 'carpenter',
            'painter' => 'painter', 'rang' => 'painter', 'rang wala' => 'painter',
            'پینٹر' => 'painter', 'رنگ' => 'painter',
            'mason' => 'mason', 'raj mistri' => 'mason', 'مستری' => 'mason',
            'cleaner' => 'house-cleaner', 'cleaning' => 'house-cleaner', 'safai' => 'house-cleaner',
            'house cleaner' => 'house-cleaner', 'صفائی' => 'house-cleaner',
            'solar' => 'solar-installer', 'solar installer' => 'solar-installer', 'سولر' => 'solar-installer',
            'cctv' => 'cctv-installer', 'camera' => 'cctv-installer', 'کیمرہ' => 'cctv-installer',
            'welder' => 'welder', 'welding' => 'welder', 'ویلڈر' => 'welder',
            'tile' => 'tile-fixer', 'tiles' => 'tile-fixer', 'ٹائل' => 'tile-fixer',
            'fridge' => 'refrigerator-repair', 'refrigerator' => 'refrigerator-repair', 'فریج' => 'refrigerator-repair',
            'washing machine' => 'washing-machine-repair', 'کپڑے دھونے کی مشین' => 'washing-machine-repair',
            'generator' => 'generator-repair', 'جنریٹر' => 'generator-repair',
            'pump' => 'water-pump-repair', 'motor pump' => 'water-pump-repair', 'پمپ' => 'water-pump-repair',
            'gardener' => 'gardener', 'mali' => 'gardener', 'مالی' => 'gardener',
            'labour' => 'labourhelper', 'labor' => 'labourhelper', 'mazdoor' => 'labourhelper', 'مزدور' => 'labourhelper',
            'pest control' => 'pest-control', 'spray' => 'pest-control',
            'mechanic' => 'mechanic', 'mistri mechanic' => 'mechanic', 'مکینک' => 'mechanic',
            'car mechanic' => 'car-mechanic', 'gari wala' => 'car-mechanic', 'گاڑی والا' => 'car-mechanic',
            'motorcycle mechanic' => 'motorcycle-mechanic', 'bike mechanic' => 'motorcycle-mechanic', 'موٹر سائیکل مکینک' => 'motorcycle-mechanic',
            'driver' => 'driver', 'ڈرائیور' => 'driver',
            'cook' => 'cook', 'bawarchi' => 'cook', 'khana pakana' => 'cook', 'باورچی' => 'cook',
            'tailor' => 'tailor', 'darzi' => 'tailor', 'درزی' => 'tailor',
            'barber' => 'barber', 'hajjam' => 'barber', 'nai' => 'barber', 'حجام' => 'barber', 'نائی' => 'barber',
            'beautician' => 'beautician', 'parlour' => 'beautician', 'بیوٹیشن' => 'beautician',
            'tutor' => 'tutor', 'teacher' => 'tutor', 'ustad' => 'tutor', 'استاد' => 'tutor',
            'mobile repair' => 'mobile-repair', 'mobile wala' => 'mobile-repair', 'موبائل مرمت' => 'mobile-repair',
            'computer repair' => 'computer-repair', 'computer wala' => 'computer-repair', 'کمپیوٹر مرمت' => 'computer-repair',
            'packers' => 'packers-and-movers', 'movers' => 'packers-and-movers', 'shifting' => 'packers-and-movers',
            'decorator' => 'event-decorator', 'decoration' => 'event-decorator', 'ڈیکوریٹر' => 'event-decorator',
            'steel fixer' => 'steel-fixer', 'sariya' => 'steel-fixer', 'سریا' => 'steel-fixer',
            'maid' => 'house-maid', 'kaam wali' => 'house-maid', 'ملازمہ' => 'house-maid',
            'guard' => 'security-guard', 'chowkidar' => 'security-guard', 'چوکیدار' => 'security-guard',
        ];
    }

    private function normalizeSearch(string $text): string
    {
        $text = mb_strtolower(trim($text));
        $text = preg_replace('/[^\p{L}\p{N}\/\s]+/u', ' ', $text) ?? $text;
        return trim(preg_replace('/\s+/u', ' ', $text) ?? $text);
    }

    /** Guest browse: approved + active providers only, no private contact/coords. */
    public function index(Request $request)
    {
        $request->validate([
            'province'=>['nullable','string','max:100'],'city'=>['nullable','string','max:100'],'area'=>['nullable','string','max:100'],
            'category'=>['nullable','string','max:100'],'service'=>['nullable','string','max:100'],
            'search'=>['nullable','string','max:200'],'q'=>['nullable','string','max:200'],
            'sort'=>['nullable','in:nearest,rating,experience,available'],
            'available'=>['nullable','boolean'],
            'lat' => ['nullable', 'numeric', 'between:-90,90'],
            'lng' => ['nullable', 'numeric', 'between:-180,180'],
            'radius' => ['nullable', 'numeric', 'min:0', 'max:500'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);
        $aliases = $this->serviceAliases();
        $query = DB::table('provider_profiles')
            ->join('users', 'users.id', '=', 'provider_profiles.user_id')
            ->join('categories', 'categories.id', '=', 'provider_profiles.category_id')
            ->where('provider_profiles.application_status', 'approved')
            ->where('provider_profiles.is_active', true)
            ->where('categories.is_active', true)
            ->where('users.status', 'active')
            ->whereNull('provider_profiles.deleted_at')
            ->whereNull('categories.deleted_at')
            ->whereNull('users.deleted_at');

        if ($request->filled('province')) $query->where('provider_profiles.province', 'like', '%'.addcslashes((string)$request->query('province'), '%_\\').'%');
        if ($request->filled('city')) $query->where('provider_profiles.city', 'like', '%'.addcslashes((string)$request->query('city'), '%_\\').'%');
        if ($request->filled('area')) $query->where('provider_profiles.area', 'like', '%'.addcslashes((string)$request->query('area'), '%_\\').'%');

        // Explicit service/category filter (dropdown value or typed text).
        $service = $this->normalizeSearch((string) ($request->query('category') ?? $request->query('service') ?? ''));
        if ($service !== '' && !in_array($service, ['all', 'all services', 'all users'], true)) {
            $slug = $aliases[$service] ?? str_replace(' ', '-', $service);
            $query->where(function ($where) use ($slug, $service) {
                $where->where('categories.slug', $slug)
                    ->orWhere('categories.name', 'like', '%'.$service.'%')
                    ->orWhere('provider_profiles.skills', 'like', '%'.$service.'%')
                    ->orWhereExists(function ($exists) use ($service) {
                        $exists->select(DB::raw(1))->from('provider_skills')
                            ->whereColumn('provider_skills.provider_profile_id', 'provider_profiles.id')
                            ->where('provider_skills.name', 'like', '%'.$service.'%');
                    });
            });
        }

        // Free-text / voice search: detect a service alias inside messy speech,
        // drop stop-words, then rank remaining tokens (city/area/skill...) by matches.
        $search = $this->normalizeSearch((string) ($request->query('search') ?? $request->query('q') ?? ''));
        $tokens = [];
        if ($search !== '') {
            $remaining = ' '.$search.' ';
            foreach ($aliases as $alias => $slug) {
                if (str_contains($remaining, ' '.$alias.' ')) {
                    if ($service === '') {
                        $query->where(function ($where) use ($slug, $alias) {
                            $where->where('categories.slug', $slug)
                                ->orWhere('provider_profiles.skills', 'like', '%'.$alias.'%')
                                ->orWhereExists(function ($exists) use ($alias) {
                                    $exists->select(DB::raw(1))->from('provider_skills')
                                        ->whereColumn('provider_skills.provider_profile_id', 'provider_profiles.id')
                                        ->where('provider_skills.name', 'like', '%'.$alias.'%');
                                });
                        });
                    }
                    $remaining = str_replace(' '.$alias.' ', ' ', $remaining);
                    break;
                }
            }
            $stopWords = ['mujhe','chahiye','chaiye','hai','hoon','mein','me','ka','ki','ke','wala','wali','please','i','need','want','a','an','the','in','near','nearby','mere','qareeb','nazdeek','koi','acha','مجھے','چاہیے','ہے','میں','کا','کی','والا','قریب'];
            $tokens = array_slice(array_values(array_filter(
                preg_split('/\s+/u', trim($remaining)) ?: [],
                fn ($token) => $token !== '' && !in_array($token, $stopWords, true)
            )), 0, 8);
        }

        if ($request->boolean('available')) $query->where('provider_profiles.availability_status', 'available');
        $fields = ['categories.name','provider_profiles.business_name','provider_profiles.description',
            'provider_profiles.skills','provider_profiles.province','provider_profiles.city','provider_profiles.area'];
        if ($tokens) {
            $query->where(function ($where) use ($tokens, $fields) {
                foreach ($tokens as $token) {
                    foreach ($fields as $field) {
                        $where->orWhere($field, 'like', '%'.$token.'%');
                    }
                }
            });
            // More matched tokens first (e.g. city + area beats city alone).
            $scoreParts = [];
            $bindings = [];
            foreach ($tokens as $token) {
                $cases = [];
                foreach ($fields as $field) {
                    $cases[] = "$field LIKE ?";
                    $bindings[] = '%'.$token.'%';
                }
                $scoreParts[] = '(CASE WHEN '.implode(' OR ', $cases).' THEN 1 ELSE 0 END)';
            }
            $query->orderByRaw('('.implode(' + ', $scoreParts).') DESC', $bindings);
        }

        $select = [
            'provider_profiles.id', 'users.name', 'users.id as user_id',
            'categories.name as category', 'categories.slug as category_slug', 'categories.image_path as category_image_path', 'provider_profiles.profile_photo_path',
            'provider_profiles.business_name', 'provider_profiles.description',
            'provider_profiles.province', 'provider_profiles.city', 'provider_profiles.area',
            'provider_profiles.service_radius_km', 'provider_profiles.experience_years',
            'provider_profiles.indicative_rate', 'provider_profiles.languages', 'provider_profiles.skills', 'provider_profiles.availability_status',
            DB::raw(DB::connection()->getDriverName() === 'mysql'
                ? "(SELECT GROUP_CONCAT(name SEPARATOR ', ') FROM provider_skills WHERE provider_skills.provider_profile_id = provider_profiles.id) as skills_list"
                : "(SELECT GROUP_CONCAT(name, ', ') FROM provider_skills WHERE provider_skills.provider_profile_id = provider_profiles.id) as skills_list"),
        ];
        $ratingSelect = [
            DB::raw("(SELECT ROUND(AVG(rating),1) FROM reviews WHERE reviews.provider_id = users.id AND reviews.moderation_status = 'approved' AND reviews.deleted_at IS NULL) as rating_average"),
            DB::raw("(SELECT COUNT(*) FROM reviews WHERE reviews.provider_id = users.id AND reviews.moderation_status = 'approved' AND reviews.deleted_at IS NULL) as reviews_count"),
        ];

        $sort = $request->query('sort');
        if ($sort === 'rating') {
            $query->orderByRaw("(SELECT COALESCE(AVG(rating),0) FROM reviews WHERE reviews.provider_id = users.id AND reviews.moderation_status = 'approved' AND reviews.deleted_at IS NULL) DESC");
        } elseif ($sort === 'experience') {
            $query->orderByDesc('provider_profiles.experience_years');
        } elseif ($sort === 'available') {
            $query->orderByRaw("CASE WHEN provider_profiles.availability_status = 'available' THEN 0 WHEN provider_profiles.availability_status = 'busy' THEN 1 ELSE 2 END");
        }
        if ($request->boolean('verified')) {
            $query->orderByRaw("(SELECT COUNT(*) FROM reviews WHERE reviews.provider_id = users.id AND reviews.moderation_status = 'approved' AND reviews.deleted_at IS NULL) DESC")
                ->orderByRaw("(SELECT COALESCE(AVG(rating),0) FROM reviews WHERE reviews.provider_id = users.id AND reviews.moderation_status = 'approved' AND reviews.deleted_at IS NULL) DESC")
                ->orderByDesc('provider_profiles.approved_at')
                ->orderByDesc('provider_profiles.created_at');
        }

        $lat = $request->filled('lat') ? (float) $request->query('lat') : null;
        $lng = $request->filled('lng') ? (float) $request->query('lng') : null;
        $radius = $request->filled('radius') ? (float) $request->query('radius') : null;
        $perPage = (int) $request->query('per_page', 12);

        if ($lat !== null && $lng !== null) {
            // Coordinates are used server-side for distance only, never returned.
            $providers = $query->select([...$select, ...$ratingSelect, 'provider_profiles.latitude', 'provider_profiles.longitude'])
                ->get()->map(function ($provider) use ($lat, $lng) {
                    $distance = null;
                    if ($provider->latitude !== null && $provider->longitude !== null) {
                        $latDelta = deg2rad((float) $provider->latitude - $lat);
                        $lngDelta = deg2rad((float) $provider->longitude - $lng);
                        $a = sin($latDelta / 2) ** 2
                            + cos(deg2rad($lat)) * cos(deg2rad((float) $provider->latitude)) * sin($lngDelta / 2) ** 2;
                        $distance = 6371 * 2 * atan2(sqrt($a), sqrt(1 - $a));
                    }
                    $provider->distance_km = $distance === null ? null : round($distance, 1);
                    unset($provider->latitude, $provider->longitude);
                    $provider->is_verified = true; // sirf approved + active provider hi public list mein aata hai
                    $provider->category_image_url = CategoryImage::url($provider->category_image_path ?? null, $provider->category_slug ?? null);
                    $provider->profile_photo_url = !empty($provider->profile_photo_path) ? '/storage/'.ltrim($provider->profile_photo_path,'/') : null;
                    return $provider;
                })->filter(fn ($provider) => $radius === null
                    || ($provider->distance_km !== null && $provider->distance_km <= $radius))
                ->sortBy(fn ($provider) => $provider->distance_km === null ? PHP_FLOAT_MAX : $provider->distance_km)
                ->values();
            $page = max(1, (int) $request->query('page', 1));
            return response()->json([
                'data' => $providers->slice(($page - 1) * $perPage, $perPage)->values(),
                'current_page' => $page, 'per_page' => $perPage,
                'total' => $providers->count(),
                'last_page' => max(1, (int) ceil($providers->count() / $perPage)),
            ]);
        }

        $page = $query->select([...$select, ...$ratingSelect])->paginate($perPage);
        $page->getCollection()->transform(function ($provider) {
            $provider->is_verified = true;
            $provider->category_image_url = CategoryImage::url($provider->category_image_path ?? null, $provider->category_slug ?? null);
            $provider->profile_photo_url = !empty($provider->profile_photo_path) ? '/storage/'.ltrim($provider->profile_photo_path, '/') : null;
            return $provider;
        });
        return response()->json($page);
    }

    /** Guest location filter values (province -> city -> area) from live listings. */
    public function locations()
    {
        $base = DB::table('provider_profiles')
            ->where('application_status', 'approved')->where('is_active', true)->whereNull('deleted_at');
        $distinct = fn (string $column) => (clone $base)->whereNotNull($column)->where($column, '!=', '')
            ->distinct()->orderBy($column)->pluck($column)->values();
        return response()->json(['data' => [
            'provinces' => $distinct('province'),
            'cities' => $distinct('city'),
            'areas' => $distinct('area'),
        ]]);
    }

    public function show(int $provider)
    {
        $profile = DB::table('provider_profiles')
            ->join('users', 'users.id', '=', 'provider_profiles.user_id')
            ->join('categories', 'categories.id', '=', 'provider_profiles.category_id')
            ->where('provider_profiles.id', $provider)
            ->where('provider_profiles.application_status', 'approved')
            ->where('provider_profiles.is_active', true)
            ->where('categories.is_active', true)
            ->where('users.status', 'active')
            ->whereNull('provider_profiles.deleted_at')
            ->whereNull('categories.deleted_at')
            ->whereNull('users.deleted_at')
            ->first(['provider_profiles.id','users.id as user_id','users.name','categories.name as category','categories.slug as category_slug','categories.image_path as category_image_path','provider_profiles.profile_photo_path','provider_profiles.business_name','provider_profiles.description','provider_profiles.province','provider_profiles.city','provider_profiles.area','provider_profiles.service_radius_km','provider_profiles.experience_years','provider_profiles.indicative_rate','provider_profiles.languages','provider_profiles.skills',DB::raw(DB::connection()->getDriverName() === 'mysql'
                ? "(SELECT GROUP_CONCAT(name SEPARATOR ', ') FROM provider_skills WHERE provider_skills.provider_profile_id = provider_profiles.id) as skills_list"
                : "(SELECT GROUP_CONCAT(name, ', ') FROM provider_skills WHERE provider_skills.provider_profile_id = provider_profiles.id) as skills_list")]);
        if ($profile) {
            $profile->is_verified = true;
            $profile->rating_average = DB::table('reviews')->where('provider_id', $profile->user_id)->where('moderation_status','approved')->whereNull('deleted_at')->avg('rating');
            $profile->rating_average = $profile->rating_average === null ? null : round((float) $profile->rating_average, 1);
            $profile->reviews_count = DB::table('reviews')->where('provider_id', $profile->user_id)->where('moderation_status','approved')->whereNull('deleted_at')->count();
            $profile->category_image_url = CategoryImage::url($profile->category_image_path ?? null, $profile->category_slug ?? null);
            $profile->profile_photo_url = !empty($profile->profile_photo_path) ? '/storage/'.ltrim($profile->profile_photo_path, '/') : null;
        }
        return $profile ? response()->json(['data' => $profile]) : response()->json(['message' => 'Provider not found'], 404);
    }
}
