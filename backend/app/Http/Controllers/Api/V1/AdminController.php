<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\ProviderProfile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Support\AppNotification;
use App\Support\CategoryImage;
use Illuminate\Support\Facades\Storage;

class AdminController extends Controller
{
    private function authorizeAdmin(Request $request)
    {
        $isAdmin=DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->whereIn('roles.name',['super_admin','staff'])->exists();
        abort_unless($isAdmin,403,'Admin permission required');
    }
    private function authorizeSuper(Request $request)
    {
        abort_unless(DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->where('roles.name','super_admin')->exists(),403,'Super-admin permission required');
    }
    public function dashboard(Request $request)
    {
        $this->authorizeAdmin($request);
        $roleCount=fn($role)=>DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')->where('roles.name',$role)->count();
        return response()->json([
            'users'=>DB::table('users')->whereNull('deleted_at')->count(),
            'customers'=>$roleCount('customer'),
            'pending_providers'=>ProviderProfile::where('application_status','pending_review')->count(),
            'approved_providers'=>ProviderProfile::where('application_status','approved')->where('is_active',true)->count(),
            'categories'=>DB::table('categories')->whereNull('deleted_at')->count(),
            'service_requests'=>DB::table('service_requests')->whereNull('deleted_at')->count(),
            'reviews'=>DB::table('reviews')->whereNull('deleted_at')->count(),
            'contractor_inquiries'=>DB::table('contractor_inquiries')->whereNull('deleted_at')->count(),
            'open_review_reports'=>DB::table('review_reports')->where('status','open')->count(),
            'notifications'=>DB::table('notifications')->count(),
            'recent_activity'=>DB::table('audit_logs')->leftJoin('users','users.id','=','audit_logs.user_id')
                ->select(['audit_logs.action','audit_logs.created_at','users.name as user_name'])
                ->orderByDesc('audit_logs.created_at')->limit(10)->get(),
        ]);
    }
    public function pendingProviders(Request $request)
    {
        $this->authorizeAdmin($request);
        return response()->json(['data'=>$this->providerQuery()->where('provider_profiles.application_status','pending_review')->orderByDesc('provider_profiles.created_at')->paginate(20)]);
    }
    public function moderateProvider(Request $request, ProviderProfile $provider)
    {
        $this->authorizeAdmin($request);
        $data=$request->validate([
            'status'=>['required','in:approved,rejected,changes_requested'],
            'reason'=>['nullable','string','max:2000'],
        ]);
        $old=$provider->application_status;
        $provider->update([
            'application_status'=>$data['status'],
            'admin_reason'=>$data['reason']??null,
            'is_active'=>$data['status']==='approved',
            'approved_at'=>$data['status']==='approved'?now():null,
        ]);
        AppNotification::providerModerated($provider->user_id, $data['status'], $data['reason'] ?? null);
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'provider.application.moderated',
            'auditable_type'=>ProviderProfile::class,'auditable_id'=>$provider->id,
            'old_values'=>json_encode(['application_status'=>$old]),'new_values'=>json_encode(['application_status'=>$data['status'],'reason'=>$data['reason']??null]),
            'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>$provider]);
    }
    public function categories(Request $request)
    {
        $this->authorizeAdmin($request);
        $categories=\App\Models\Category::orderBy('sort_order')->get();
        $translations=DB::table('category_translations')->whereIn('category_id',$categories->pluck('id'))->get()->groupBy('category_id');
        return response()->json(['data'=>$categories->map(function($c) use($translations){
            $item=$c->toArray();
            $item['image_url']=CategoryImage::url($c->image_path ?? null, $c->slug);
            $item['default_image_url']=CategoryImage::defaultPath($c->slug);
            $item['is_custom_image']=!CategoryImage::isDefault($c->image_path ?? null, $c->slug);
            $item['translations']=$translations->get($c->id,collect())->mapWithKeys(fn($row)=>[$row->locale=>$row->name]);
            return $item;
        })]);
    }
    public function updateCategory(Request $request, \App\Models\Category $category)
    {
        $this->authorizeAdmin($request);
        $data=$request->validate([
            'name'=>['sometimes','string','max:100'],
            'sort_order'=>['sometimes','integer','min:0'],
            'is_active'=>['sometimes','boolean'],
            'translations'=>['sometimes','array'],
            'translations.en'=>['nullable','string','max:100'],
            'translations.ur'=>['nullable','string','max:100'],
            'translations.roman'=>['nullable','string','max:100'],
        ]);
        $translations=$data['translations']??null; unset($data['translations']);
        $category->update($data);
        if(is_array($translations)) {
            foreach(['en','ur','roman'] as $locale){
                $name=$translations[$locale]??null;
                if($name===null||$name==='') DB::table('category_translations')->where('category_id',$category->id)->where('locale',$locale)->delete();
                else DB::table('category_translations')->updateOrInsert(['category_id'=>$category->id,'locale'=>$locale],['name'=>$name,'updated_at'=>now(),'created_at'=>now()]);
            }
        }
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'category.updated',
            'auditable_type'=>\App\Models\Category::class,'auditable_id'=>$category->id,
            'new_values'=>json_encode($data),'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>$category]);
    }

