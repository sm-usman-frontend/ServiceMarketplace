<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\ServiceRequest;
use Illuminate\Support\Facades\DB;

class ServiceRequestController extends Controller
{
    public function transition(Request $request, ServiceRequest $serviceRequest)
    {
        abort_unless(
            $serviceRequest->customer_id === $request->user()->id ||
            $serviceRequest->provider_id === $request->user()->id,
            403,
            'Not authorized for this request'
        );
        $data=$request->validate([
            'status'=>['required','in:pending,under_review,approved,rejected,contact_unlocked,in_progress,completed,cancelled,disputed'],
            'note'=>['nullable','string','max:2000'],
        ]);
        $old=$serviceRequest->status;
        // Role-wise state machine: har koi har status nahi laga sakta.
        $isCustomer=$request->user()->id === $serviceRequest->customer_id;
        $allowed=[
            'pending'=>['customer'=>['cancelled'],'provider'=>['approved','rejected','under_review','cancelled']],
            'under_review'=>['customer'=>['cancelled'],'provider'=>['approved','rejected','cancelled']],
            'approved'=>['customer'=>['cancelled'],'provider'=>['contact_unlocked','in_progress','cancelled']],
            'contact_unlocked'=>['customer'=>['cancelled','disputed'],'provider'=>['in_progress','cancelled','disputed']],
            'in_progress'=>['customer'=>['completed','cancelled','disputed'],'provider'=>['completed','cancelled','disputed']],
            'completed'=>['customer'=>['disputed'],'provider'=>['disputed']],
            'rejected'=>['customer'=>[],'provider'=>[]],
            'cancelled'=>['customer'=>[],'provider'=>[]],
            'disputed'=>['customer'=>[],'provider'=>[]],
        ];
        $role=$isCustomer?'customer':'provider';
        abort_unless(in_array($data['status'], $allowed[$old][$role] ?? [], true), 422, 'This status change is not allowed from '.$old);
        if($data['status']==='contact_unlocked'){
            abort_unless(
                (DB::table('platform_settings')->where('key','payment_mode')->value('value')??'free_manual')==='free_manual'
                && (DB::table('platform_settings')->where('key','paid_gateway_enabled')->value('value')??'false')==='false',
                422,
                'Contact unlock is only available in free manual mode'
            );
            $manualApproval=(DB::table('platform_settings')->where('key','contact_unlock_manual_approval')->value('value')??'true')==='true';
            $isAdmin=DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
                ->where('role_user.user_id',$request->user()->id)->whereIn('roles.name',['super_admin','staff'])->exists();
            abort_unless(!$manualApproval || $isAdmin,403,'Contact unlock requires authorized admin approval');
        }
        $serviceRequest->update([
            'status'=>$data['status'],
            'contact_unlocked_at'=>$data['status']==='contact_unlocked'?now():$serviceRequest->contact_unlocked_at,
        ]);
        DB::table('contact_request_status_history')->insert([
            'service_request_id'=>$serviceRequest->id,'changed_by'=>$request->user()->id,
            'status'=>$data['status'],'note'=>$data['note']??null,'created_at'=>now(),'updated_at'=>now(),
        ]);
        DB::table('notifications')->insert([
            'id'=>str()->uuid(),'type'=>'service_request_status',
            'notifiable_type'=>\App\Models\User::class,'notifiable_id'=>$request->user()->id,
            'data'=>json_encode(['service_request_id'=>$serviceRequest->id,'old_status'=>$old,'new_status'=>$data['status']]),
            'created_at'=>now(),'updated_at'=>now(),
        ]);
        $otherParticipant=$request->user()->id === $serviceRequest->customer_id
            ? $serviceRequest->provider_id
            : $serviceRequest->customer_id;
        DB::table('notifications')->insert([
            'id'=>str()->uuid(),'type'=>'service_request_status',
            'notifiable_type'=>\App\Models\User::class,'notifiable_id'=>$otherParticipant,
            'data'=>json_encode(['service_request_id'=>$serviceRequest->id,'old_status'=>$old,'new_status'=>$data['status']]),
            'created_at'=>now(),'updated_at'=>now(),
        ]);
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'service_request.status.changed',
            'auditable_type'=>ServiceRequest::class,'auditable_id'=>$serviceRequest->id,
            'old_values'=>json_encode(['status'=>$old]),'new_values'=>json_encode(['status'=>$data['status'],'note'=>$data['note']??null]),
            'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        $unlocked=$serviceRequest->contact_unlocked_at!==null && in_array($serviceRequest->status,['contact_unlocked','in_progress','completed'],true);
        if(!$unlocked) $serviceRequest->makeHidden(['location']);
        return response()->json(['data'=>$serviceRequest]);
    }
    public function index(Request $request)
    {
        $query=ServiceRequest::where(function($q) use ($request) {
            $q->where('customer_id',$request->user()->id)->orWhere('provider_id',$request->user()->id);
        })->latest()->paginate(20);
        $query->getCollection()->transform(function($item) use ($request){
            $unlocked=$item->contact_unlocked_at!==null && in_array($item->status,['contact_unlocked','in_progress','completed'],true);
            $participant=$request->user()->id === $item->customer_id || $request->user()->id === $item->provider_id;
            if(!$unlocked || !$participant){
                $item->makeHidden(['location']);
            }
            return $item;
        });
        return response()->json($query);
    }
    public function store(Request $request)
    {
        $data = $request->validate([
            'provider_id' => ['required','integer','exists:users,id'],
            'title' => ['required','string','max:150'],
            'description' => ['required','string','max:3000'],
            'preferred_at' => ['nullable','date','after:now','before:+1 year'],
            'location' => ['required','string','max:255'],
            'contact_preference' => ['required','in:chat,phone,email'],
            'consent' => ['accepted'],
        ]);
        $providerApproved=DB::table('provider_profiles')
            ->join('users','users.id','=','provider_profiles.user_id')
            ->where('provider_profiles.user_id',$data['provider_id'])
            ->where('provider_profiles.application_status','approved')
            ->where('provider_profiles.is_active',true)
            ->whereNull('provider_profiles.deleted_at')
            ->exists();
        abort_unless($providerApproved,422,'Only approved providers accept service requests');
        abort_if($data['provider_id'] === $request->user()->id,422,'You cannot send a service request to yourself');
        $duplicate=ServiceRequest::where('customer_id',$request->user()->id)
            ->where('provider_id',$data['provider_id'])
            ->whereIn('status',['pending','under_review','approved','contact_unlocked','in_progress'])
            ->exists();
        abort_if($duplicate,422,'A duplicate active request already exists');
        $serviceRequest = ServiceRequest::create([
            ...$data,
            'customer_id' => $request->user()->id,
            'status' => 'pending',
        ]);
        DB::table('notifications')->insert([
            'id'=>str()->uuid(),'type'=>'service_request_new',
            'notifiable_type'=>\App\Models\User::class,'notifiable_id'=>$data['provider_id'],
            'data'=>json_encode(['service_request_id'=>$serviceRequest->id,'title'=>$data['title']]),
            'created_at'=>now(),'updated_at'=>now(),
        ]);
        DB::table('consent_records')->insert([
            'user_id'=>$request->user()->id,'purpose'=>'service_request','version'=>'1',
            'locale'=>'en','ip_address'=>$request->ip(),'accepted_at'=>now(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data' => $serviceRequest], 201);
    }
}
