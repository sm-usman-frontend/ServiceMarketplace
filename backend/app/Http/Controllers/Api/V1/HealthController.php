<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class HealthController extends Controller
{
    public function index()
    {
        try { DB::select('select 1'); $db='ok'; } catch (\Throwable) { $db='down'; }
        return response()->json([
            'status' => $db==='ok' ? 'ok' : 'degraded',
            'database' => $db,
            'service' => 'ServiceMarketplace API',
            'version' => 'v1',
        ]);
    }
}
