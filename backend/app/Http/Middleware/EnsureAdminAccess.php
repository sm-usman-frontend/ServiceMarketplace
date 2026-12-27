<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

/**
 * Round 5: tamam /admin API endpoints sirf super_admin/staff ke liye.
 * Ye middleware route-model binding se pehle chalta hai taake guest ko
 * hamesha 401 aur customer/provider ko hamesha 403 mile, 404 ki surat
 * mein bhi koi data ya maloomat leak na ho.
 */
class EnsureAdminAccess
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }
        $isAdmin = DB::table('role_user')->join('roles', 'roles.id', '=', 'role_user.role_id')
            ->where('role_user.user_id', $user->id)
            ->whereIn('roles.name', ['super_admin', 'staff'])->exists();
        if (! $isAdmin) {
            return response()->json(['message' => 'Admin permission required'], 403);
        }
        return $next($request);
    }
}