    /** Super Admin: category background image upload / URL / default reset. */
    public function updateCategoryImage(Request $request, \App\Models\Category $category)
    {
        $this->authorizeAdmin($request);
        $data=$request->validate([
            'image'=>['nullable','image','mimes:jpg,jpeg,png,webp','max:4096'],
            'image_url'=>['nullable','url','max:2048'],
            'reset'=>['nullable','boolean'],
        ]);
        $old=$category->image_path ?? null;
        if (!empty($data['reset'])) {
            CategoryImage::deleteUploaded($old);
            $category->update(['image_path'=>CategoryImage::defaultPath($category->slug)]);
        } elseif ($request->hasFile('image')) {
            $path=$request->file('image')->store('category-images/'.$category->id, 'public');
            CategoryImage::deleteUploaded($old);
            $category->update(['image_path'=>$path]);
        } elseif (!empty($data['image_url'])) {
            CategoryImage::deleteUploaded($old);
            $category->update(['image_path'=>$data['image_url']]);
        } else {
            abort(422, 'Image file, image URL ya reset bhejein');
        }
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'category.image.updated',
            'auditable_type'=>\App\Models\Category::class,'auditable_id'=>$category->id,
            'new_values'=>json_encode(['image_path'=>$category->image_path]),'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        $item=$category->fresh()->toArray();
        $item['image_url']=CategoryImage::url($category->image_path, $category->slug);
        $item['default_image_url']=CategoryImage::defaultPath($category->slug);
        $item['is_custom_image']=!CategoryImage::isDefault($category->image_path, $category->slug);
        return response()->json(['data'=>$item]);
    }
    public function staff(Request $request)
    {
        abort_unless(DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->where('roles.name','super_admin')->exists(),403,'Super-admin permission required');
        $users=DB::table('users')
            ->leftJoin('role_user','role_user.user_id','=','users.id')
            ->leftJoin('roles','roles.id','=','role_user.role_id')
            ->whereIn('roles.name',['staff','super_admin'])
            ->select(['users.id','users.name','users.username','users.email','users.mobile','users.status','roles.name as role'])
            ->orderBy('users.name')->get();
        return response()->json(['data'=>$users]);
    }
    public function assignStaff(Request $request)
    {
        abort_unless(DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->where('roles.name','super_admin')->exists(),403,'Super-admin permission required');
        $data=$request->validate([
            'mobile'=>['required','string','max:20'],
            'role'=>['required','in:staff,super_admin'],
        ]);
        $mobile=AuthController::normalizeMobile($data['mobile']);
        $user=DB::table('users')->where('mobile',$mobile)->first();
        abort_unless($user,422,'No user found with this mobile number');
        abort_unless($user->status==='active',422,'Only an active user can be given a staff role');
        $roleId=DB::table('roles')->where('name',$data['role'])->value('id');
        abort_unless($roleId,422,'Role not found');
        DB::transaction(function() use($user,$roleId){
            DB::table('role_user')->where('user_id',$user->id)->whereIn('role_id',DB::table('roles')->whereIn('name',['staff','super_admin'])->pluck('id'))->delete();
            DB::table('role_user')->insert(['role_id'=>$roleId,'user_id'=>$user->id]);
        });
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'staff.role.assigned','auditable_type'=>\App\Models\User::class,'auditable_id'=>$user->id,
            'new_values'=>json_encode(['role'=>$data['role']]),'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>['id'=>$user->id,'role'=>$data['role']]]);
    }
    public function removeStaff(Request $request, int $staff)
    {
        abort_unless(DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->where('roles.name','super_admin')->exists(),403,'Super-admin permission required');
        abort_if($request->user()->id===$staff,422,'Cannot remove the current super-admin');
        $staffRoleIds=DB::table('roles')->whereIn('name',['staff','super_admin'])->pluck('id');
        abort_unless(DB::table('role_user')->where('user_id',$staff)->whereIn('role_id',$staffRoleIds)->exists(),404,'Staff member not found');
        DB::table('role_user')->where('user_id',$staff)->whereIn('role_id',$staffRoleIds)->delete();
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'staff.role.removed','auditable_type'=>\App\Models\User::class,'auditable_id'=>$staff,
            'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['message'=>'Staff role removed']);
    }
    public function settings(Request $request)
    {
        $this->authorizeAdmin($request);
        $settings=DB::table('platform_settings')->get()->mapWithKeys(fn($row)=>[$row->key=>$row->value]);
        return response()->json(['data'=>$settings]);
    }
    public function updateSettings(Request $request)
    {
        $this->authorizeSuper($request);
        $allowed=[
            'contact_unlock_fee','lead_fee','commission_percent','subscription_enabled',
            'featured_listings_enabled','premium_profiles_enabled','contractor_project_fee',
            'manual_request_approval','contact_unlock_manual_approval',
            'payment_mode','paid_gateway_enabled','demo_otp_enabled','free_mode_enabled',
        ];
        $data=$request->validate([
            'contact_unlock_fee'=>['nullable','numeric','min:0'],
            'lead_fee'=>['nullable','numeric','min:0'],
            'commission_percent'=>['nullable','numeric','min:0','max:100'],
            'subscription_enabled'=>['nullable','boolean'],
            'featured_listings_enabled'=>['nullable','boolean'],
            'premium_profiles_enabled'=>['nullable','boolean'],
            'contractor_project_fee'=>['nullable','numeric','min:0'],
            'manual_request_approval'=>['nullable','boolean'],
            'contact_unlock_manual_approval'=>['nullable','boolean'],
            'payment_mode'=>['nullable','in:free_manual'],
            'paid_gateway_enabled'=>['nullable','boolean'],
            'demo_otp_enabled'=>['nullable','boolean'],
            'free_mode_enabled'=>['nullable','boolean'],
        ]);
        foreach ($allowed as $key) {
            if (array_key_exists($key,$data) && $data[$key]!==null) {
                $value=is_bool($data[$key]) ? ($data[$key]?'true':'false') : (string)$data[$key];
                DB::table('platform_settings')->updateOrInsert(['key'=>$key],['value'=>$value,'updated_at'=>now(),'created_at'=>now()]);
            }
        }
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'platform.settings.updated',
            'new_values'=>json_encode($data),'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>$data]);
    }
    public function reviewReports(Request $request)
    {
        $this->authorizeAdmin($request);
        return response()->json(['data'=>DB::table('review_reports')
            ->join('reviews','reviews.id','=','review_reports.review_id')
            ->select(['review_reports.*','reviews.rating','reviews.comment'])
            ->orderByDesc('review_reports.created_at')->paginate(20)]);
    }
    public function updateReviewReport(Request $request, int $report)
    {
        $this->authorizeAdmin($request);
        $data=$request->validate(['status'=>['required','in:open,reviewed,dismissed,actioned']]);
        abort_unless(DB::table('review_reports')->where('id',$report)->exists(),404,'Review report not found');
        DB::table('review_reports')->where('id',$report)->update(['status'=>$data['status'],'updated_at'=>now()]);
        $this->audit($request,'review.report.updated','review_report',$report,['status'=>$data['status']]);
        return response()->json(['data'=>['id'=>$report,'status'=>$data['status']]]);
    }
    public function contractorInquiries(Request $request)
    {
        $this->authorizeAdmin($request);
        return response()->json(['data'=>DB::table('contractor_inquiries')
            ->leftJoin('users','users.id','=','contractor_inquiries.assigned_to')
            ->select(['contractor_inquiries.*','users.name as assigned_name'])
            ->orderByDesc('contractor_inquiries.created_at')->paginate(20)]);
    }
    public function auditLogs(Request $request)
    {
        $this->authorizeAdmin($request);
        return response()->json(['data'=>DB::table('audit_logs')
            ->leftJoin('users','users.id','=','audit_logs.user_id')
            ->select(['audit_logs.*','users.name as user_name'])
            ->orderByDesc('audit_logs.created_at')->paginate(30)]);
    }
    public function export(Request $request)
    {
        $this->authorizeSuper($request);
        $type=$request->validate(['type'=>['required','in:users,providers,requests,contractor_inquiries,reviews']])['type'];
        $tables=[
            'users'=>'users','providers'=>'provider_profiles','requests'=>'service_requests',
            'contractor_inquiries'=>'contractor_inquiries','reviews'=>'reviews',
        ];
        $rows=DB::table($tables[$type])->limit(10000)->get();
        // Password hash / token kabhi export nahi honge.
        $blocked=['password','remember_token'];
        $rows=$rows->map(function($row) use($blocked){
            $arr=(array)$row;
            foreach($blocked as $col) unset($arr[$col]);
            return (object)$arr;
        });
        $cell=function($v){
            $v=(string)$v;
            if($v!=='' && in_array($v[0],['=','+','-','@',"\t","\r"],true)) $v="'".$v;
            return '"'.str_replace(['"', "\r","\n"],['""','',' '],$v).'"';
        };
        $csv="\xEF\xBB\xBF";
        if ($rows->isNotEmpty()) {
            $csv.=implode(',',array_map($cell,array_keys((array)$rows->first())))."\n";
            foreach($rows as $row){
                $csv.=implode(',',array_map($cell,array_values((array)$row)))."\n";
            }
        }
        $this->audit($request,'admin.export','export',null,['type'=>$type,'rows'=>$rows->count()]);
        return response($csv,200,['Content-Type'=>'text/csv; charset=UTF-8','Content-Disposition'=>"attachment; filename={$type}-export.csv"]);
    }
    public function createCategory(Request $request)
    {
        $this->authorizeAdmin($request);
        $data=$request->validate([
            'name'=>['required','string','max:100'],
            'slug'=>['nullable','string','max:120','regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/'],
            'sort_order'=>['nullable','integer','min:0'],
            'is_active'=>['nullable','boolean'],
        ]);
        $slug=$data['slug']??Str::slug($data['name']);
        abort_unless($slug!=='',422,'Please give an English slug for this category');
        abort_unless(!DB::table('categories')->where('slug',$slug)->exists(),422,'A category with this slug already exists');
        $category=\App\Models\Category::create([
            'name'=>$data['name'],'slug'=>$slug,
            'sort_order'=>$data['sort_order']??0,'is_active'=>$data['is_active']??true,
        ]);
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'category.created',
            'auditable_type'=>\App\Models\Category::class,'auditable_id'=>$category->id,
            'new_values'=>json_encode($category->toArray()),'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>$category],201);
    }
    public function subcategories(Request $request)
    {
        $this->authorizeAdmin($request);
        $subcategories=DB::table('subcategories')
            ->leftJoin('categories','categories.id','=','subcategories.category_id')
            ->select([
                'subcategories.*','categories.name as category_name',
            ])
            ->orderBy('subcategories.category_id')
            ->orderBy('subcategories.sort_order')
            ->orderBy('subcategories.name')
            ->get();
        $translations=DB::table('subcategory_translations')
            ->whereIn('subcategory_id',$subcategories->pluck('id'))
            ->get()
            ->groupBy('subcategory_id');
        $data=$subcategories->map(function($subcategory) use($translations){
            $item=(array)$subcategory;
            $item['translations']=$translations->get($subcategory->id,collect())->mapWithKeys(fn($row)=>[$row->locale=>$row->name]);
            return $item;
        });
        return response()->json(['data'=>$data]);
    }
    public function createSubcategory(Request $request)
    {
        $this->authorizeAdmin($request);
        $data=$request->validate([
            'category_id'=>['required','integer','exists:categories,id'],
            'name'=>['required','string','max:100'],
            'slug'=>['nullable','string','max:120'],
            'sort_order'=>['nullable','integer','min:0'],
            'is_active'=>['nullable','boolean'],
            'translations'=>['nullable','array'],
            'translations.en'=>['nullable','string','max:100'],
            'translations.ur'=>['nullable','string','max:100'],
            'translations.roman'=>['nullable','string','max:100'],
        ]);
        $slug=$data['slug']??Str::slug($data['name']);
        abort_unless(!DB::table('subcategories')->where('category_id',$data['category_id'])->where('slug',$slug)->exists(),422,'Subcategory slug already exists in this category');
        $id=DB::table('subcategories')->insertGetId([
            'category_id'=>$data['category_id'],'name'=>$data['name'],'slug'=>$slug,
            'sort_order'=>$data['sort_order']??0,'is_active'=>$data['is_active']??true,
            'created_at'=>now(),'updated_at'=>now(),
        ]);
        foreach(array_intersect_key($data['translations']??[], array_flip(['en','ur','roman'])) as $locale=>$name){
            if($name!==null&&$name!==''){
                DB::table('subcategory_translations')->insert([
                    'subcategory_id'=>$id,'locale'=>$locale,'name'=>$name,'created_at'=>now(),'updated_at'=>now(),
                ]);
            }
        }
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'subcategory.created',
            'auditable_type'=>'subcategory','auditable_id'=>$id,
            'new_values'=>json_encode($data),'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>['id'=>$id]+$data],201);
    }
    public function updateSubcategory(Request $request, int $subcategory)
    {
        $this->authorizeAdmin($request);
        $record=DB::table('subcategories')->where('id',$subcategory)->first();
        abort_unless($record,404,'Subcategory not found');
        $data=$request->validate([
            'name'=>['sometimes','string','max:100'],
            'slug'=>['sometimes','string','max:120'],
            'sort_order'=>['sometimes','integer','min:0'],
            'is_active'=>['sometimes','boolean'],
            'translations'=>['sometimes','array'],
            'translations.en'=>['nullable','string','max:100'],
            'translations.ur'=>['nullable','string','max:100'],
            'translations.roman'=>['nullable','string','max:100'],
        ]);
        $updates=[];
        foreach(['name','slug','sort_order','is_active'] as $field){
            if(array_key_exists($field,$data)) $updates[$field]=$data[$field];
        }
        if(array_key_exists('slug',$updates)){
            abort_unless(!DB::table('subcategories')->where('category_id',$record->category_id)->where('slug',$updates['slug'])->where('id','!=',$subcategory)->exists(),422,'Subcategory slug already exists in this category');
        }
        if($updates!==[]){
            $updates['updated_at']=now();
            DB::table('subcategories')->where('id',$subcategory)->update($updates);
        }
        if(array_key_exists('translations',$data)){
            foreach(['en','ur','roman'] as $locale){
                $name=$data['translations'][$locale]??null;
                if($name===null||$name===''){
                    DB::table('subcategory_translations')->where('subcategory_id',$subcategory)->where('locale',$locale)->delete();
                }else{
                    DB::table('subcategory_translations')->updateOrInsert(
                        ['subcategory_id'=>$subcategory,'locale'=>$locale],
                        ['name'=>$name,'updated_at'=>now(),'created_at'=>now()]
                    );
                }
            }
        }
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'subcategory.updated',
            'auditable_type'=>'subcategory','auditable_id'=>$subcategory,
            'old_values'=>json_encode((array)$record),'new_values'=>json_encode($data),
            'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>array_merge((array)$record,$data)]);
    }
    public function categoryProposals(Request $request)
    {
        $this->authorizeAdmin($request);
        return response()->json(['data'=>DB::table('category_proposals')->orderByDesc('created_at')->paginate(20)]);
    }
    public function moderateCategoryProposal(Request $request, int $proposal)
    {
        $this->authorizeAdmin($request);
        $data=$request->validate([
            'status'=>['required','in:approved,rejected'],
            'reason'=>['nullable','string','max:2000'],
        ]);
        $record=DB::table('category_proposals')->where('id',$proposal)->first();
        abort_unless($record,404,'Proposal not found');
        abort_unless(($record->status??'pending')==='pending',422,'This proposal has already been reviewed');
        $categoryId=$record->category_id;
        if($data['status']==='approved'){
            $slug=Str::slug($record->name);
            abort_unless($slug!=='' && !DB::table('categories')->where('slug',$slug)->exists(),422,'A category with this name/slug already exists');
            $categoryId=\App\Models\Category::create([
                'name'=>$record->name,'slug'=>$slug,
                'sort_order'=>0,'is_active'=>true,
            ])->id;
            if(trim((string)$record->subcategory)!== ''){
                $subcategoryId=DB::table('subcategories')->insertGetId([
                    'category_id'=>$categoryId,'name'=>trim((string)$record->subcategory),
                    'slug'=>Str::slug((string)$record->subcategory),'is_active'=>true,
                    'sort_order'=>0,'created_at'=>now(),'updated_at'=>now(),
                ]);
                DB::table('subcategory_translations')->insert([
                    'subcategory_id'=>$subcategoryId,'locale'=>'en','name'=>trim((string)$record->subcategory),
                    'created_at'=>now(),'updated_at'=>now(),
                ]);
            }
        }
        DB::table('category_proposals')->where('id',$proposal)->update([
            'status'=>$data['status'],'category_id'=>$categoryId,'admin_reason'=>$data['reason']??null,'updated_at'=>now(),
        ]);
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'category.proposal.moderated',
            'auditable_type'=>'category_proposal','auditable_id'=>$proposal,
            'new_values'=>json_encode(['status'=>$data['status'],'reason'=>$data['reason']??null]),
            'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>['id'=>$proposal,'status'=>$data['status'],'category_id'=>$categoryId]]);
    }

