<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\{AdminController, AdminSetupController, AuthController, CategoryController, ContractorInquiryController, DashboardController, HealthController, OtpController, ProviderController, ReviewController, ServiceRequestController};
use Illuminate\Support\Facades\DB;

Route::prefix('v1')->group(function () {
    Route::get('/health', [HealthController::class, 'index']);
    Route::get('/categories', [CategoryController::class, 'index']);
    Route::get('/subcategories', function (Request $request) {
        $query=DB::table('subcategories')
            ->leftJoin('subcategory_translations',function($join) use($request){
                $join->on('subcategories.id','=','subcategory_translations.subcategory_id')
                    ->where('subcategory_translations.locale',in_array($request->query('locale'),['en','ur','roman'])?$request->query('locale'):'en');
            })
            ->where('subcategories.is_active',true)
            ->select(['subcategories.id','subcategories.category_id','subcategories.slug','subcategory_translations.name as translated_name','subcategories.name']);
        if($request->filled('category_id')) $query->where('subcategories.category_id',$request->integer('category_id'));
        return response()->json(['data'=>$query->get()->map(fn($item)=>[
            'id'=>$item->id,'category_id'=>$item->category_id,'slug'=>$item->slug,'name'=>$item->translated_name ?: $item->name,
        ])]);
    });
    // Guest browse (no auth): categories, locations, approved providers, approved reviews.
    Route::get('/locations', [ProviderController::class, 'locations']);
    Route::get('/providers', [ProviderController::class, 'index']);
    Route::get('/providers/{provider}', [ProviderController::class, 'show'])->whereNumber('provider');
    Route::get('/providers/{provider}/reviews', [ReviewController::class, 'publicForProvider'])->whereNumber('provider');
    Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:20,1');
    // First-time Super Admin setup: sirf jab koi super_admin na ho (Round 8).
    Route::get('/admin/setup-status', [AdminSetupController::class, 'status']);
    Route::post('/admin/setup', [AdminSetupController::class, 'store'])->middleware('throttle:5,1');
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:20,1');
    Route::post('/auth/password/reset', [AuthController::class, 'resetPassword'])->middleware('throttle:10,1');
    Route::post('/auth/provider/activate', [AuthController::class, 'activateProvider'])->middleware('throttle:10,1');
    Route::post('/otp/send', [OtpController::class, 'send'])->middleware('throttle:10,1');
    Route::post('/otp/verify', [OtpController::class, 'verify'])->middleware('throttle:20,1');
    Route::post('/contractor-inquiries', [ContractorInquiryController::class, 'store'])->middleware('throttle:20,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::post('/auth/password/change', [AuthController::class, 'changePassword'])->middleware('throttle:10,1');
        Route::delete('/auth/account', [AuthController::class, 'deleteAccount']);
        Route::post('/service-requests', [ServiceRequestController::class, 'store'])->middleware('throttle:30,1');
        Route::get('/service-requests', [ServiceRequestController::class, 'index']);
        Route::patch('/service-requests/{serviceRequest}', [ServiceRequestController::class, 'transition']);
        Route::post('/providers/apply', [ProviderController::class, 'apply']);
        Route::post('/providers/category-proposals', [ProviderController::class, 'proposeCategory']);
        Route::get('/providers/me', [ProviderController::class, 'mine']);
        Route::patch('/providers/me', [ProviderController::class, 'updateMine']);
        Route::get('/me/dashboard', [DashboardController::class, 'me']);
        Route::post('/providers/me/photo', [DashboardController::class, 'uploadPhoto']);
        Route::get('/providers/me/domain', [ProviderController::class, 'domain']);
        Route::put('/providers/me/domain', [ProviderController::class, 'updateDomain']);
        Route::post('/reviews', [ReviewController::class, 'store'])->middleware('throttle:30,1');
        Route::get('/reviews/mine', [ReviewController::class, 'mine']);
        Route::post('/reviews/{review}/report', [ReviewController::class, 'report']);
        Route::patch('/reviews/{review}/respond', [ReviewController::class, 'respond']);
        Route::patch('/reviews/{review}/moderate', [ReviewController::class, 'moderate']);
        Route::patch('/contractor-inquiries/{inquiry}/status', [ContractorInquiryController::class, 'transition']);
        Route::get('/admin/dashboard', [AdminController::class, 'dashboard'])->middleware('admin.access');
        Route::get('/admin/providers/pending', [AdminController::class, 'pendingProviders'])->middleware('admin.access');
        Route::get('/admin/providers', [AdminController::class, 'providers'])->middleware('admin.access');
        Route::patch('/admin/providers/{provider}/status', [AdminController::class, 'updateProviderStatus'])->middleware('admin.access');
        Route::get('/admin/users', [AdminController::class, 'users'])->middleware('admin.access');
        Route::patch('/admin/users/{user}/status', [AdminController::class, 'updateUserStatus'])->middleware('admin.access');
        Route::get('/admin/service-requests', [AdminController::class, 'serviceRequests'])->middleware('admin.access');
        Route::patch('/admin/service-requests/{serviceRequest}/status', [AdminController::class, 'updateServiceRequestStatus'])->middleware('admin.access');
        Route::get('/admin/reviews', [AdminController::class, 'reviews'])->middleware('admin.access');
        Route::patch('/admin/reviews/{review}/moderation', [AdminController::class, 'moderateReview'])->middleware('admin.access');
        Route::get('/admin/notifications', [AdminController::class, 'notificationsOverview'])->middleware('admin.access');
        Route::delete('/admin/categories/{category}', [AdminController::class, 'deleteCategory'])->middleware('admin.access');
        Route::patch('/admin/providers/{provider}', [AdminController::class, 'moderateProvider'])->middleware('admin.access');
        Route::get('/admin/categories', [AdminController::class, 'categories'])->middleware('admin.access');
        Route::get('/admin/category-proposals', [AdminController::class, 'categoryProposals'])->middleware('admin.access');
        Route::patch('/admin/category-proposals/{proposal}', [AdminController::class, 'moderateCategoryProposal'])->middleware('admin.access');
        Route::patch('/admin/categories/{category}', [AdminController::class, 'updateCategory'])->middleware('admin.access');
        Route::post('/admin/categories/{category}/image', [AdminController::class, 'updateCategoryImage'])->middleware('admin.access');
        Route::get('/admin/settings', [AdminController::class, 'settings'])->middleware('admin.access');
        Route::put('/admin/settings', [AdminController::class, 'updateSettings'])->middleware('admin.access');
        Route::get('/admin/review-reports', [AdminController::class, 'reviewReports'])->middleware('admin.access');
        Route::patch('/admin/review-reports/{report}', [AdminController::class, 'updateReviewReport'])->middleware('admin.access');
        Route::get('/admin/audit-logs', [AdminController::class, 'auditLogs'])->middleware('admin.access');
        Route::get('/admin/contractor-inquiries', [AdminController::class, 'contractorInquiries'])->middleware('admin.access');
        Route::get('/admin/export', [AdminController::class, 'export'])->middleware('admin.access');
        Route::post('/admin/categories', [AdminController::class, 'createCategory'])->middleware('admin.access');
        Route::get('/admin/subcategories', [AdminController::class, 'subcategories'])->middleware('admin.access');
        Route::post('/admin/subcategories', [AdminController::class, 'createSubcategory'])->middleware('admin.access');
        Route::patch('/admin/subcategories/{subcategory}', [AdminController::class, 'updateSubcategory'])->middleware('admin.access');
        Route::get('/admin/staff', [AdminController::class, 'staff'])->middleware('admin.access');
        Route::post('/admin/staff', [AdminController::class, 'assignStaff'])->middleware('admin.access');
        Route::delete('/admin/staff/{staff}', [AdminController::class, 'removeStaff'])->middleware('admin.access');
        Route::get('/notifications', function (Request $request) {
            $page = DB::table('notifications')
                ->where('notifiable_type',\App\Models\User::class)
                ->where('notifiable_id',$request->user()->id)
                ->latest()->paginate(20);
            $page->getCollection()->transform(function ($row) {
                $row->data = json_decode($row->data, true);
                return $row;
            });
            return response()->json($page);
        });
        // Latest unread popup notification (approval waghera): app open/login
        // par ek dafa show hota hai, close par read mark ho jata hai.
        Route::get('/notifications/unread-popup', function (Request $request) {
            $rows = DB::table('notifications')
                ->where('notifiable_type',\App\Models\User::class)
                ->where('notifiable_id',$request->user()->id)
                ->whereNull('read_at')->latest()->limit(10)->get();
            foreach ($rows as $row) {
                $data = json_decode($row->data, true);
                if (!empty($data['popup'])) {
                    return response()->json(['data' => ['id' => $row->id, 'type' => $row->type, 'data' => $data, 'created_at' => $row->created_at]]);
                }
            }
            return response()->json(['data' => null]);
        });
        Route::patch('/notifications/{notification}/read', function (Request $request, string $notification) {
            DB::table('notifications')->where('id',$notification)
                ->where('notifiable_type',\App\Models\User::class)
                ->where('notifiable_id',$request->user()->id)
                ->update(['read_at'=>now(),'updated_at'=>now()]);
            return response()->json(['message'=>'Notification marked read']);
        });
        Route::post('/media', function (Request $request) {
            $data=$request->validate([
                'file'=>['required','file','mimes:jpg,jpeg,png,pdf','max:5120'],
                'collection'=>['nullable','in:profile,portfolio,documents,service'],
            ]);
            $collection=$data['collection']??'documents';
            $path=$request->file('file')->store("private/$collection/".$request->user()->id,'local');
            $id=DB::table('media')->insertGetId([
                'user_id'=>$request->user()->id,'disk'=>'local','path'=>$path,
                'mime_type'=>$request->file('file')->getMimeType(),'size'=>$request->file('file')->getSize(),
                'collection'=>$collection,'is_public'=>false,'created_at'=>now(),'updated_at'=>now(),
            ]);
            return response()->json(['data'=>['id'=>$id,'collection'=>$collection,'mime_type'=>$request->file('file')->getMimeType()]],201);
        });
        Route::get('/media/{media}', function (Request $request, int $media) {
            $record=DB::table('media')->where('id',$media)->first();
            abort_unless($record,404,'Media not found');
            $isAdmin=DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
                ->where('role_user.user_id',$request->user()->id)->whereIn('roles.name',['super_admin','staff'])->exists();
            abort_unless($record->user_id === $request->user()->id || $isAdmin,403,'Not authorized to access this private file');
            abort_unless(\Illuminate\Support\Facades\Storage::disk('local')->exists($record->path),404,'File missing');
            return \Illuminate\Support\Facades\Storage::disk('local')->download($record->path);
        });
        Route::post('/providers/me/documents', function (Request $request) {
            $profile=DB::table('provider_profiles')->where('user_id',$request->user()->id)->first();
            abort_unless($profile,404,'Provider application not found');
            $data=$request->validate([
                'title'=>['required','string','max:150'],
                'document'=>['required','file','mimes:jpg,jpeg,png,pdf','max:5120'],
            ]);
            $path=$request->file('document')->store('private/provider-documents/'.$profile->id,'local');
            $id=DB::table('provider_documents')->insertGetId([
                'provider_profile_id'=>$profile->id,'title'=>$data['title'],'path'=>$path,
                'mime_type'=>$request->file('document')->getMimeType(),'status'=>'pending',
                'created_at'=>now(),'updated_at'=>now(),
            ]);
            return response()->json(['data'=>['id'=>$id,'title'=>$data['title'],'status'=>'pending']],201);
        });
        Route::get('/notification-preferences', function (Request $request) {
            $prefs=DB::table('notification_preferences')->where('user_id',$request->user()->id)->first();
            return response()->json(['data'=>$prefs]);
        });
        Route::put('/notification-preferences', function (Request $request) {
            $data=$request->validate([
                'in_app'=>['boolean'],'email'=>['boolean'],'sms'=>['boolean'],'locale'=>['in:en,ur,roman'],
            ]);
            $existing=DB::table('notification_preferences')->where('user_id',$request->user()->id)->first();
            DB::table('notification_preferences')->updateOrInsert(
                ['user_id'=>$request->user()->id],
                [...$data,'user_id'=>$request->user()->id,'updated_at'=>now(),'created_at'=>$existing->created_at ?? now()]
            );
            return response()->json(['message'=>'Preferences saved']);
        });
    });
});

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');
