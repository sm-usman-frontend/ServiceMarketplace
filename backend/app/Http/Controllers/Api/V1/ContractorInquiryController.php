<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ContractorInquiryController extends Controller
{
    public function store(Request $request)
    {
        $data=$request->validate([
            'name'=>['required','string','max:100'],'phone'=>['required','string','max:20'],
            'email'=>['nullable','email','max:150'],'project_type'=>['required','string','max:100'],
            'location'=>['required','string','max:255'],'description'=>['required','string','max:5000'],
            'budget_range'=>['nullable','string','max:100'],'size'=>['nullable','string','max:100'],
            'timeline'=>['nullable','string','max:100'],'consent'=>['accepted'],
        ]);
        unset($data['consent']);
        $id=DB::table('contractor_inquiries')->insertGetId([
            ...$data,'customer_id'=>$request->user()?->id,'status'=>'new','created_at'=>now(),'updated_at'=>now(),
        ]);
        DB::table('consent_records')->insert([
            'user_id'=>$request->user()?->id,'purpose'=>'contractor_inquiry','version'=>'1',
            'locale'=>'en','ip_address'=>$request->ip(),'accepted_at'=>now(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>['id'=>$id,'status'=>'new']],201);
    }
    public function transition(Request $request, int $inquiry)
    {
        $isAdmin=DB::table('role_user')->join('roles','roles.id','=','role_user.role_id')
            ->where('role_user.user_id',$request->user()->id)->whereIn('roles.name',['super_admin','staff'])->exists();
        abort_unless($isAdmin,403,'Admin permission required');
        $data=$request->validate([
            'status'=>['required','in:new,reviewing,contacted,quotation_shared,assigned,in_progress,completed,cancelled,closed'],
            'assigned_to'=>['nullable','integer','exists:users,id'],
        ]);
        $record=DB::table('contractor_inquiries')->where('id',$inquiry)->first();
        abort_unless($record,404,'Contractor inquiry not found');
        if (!empty($data['assigned_to'])) {
            $assigneeOk=DB::table('users')->join('role_user','role_user.user_id','=','users.id')
                ->join('roles','roles.id','=','role_user.role_id')
                ->where('users.id',$data['assigned_to'])->where('users.status','active')
                ->whereIn('roles.name',['super_admin','staff','provider'])->exists();
            abort_unless($assigneeOk,422,'Assignee must be an active staff, admin or provider account');
        }
        DB::table('contractor_inquiries')->where('id',$inquiry)->update([
            'status'=>$data['status'],
            'assigned_to'=>array_key_exists('assigned_to',$data) && $data['assigned_to']!==null ? $data['assigned_to'] : $record->assigned_to,
            'updated_at'=>now(),
        ]);
        DB::table('audit_logs')->insert([
            'user_id'=>$request->user()->id,'action'=>'contractor.inquiry.updated','auditable_type'=>'contractor_inquiry',
            'auditable_id'=>$inquiry,'old_values'=>json_encode(['status'=>$record->status]),
            'new_values'=>json_encode($data),'ip_address'=>$request->ip(),'created_at'=>now(),'updated_at'=>now(),
        ]);
        return response()->json(['data'=>DB::table('contractor_inquiries')->where('id',$inquiry)->first()]);
    }
}