    private function isSuperAdmin(Request $request): bool
    {
        return DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->where('roles.name','super_admin')->exists();
    }
    private function audit(Request $request, string $action, $type, $id, $newValues=null): void
    {
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>$action,
            'auditable_type'=>$type,'auditable_id'=>$id,
            'new_values'=>$newValues?json_encode($newValues):null,
            'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
    }
    private function providerQuery()
    {
        return DB::table('provider_profiles')
            ->leftJoin('users','users.id','=','provider_profiles.user_id')
            ->leftJoin('categories','categories.id','=','provider_profiles.category_id')
            ->whereNull('provider_profiles.deleted_at')
            ->select(['provider_profiles.*','users.name as user_name','users.username','users.email','users.mobile','users.status as user_status','categories.name as category_name']);
    }
    public function providers(Request $request)
    {
        $this->authorizeAdmin($request);
        $request->validate(['status'=>['nullable','string','max:50'],'search'=>['nullable','string','max:100']]);
        $query=$this->providerQuery();
        if($request->filled('status')) $query->where('provider_profiles.application_status',$request->query('status'));
        if($request->filled('search')) {
            $term='%'.$request->query('search').'%';
            $query->where(fn($q)=>$q->where('provider_profiles.business_name','like',$term)
                ->orWhere('users.name','like',$term)->orWhere('users.mobile','like',$term)
                ->orWhere('provider_profiles.city','like',$term)->orWhere('provider_profiles.skills','like',$term));
        }
        return response()->json(['data'=>$query->orderByDesc('provider_profiles.created_at')->paginate(30)]);
    }
    public function updateProviderStatus(Request $request, ProviderProfile $provider)
    {
        $this->authorizeAdmin($request);
        $data=$request->validate(['action'=>['required','in:activate,deactivate,suspend'],'reason'=>['nullable','string','max:2000']]);
        if($data['action']==='activate') {
            abort_unless($provider->application_status==='approved',422,'Only approved providers can be activated');
            $provider->update(['is_active'=>true]);
        } else {
            $provider->update(['is_active'=>false,'admin_reason'=>$data['reason']??$provider->admin_reason]);
        }
        $this->audit($request,'provider.'.$data['action'],ProviderProfile::class,$provider->id,['is_active'=>$provider->is_active]);
        return response()->json(['data'=>$provider]);
    }
    public function users(Request $request)
    {
        $this->authorizeAdmin($request);
        $request->validate(['role'=>['nullable','string','max:50'],'search'=>['nullable','string','max:100']]);
        $query=DB::table('users')->whereNull('users.deleted_at')
            ->leftJoin('role_user','role_user.user_id','=','users.id')
            ->leftJoin('roles','roles.id','=','role_user.role_id')
            ->select(['users.id','users.name','users.username','users.email','users.mobile','users.status','users.created_at','roles.name as role']);
        if($request->filled('role')) $query->where('roles.name',$request->query('role'));
        if($request->filled('search')) {
            $term='%'.$request->query('search').'%';
            $query->where(fn($q)=>$q->where('users.name','like',$term)->orWhere('users.mobile','like',$term)
                ->orWhere('users.email','like',$term)->orWhere('users.username','like',$term));
        }
        return response()->json(['data'=>$query->orderByDesc('users.created_at')->paginate(30)]);
    }
    public function updateUserStatus(Request $request, int $user)
    {
        $this->authorizeSuper($request);
        $data=$request->validate(['status'=>['required','in:active,inactive,suspended']]);
        abort_if($request->user()->id===$user,422,'You cannot change your own account status');
        $targetIsSuper=DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$user)->where('roles.name','super_admin')->exists();
        abort_if($targetIsSuper && !$this->isSuperAdmin($request),403,'Only a super admin can change a super admin account');
        abort_unless(DB::table('users')->where('id',$user)->exists(),404,'User not found');
        DB::table('users')->where('id',$user)->update(['status'=>$data['status'],'updated_at'=>now()]);
        if($data['status']!=='active') DB::table('personal_access_tokens')->where('tokenable_type',\App\Models\User::class)->where('tokenable_id',$user)->delete();
        $this->audit($request,'user.status.updated',\App\Models\User::class,$user,['status'=>$data['status']]);
        return response()->json(['data'=>['id'=>$user,'status'=>$data['status']]]);
    }
    public function serviceRequests(Request $request)
    {
        $this->authorizeAdmin($request);
        $request->validate(['status'=>['nullable','string','max:50']]);
        $query=DB::table('service_requests')->whereNull('service_requests.deleted_at')
            ->leftJoin('users as customers','customers.id','=','service_requests.customer_id')
            ->leftJoin('users as providers','providers.id','=','service_requests.provider_id')
            ->select(['service_requests.*','customers.name as customer_name','providers.name as provider_name']);
        if($request->filled('status')) $query->where('service_requests.status',$request->query('status'));
        return response()->json(['data'=>$query->orderByDesc('service_requests.created_at')->paginate(30)]);
    }
    public function updateServiceRequestStatus(Request $request, int $serviceRequest)
    {
        $this->authorizeAdmin($request);
        $data=$request->validate(['status'=>['required','in:pending,under_review,approved,rejected,contact_unlocked,in_progress,completed,cancelled,disputed']]);
        $sr=DB::table('service_requests')->where('id',$serviceRequest)->first();
        abort_unless($sr,404,'Service request not found');
        DB::table('service_requests')->where('id',$serviceRequest)->update([
            'status'=>$data['status'],
            'contact_unlocked_at'=>$data['status']==='contact_unlocked' ? now() : $sr->contact_unlocked_at,
            'updated_at'=>now(),
        ]);
        foreach([$sr->customer_id,$sr->provider_id] as $participant){
            DB::table('notifications')->insert([
                'id'=>str()->uuid(),'type'=>'service_request_status',
                'notifiable_type'=>\App\Models\User::class,'notifiable_id'=>$participant,
                'data'=>json_encode(['service_request_id'=>$serviceRequest,'new_status'=>$data['status']]),
                'created_at'=>now(),'updated_at'=>now(),
            ]);
        }
        DB::table('contact_request_status_history')->insert([
            'service_request_id'=>$serviceRequest,'changed_by'=>$request->user()->id,
            'status'=>$data['status'],'note'=>'Admin panel','created_at'=>now(),'updated_at'=>now(),
        ]);
        $this->audit($request,'service_request.status.updated','service_request',$serviceRequest,['status'=>$data['status']]);
        return response()->json(['data'=>['id'=>$serviceRequest,'status'=>$data['status']]]);
    }
    public function reviews(Request $request)
    {
        $this->authorizeAdmin($request);
        $request->validate(['status'=>['nullable','string','max:50']]);
        $query=DB::table('reviews')->whereNull('reviews.deleted_at')
            ->leftJoin('users as customers','customers.id','=','reviews.customer_id')
            ->leftJoin('users as providers','providers.id','=','reviews.provider_id')
            ->select(['reviews.*','customers.name as customer_name','providers.name as provider_name']);
        if($request->filled('status')) $query->where('reviews.moderation_status',$request->query('status'));
        return response()->json(['data'=>$query->orderByDesc('reviews.created_at')->paginate(30)]);
    }
    public function moderateReview(Request $request, int $review)
    {
        $this->authorizeAdmin($request);
        $data=$request->validate(['moderation_status'=>['required','in:pending,approved,rejected']]);
        abort_unless(DB::table('reviews')->where('id',$review)->exists(),404,'Review not found');
        DB::table('reviews')->where('id',$review)->update(['moderation_status'=>$data['moderation_status'],'updated_at'=>now()]);
        $this->audit($request,'review.moderated','review',$review,['moderation_status'=>$data['moderation_status']]);
        return response()->json(['data'=>['id'=>$review,'moderation_status'=>$data['moderation_status']]]);
    }
    public function notificationsOverview(Request $request)
    {
        $this->authorizeAdmin($request);
        $rows=DB::table('notifications')
            ->leftJoin('users','users.id','=','notifications.notifiable_id')
            ->select(['notifications.id','notifications.type','notifications.data','notifications.read_at','notifications.created_at','users.name as user_name'])
            ->orderByDesc('notifications.created_at')->paginate(30);
        $rows->getCollection()->transform(function($row){ $row->data=json_decode($row->data,true); return $row; });
        return response()->json(['data'=>$rows,'total'=>DB::table('notifications')->count(),'unread'=>DB::table('notifications')->whereNull('read_at')->count()]);
    }
    public function deleteCategory(Request $request, \App\Models\Category $category)
    {
        abort_unless($this->isSuperAdmin($request),403,'Super-admin permission required');
        if(DB::table('provider_profiles')->where('category_id',$category->id)->exists()) {
            $category->update(['is_active'=>false]);
            $this->audit($request,'category.disabled.instead.of.delete',\App\Models\Category::class,$category->id);
            return response()->json(['message'=>'Category has providers, so it was disabled instead of deleted','data'=>$category]);
        }
        $category->delete();
        $this->audit($request,'category.deleted',\App\Models\Category::class,$category->id);
        return response()->json(['message'=>'Category deleted']);
    }
}
