<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Review;

class ReviewController extends Controller
{
    public function store(Request $request)
    {
        $data=$request->validate([
            'service_request_id'=>['required','integer','exists:service_requests,id'],
            'rating'=>['required','integer','min:1','max:5'],
            'comment'=>['nullable','string','max:3000'],
        ]);
        $requestRecord=DB::table('service_requests')->where('id',$data['service_request_id'])->first();
        if (!$requestRecord || $requestRecord->customer_id!==$request->user()->id || $requestRecord->status!=='completed') {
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
            'provider_response'=>['nullable','string','max:2000'],
        ]);
        $review->update($data);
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
        return response()->json(['data'=>Review::where('provider_id',$request->user()->id)
            ->where('moderation_status','approved')->latest()->paginate(20)]);
    }
}
