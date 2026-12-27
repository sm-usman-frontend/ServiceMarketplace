<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\ProviderProfile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Support\AppNotification;

class AdminController extends Controller
{
    private function authorizeAdmin(Request $request)
    {
        $isAdmin=DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->whereIn('roles.name',['super_admin','staff'])->exists();
        abort_unless($isAdmin,403,'Admin permission required');
    }
    public function dashboard(Request $request)
    {
        $this->authorizeAdmin($request);
        return response()->json([
            'users'=>DB::table('users')->whereNull('deleted_at')->count(),
            'pending_providers'=>ProviderProfile::where('application_status','pending_review')->count(),
            'service_requests'=>DB::table('service_requests')->whereNull('deleted_at')->count(),
            'contractor_inquiries'=>DB::table('contractor_inquiries')->whereNull('deleted_at')->count(),
            'open_review_reports'=>DB::table('review_reports')->where('status','open')->count(),
        ]);
    }
    public function pendingProviders(Request $request)
    {
        $this->authorizeAdmin($request);
        return response()->json(['data'=>ProviderProfile::where('application_status','pending_review')->paginate(20)]);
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
        return response()->json(['data'=>\App\Models\Category::orderBy('sort_order')->get()]);
    }
    public function updateCategory(Request $request, \App\Models\Category $category)
    {
        $this->authorizeAdmin($request);
        $data=$request->validate([
            'name'=>['sometimes','string','max:100'],
            'sort_order'=>['sometimes','integer','min:0'],
            'is_active'=>['sometimes','boolean'],
        ]);
        $category->update($data);
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'category.updated',
            'auditable_type'=>\App\Models\Category::class,'auditable_id'=>$category->id,
            'new_values'=>json_encode($data),'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>$category]);
    }
    public function staff(Request $request)
    {
        abort_unless(DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->where('roles.name','super_admin')->exists(),403,'Super-admin permission required');
        $users=DB::table('users')
            ->leftJoin('role_user','role_user.user_id','=','users.id')
            ->leftJoin('roles','roles.id','=','role_user.role_id')
            ->whereIn('roles.name',['staff','super_admin'])
            ->select(['users.id','users.name','users.mobile','users.status','roles.name as role'])
            ->orderBy('users.name')->get();
        return response()->json(['data'=>$users]);
    }
    public function assignStaff(Request $request)
    {
        abort_unless(DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->where('roles.name','super_admin')->exists(),403,'Super-admin permission required');
        $data=$request->validate([
            'mobile'=>['required','string','exists:users,mobile'],
            'role'=>['required','in:staff,super_admin'],
        ]);
        $user=DB::table('users')->where('mobile',$data['mobile'])->first();
        $roleId=DB::table('roles')->where('name',$data['role'])->value('id');
        abort_unless($roleId,422,'Role not found');
        DB::table('role_user')->where('user_id',$user->id)->whereIn('role_id',DB::table('roles')->whereIn('name',['staff','super_admin'])->pluck('id'))->delete();
        DB::table('role_user')->insert(['role_id'=>$roleId,'user_id'=>$user->id]);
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
        $this->authorizeAdmin($request);
        $allowed=[
            'contact_unlock_fee','lead_fee','commission_percent','subscription_enabled',
            'featured_listings_enabled','premium_profiles_enabled','contractor_project_fee',
            'manual_request_approval','contact_unlock_manual_approval',
            'payment_mode','paid_gateway_enabled',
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
        ]);
        foreach ($allowed as $key) {
            if (array_key_exists($key,$data)) {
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
        DB::table('review_reports')->where('id',$report)->update(['status'=>$data['status'],'updated_at'=>now()]);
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
        $this->authorizeAdmin($request);
        $type=$request->validate(['type'=>['required','in:users,providers,requests,contractor_inquiries,reviews']])['type'];
        $tables=[
            'users'=>'users','providers'=>'provider_profiles','requests'=>'service_requests',
            'contractor_inquiries'=>'contractor_inquiries','reviews'=>'reviews',
        ];
        $rows=DB::table($tables[$type])->limit(10000)->get();
        $csv="\xEF\xBB\xBF";
        if ($rows->isNotEmpty()) {
            $csv.=implode(',',array_map(fn($v)=>'"'.str_replace('"','""',(string)$v).'"',array_keys((array)$rows->first())))."\n";
            foreach($rows as $row){
                $csv.=implode(',',array_map(fn($v)=>'"'.str_replace(['"', "\r","\n"],['""','',' '],(string)$v).'"',array_values((array)$row)))."\n";
            }
        }
        return response($csv,200,['Content-Type'=>'text/csv; charset=UTF-8','Content-Disposition'=>"attachment; filename={$type}-export.csv"]);
    }
    public function createCategory(Request $request)
    {
        $this->authorizeAdmin($request);
        $data=$request->validate([
            'name'=>['required','string','max:100'],
            'slug'=>['nullable','string','max:120'],
            'sort_order'=>['nullable','integer','min:0'],
            'is_active'=>['nullable','boolean'],
        ]);
        $category=\App\Models\Category::create([
            'name'=>$data['name'],'slug'=>$data['slug']??Str::slug($data['name']),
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
        foreach($data['translations']??[] as $locale=>$name){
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
        $categoryId=$record->category_id;
        if($data['status']==='approved'){
            $categoryId=\App\Models\Category::create([
                'name'=>$record->name,'slug'=>Str::slug($record->name),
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
}
