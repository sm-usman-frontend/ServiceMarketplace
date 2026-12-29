<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Review;

class ReviewController extends Controller
{
    /** Guest browse: approved reviews of a live provider, no private fields. */
    public function publicForProvider(int $provider)
    {
        $live=DB::table('provider_profiles')
            ->join('users','users.id','=','provider_profiles.user_id')
            ->where('provider_profiles.id',$provider)
            ->where('provider_profiles.application_status','approved')->where('provider_profiles.is_active',true)
            ->where('users.status','active')->whereNull('users.deleted_at')
            ->whereNull('provider_profiles.deleted_at')->first(['provider_profiles.user_id']);
        abort_unless($live,404,'Provider not found');
        $reviews=DB::table('reviews')->join('users','users.id','=','reviews.customer_id')
            ->where('reviews.provider_id',$live->user_id)
            ->where('reviews.moderation_status','approved')
            ->whereNull('reviews.deleted_at')->latest('reviews.created_at')
            ->paginate(20,['reviews.id','reviews.rating','reviews.comment','reviews.provider_response','reviews.created_at','users.name as customer_name']);
        $reviews->getCollection()->transform(function ($review) {
            $review->customer_name=explode(' ',trim((string)$review->customer_name))[0];
            return $review;
        });
        return response()->json($reviews);
    }

    public function store(Request $request)
    {
        // Server-side: only a registered customer may review/comment (guests get 401 from auth:sanctum).
        $isCustomer=DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->where('roles.name','customer')->exists();
        abort_unless($isCustomer,403,'A customer account is required to review');
        $data=$request->validate([
            'service_request_id'=>['required','integer','exists:service_requests,id'],
            'rating'=>['required','integer','min:1','max:5'],
            'comment'=>['nullable','string','max:3000'],
        ]);
        $requestRecord=DB::table('service_requests')->where('id',$data['service_request_id'])->first();
        if (!$requestRecord || $requestRecord->customer_id!==$request->user()->id
            || $requestRecord->provider_id===$request->user()->id || $requestRecord->status!=='completed') {
            return response()->json(['message'=>'This interaction is not eligible for review'],403);
        }
        if (Review::where('service_request_id',$data['service_request_id'])->exists()) {
            return response()->json(['message'=>'A review already exists for this request'],422);
        }
        $review=Review::create([
            'service_request_id'=>$data['service_request_id'],'customer_id'=>$request->user()->id,
            'provider_id'=>$requestRecord->provider_id,'rating'=>$data['rating'],'comment'=>$data['comment']??null,
            'moderation_status'=>'approved',
        ]);
        return response()->json(['data'=>$review],201);
    }
    public function report(Request $request, Review $review)
    {
        $data=$request->validate(['reason'=>['required','string','max:2000']]);
        abort_if($review->customer_id === $request->user()->id,422,'You cannot report your own review');
        abort_if(DB::table('review_reports')->where('review_id',$review->id)->where('reported_by',$request->user()->id)->where('status','open')->exists(),422,'You have already reported this review');
        DB::table('review_reports')->insert([
            'review_id'=>$review->id,'reported_by'=>$request->user()?->id,'reason'=>$data['reason'],
            'status'=>'open','created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['message'=>'Review reported for moderation'],201);
    }
    public function moderate(Request $request, Review $review)
    {
        abort_unless(DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->whereIn('roles.name',['super_admin','staff'])->exists(),403);
        $data=$request->validate([
            'moderation_status'=>['required','in:pending,approved,rejected'],
        ]);
        $review->update($data);
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'review.moderated','auditable_type'=>Review::class,
            'auditable_id'=>$review->id,'new_values'=>json_encode($data),'ip_address'=>$request->ip(),
            'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>$review]);
    }
    public function respond(Request $request, Review $review)
    {
        abort_unless($review->provider_id === $request->user()->id,403,'Only the reviewed provider may respond');
        $data=$request->validate(['provider_response'=>['required','string','max:2000']]);
        $review->update(['provider_response'=>$data['provider_response']]);
        return response()->json(['data'=>$review]);
    }
    public function mine(Request $request)
    {
        return response()->json(['data'=>Review::where(fn($q)=>$q->where('provider_id',$request->user()->id)->orWhere('customer_id',$request->user()->id))
            ->where('moderation_status','approved')->latest()->paginate(20)]);
    }
}
