<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\ProviderProfile;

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
            'skills' => ['nullable','string','max:1000'],
            'languages' => ['nullable','array','max:20'],
            'languages.*' => ['string','max:50'],
            'experience_years' => ['nullable','integer','min:0','max:70'],
            'indicative_rate' => ['nullable','numeric','min:0'],
            'latitude'=>['nullable','numeric','between:-90,90'],
            'longitude'=>['nullable','numeric','between:-180,180'],
        ]);
        $profile = ProviderProfile::updateOrCreate(
            ['user_id' => $request->user()->id],
            [...$data, 'application_status' => 'pending_review', 'is_active' => false]
        );
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'provider.application.submitted',
            'auditable_type'=>ProviderProfile::class,'auditable_id'=>$profile->id,
            'new_values'=>json_encode($profile->only(array_keys($data))),'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>$profile],201);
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
            'business_name'=>['nullable','string','max:150'],
            'description'=>['required','string','max:3000'],
            'city'=>['required','string','max:100'],
            'province'=>['nullable','string','max:100'],
            'area'=>['nullable','string','max:100'],
            'service_radius_km'=>['nullable','integer','min:1','max:500'],
            'skills'=>['nullable','string','max:1000'],
            'languages'=>['nullable','array','max:20'],
            'languages.*'=>['string','max:50'],
            'experience_years'=>['nullable','integer','min:0','max:70'],
            'indicative_rate'=>['nullable','numeric','min:0'],
            'latitude'=>['nullable','numeric','between:-90,90'],
            'longitude'=>['nullable','numeric','between:-180,180'],
        ]);
        $profile->update($data);
        return response()->json(['data'=>$profile]);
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
                foreach(array_unique($data['skills']) as $skill){
                    DB::table('provider_skills')->insert(['provider_profile_id'=>$profile->id,'name'=>$skill,'created_at'=>now(),'updated_at'=>now()]);
                }
            }
            if(array_key_exists('areas',$data)){
                DB::table('provider_service_areas')->where('provider_profile_id',$profile->id)->delete();
                foreach($data['areas'] as $area){
                    DB::table('provider_service_areas')->insert(['provider_profile_id'=>$profile->id,'city'=>$area['city'],'area'=>$area['area']??null,'radius_km'=>$area['radius_km']??10,'created_at'=>now(),'updated_at'=>now()]);
                }
            }
            if(array_key_exists('availability',$data)){
                foreach($data['availability'] as $availability){
                    DB::table('provider_availability')->updateOrInsert(
                        ['provider_profile_id'=>$profile->id,'day_of_week'=>$availability['day_of_week']],
                        ['starts_at'=>$availability['starts_at']??null,'ends_at'=>$availability['ends_at']??null,'is_available'=>$availability['is_available']??true,'updated_at'=>now(),'created_at'=>now()]
                    );
                }
            }
        });
        return $this->domain(request());
    }
    public function index(Request $request)
    {
        $aliasMap=[
            'plumber'=>'plumber','nal'=>'plumber','پلمبر'=>'plumber','نل'=>'plumber',
            'electrician'=>'electrician','bijli'=>'electrician','میکانیک'=>'electrician','بجلی'=>'electrician','electrical'=>'electrician',
            'ac'=>'ac-technician','a c'=>'ac-technician','air conditioner'=>'ac-technician','ac technician'=>'ac-technician','ای سی'=>'ac-technician',
            'carpenter'=>'carpenter','lakri'=>'carpenter','بھڑئی'=>'carpenter',
            'cleaner'=>'house-cleaner','cleaning'=>'house-cleaner','saaf'=>'house-cleaner',
        ];
        $categoryQuery=trim(strtolower((string)$request->query('category','')));
        if ($categoryQuery !== '') {
            $categoryQuery=$aliasMap[$categoryQuery] ?? $categoryQuery;
        }
        $query = DB::table('provider_profiles')
            ->join('users','users.id','=','provider_profiles.user_id')
            ->join('categories','categories.id','=','provider_profiles.category_id')
            ->where('provider_profiles.application_status','approved')
            ->where('provider_profiles.is_active',true)
            ->whereNull('provider_profiles.deleted_at');
        if ($request->filled('city')) $query->where('provider_profiles.city','like','%'.$request->string('city').'%');
        if ($request->filled('province')) $query->where('provider_profiles.province','like','%'.$request->string('province').'%');
        if ($request->filled('area')) $query->where('provider_profiles.area','like','%'.$request->string('area').'%');
        if ($categoryQuery !== '') $query->where('categories.slug',$categoryQuery);
        if ($request->filled('search')) {
            $tokens=preg_split('/\s+/u',trim((string)$request->query('search'))) ?: [];
            $query->where(function($where) use($tokens){
                foreach(array_filter($tokens) as $token){
                    $search='%'.$token.'%';
                    $where->orWhere('categories.name','like',$search)
                        ->orWhere('provider_profiles.business_name','like',$search)
                        ->orWhere('provider_profiles.description','like',$search)
                        ->orWhere('provider_profiles.skills','like',$search)
                        ->orWhere('provider_profiles.city','like',$search)
                        ->orWhere('provider_profiles.province','like',$search)
                        ->orWhere('provider_profiles.area','like',$search);
                }
            });
        }
        $select=[
            'provider_profiles.id','users.name','categories.name as category','provider_profiles.business_name',
            'provider_profiles.description','provider_profiles.province','provider_profiles.city','provider_profiles.area',
            'provider_profiles.service_radius_km','provider_profiles.experience_years','provider_profiles.indicative_rate',
            'provider_profiles.latitude','provider_profiles.longitude','users.id as user_id',
        ];
        $lat=$request->filled('lat')? (float)$request->query('lat'):null;
        $lng=$request->filled('lng')? (float)$request->query('lng'):null;
        $radius=$request->filled('radius')? (float)$request->query('radius'):null;
        if($lat!==null && $lng!==null){
            $providers=$query->select($select)->get()->map(function($provider) use($lat,$lng){
                $distance=null;
                if($provider->latitude!==null && $provider->longitude!==null){
                    $earthRadius=6371;
                    $latFrom=deg2rad($lat);
                    $latTo=deg2rad((float)$provider->latitude);
                    $latDelta=deg2rad((float)$provider->latitude-$lat);
                    $lngDelta=deg2rad((float)$provider->longitude-$lng);
                    $a=sin($latDelta/2)*sin($latDelta/2)+cos($latFrom)*cos($latTo)*sin($lngDelta/2)*sin($lngDelta/2);
                    $distance=$earthRadius*2*atan2(sqrt($a),sqrt(1-$a));
                }
                $provider->distance_km=$distance===null?null:round($distance,1);
                unset($provider->latitude,$provider->longitude);
                return $provider;
            })->filter(function($provider) use($radius){
                return $radius===null || ($provider->distance_km!==null && $provider->distance_km <= $radius);
            })->sortBy(function($provider){ return $provider->distance_km===null ? 999999 : $provider->distance_km; })->values();
            $page=(int)($request->query('page',1));
            $perPage=12;
            $slice=$providers->slice(($page-1)*$perPage,$perPage)->values();
            return response()->json([
                'data'=>$slice,'current_page'=>$page,'per_page'=>$perPage,
                'total'=>$providers->count(),'last_page'=>max(1,(int)ceil($providers->count()/$perPage)),
            ]);
        }
        $publicSelect=[
            'provider_profiles.id','users.name','users.id as user_id','categories.name as category','provider_profiles.business_name',
            'provider_profiles.description','provider_profiles.province','provider_profiles.city','provider_profiles.area',
            'provider_profiles.service_radius_km','provider_profiles.experience_years','provider_profiles.indicative_rate',
        ];
        return response()->json($query->select($publicSelect)->paginate(12));
    }
    public function show(int $provider)
    {
        $profile = DB::table('provider_profiles')
            ->join('users','users.id','=','provider_profiles.user_id')
            ->join('categories','categories.id','=','provider_profiles.category_id')
            ->where('provider_profiles.id',$provider)
            ->where('provider_profiles.application_status','approved')
            ->where('provider_profiles.is_active',true)
            ->whereNull('provider_profiles.deleted_at')
            ->first(['provider_profiles.id','users.id as user_id','users.name','categories.name as category','provider_profiles.business_name','provider_profiles.description','provider_profiles.province','provider_profiles.city','provider_profiles.area','provider_profiles.service_radius_km','provider_profiles.experience_years','provider_profiles.indicative_rate']);
        return $profile ? response()->json(['data' => $profile]) : response()->json(['message' => 'Provider not found'], 404);
    }
}
