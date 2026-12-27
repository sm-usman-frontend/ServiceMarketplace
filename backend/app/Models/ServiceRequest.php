<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class ServiceRequest extends Model
{
    use HasFactory, SoftDeletes;
    protected $fillable = ['customer_id','provider_id','title','description','preferred_at','location','contact_preference','consent','status','contact_unlocked_at'];
}
