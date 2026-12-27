<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class ProviderProfile extends Model
{
    use HasFactory, SoftDeletes;
    protected $fillable = [
        'user_id','category_id','business_name','description','province','city','area','latitude','longitude',
        'service_radius_km','skills','availability_status','profile_photo_path','languages','experience_years','indicative_rate','application_status','admin_reason','is_active','approved_at','activated_at'
    ];
    protected function casts(): array
    {
        return ['approved_at'=>'datetime','activated_at'=>'datetime','is_active'=>'boolean','latitude'=>'float','longitude'=>'float','languages'=>'array'];
    }
}
