<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use App\Support\CategoryImage;

class DashboardController extends Controller
{
    /** Fully dynamic dashboard: sirf logged-in user ka apna asal data. */
    public function me(Request $request)
    {
        $user = $request->user();
        $roles = AuthController::rolesOf($user->id);
        $profile = DB::table('provider_profiles')->where('user_id', $user->id)->whereNull('deleted_at')->first();

        $isProvider = $profile !== null;
        $requestQuery = DB::table('service_requests')
            ->where($isProvider ? 'provider_id' : 'customer_id', $user->id);
        $statusCounts = (clone $requestQuery)
            ->select('status', DB::raw('COUNT(*) as total'))
            ->groupBy('status')->pluck('total', 'status');

        $recentRequests = (clone $requestQuery)
            ->leftJoin('users as customer', 'customer.id', '=', 'service_requests.customer_id')
            ->leftJoin('users as provider_user', 'provider_user.id', '=', 'service_requests.provider_id')
            ->orderByDesc('service_requests.created_at')
            ->limit(10)
            ->get([
                'service_requests.id', 'service_requests.title', 'service_requests.description',
                'service_requests.status', 'service_requests.location', 'service_requests.preferred_at',
                'service_requests.contact_unlocked_at', 'service_requests.created_at',
                'customer.name as customer_name', 'provider_user.name as provider_name',
            ])
            ->map(function ($item) {
                // Privacy: location/contact sirf contact_unlocked workflow mein.
                if (!($item->contact_unlocked_at && in_array($item->status,['contact_unlocked','in_progress','completed'],true))) {
                    $item->location = null;
                }
                return $item;
            });

        $reviews = collect();
        $ratingAverage = null;
        if ($isProvider) {
            $reviews = DB::table('reviews')
                ->leftJoin('users as customer', 'customer.id', '=', 'reviews.customer_id')
                ->where('reviews.provider_id', $user->id)
                ->orderByDesc('reviews.created_at')->limit(10)
                ->get(['reviews.id','reviews.rating','reviews.comment','reviews.provider_response','reviews.created_at','customer.name as customer_name']);
            $ratingAverage = DB::table('reviews')->where('provider_id', $user->id)->where('moderation_status','approved')->whereNull('deleted_at')->avg('rating');
        } else {
            $reviews = DB::table('reviews')
                ->leftJoin('users as provider_user', 'provider_user.id', '=', 'reviews.provider_id')
                ->where('reviews.customer_id', $user->id)
                ->orderByDesc('reviews.created_at')->limit(10)
                ->get(['reviews.id','reviews.rating','reviews.comment','reviews.provider_response','reviews.created_at','provider_user.name as provider_name']);
        }

        $notifications = DB::table('notifications')
            ->where('notifiable_type', \App\Models\User::class)
            ->where('notifiable_id', $user->id)
            ->orderByDesc('created_at')->limit(5)->get()
            ->map(fn ($n) => [
                'id' => $n->id, 'type' => $n->type,
                'data' => json_decode($n->data, true),
                'read_at' => $n->read_at, 'created_at' => $n->created_at,
            ]);
        $unread = DB::table('notifications')
            ->where('notifiable_type', \App\Models\User::class)
            ->where('notifiable_id', $user->id)->whereNull('read_at')->count();

        $providerData = null;
        if ($isProvider) {
            $skills = DB::table('provider_skills')->where('provider_profile_id', $profile->id)->pluck('name')->all();
            $category = DB::table('categories')->where('id', $profile->category_id)->first(['id','name','slug','image_path']);
            if ($category) $category->image_url = CategoryImage::url($category->image_path ?? null, $category->slug);
            $fields = [
                !empty($profile->business_name), !empty($profile->description),
                !empty($profile->category_id), count($skills) > 0,
                !empty($profile->city), !empty($profile->area),
                !empty($profile->experience_years), !empty($profile->profile_photo_path ?? null),
            ];
            $completeness = (int) round(count(array_filter($fields)) / count($fields) * 100);
            $providerData = [
                'id' => $profile->id,
                'business_name' => $profile->business_name,
                'description' => $profile->description,
                'category' => $category,
                'category_id' => $profile->category_id,
                'skills' => $skills,
                'province' => $profile->province, 'city' => $profile->city, 'area' => $profile->area,
                'experience_years' => $profile->experience_years,
                'indicative_rate' => $profile->indicative_rate,
                'application_status' => $profile->application_status,
                'admin_reason' => $profile->admin_reason ?? null,
                'is_active' => (bool) $profile->is_active,
                'availability_status' => $profile->availability_status ?? 'available',
                'profile_photo_url' => !empty($profile->profile_photo_path ?? null)
                    ? Storage::disk('public')->url($profile->profile_photo_path) : null,
                'profile_completeness' => $completeness,
            ];
        }

        return response()->json(['data' => [
            'user' => ['id' => $user->id, 'name' => $user->name, 'username' => $user->username ?? null],
            'roles' => $roles,
            'is_provider' => $isProvider,
            'provider' => $providerData,
            'stats' => [
                'total_requests' => (int) $statusCounts->sum(),
                'pending' => (int) (($statusCounts['pending'] ?? 0) + ($statusCounts['under_review'] ?? 0)),
                'accepted' => (int) (($statusCounts['approved'] ?? 0) + ($statusCounts['contact_unlocked'] ?? 0)),
                'in_progress' => (int) ($statusCounts['in_progress'] ?? 0),
                'completed' => (int) ($statusCounts['completed'] ?? 0),
                'cancelled' => (int) (($statusCounts['cancelled'] ?? 0) + ($statusCounts['rejected'] ?? 0)),
                'reviews_count' => $isProvider
                    ? DB::table('reviews')->where('provider_id', $user->id)->where('moderation_status','approved')->whereNull('deleted_at')->count()
                    : DB::table('reviews')->where('customer_id', $user->id)->whereNull('deleted_at')->count(),
                'rating_average' => $ratingAverage !== null ? round((float) $ratingAverage, 1) : null,
                'unread_notifications' => $unread,
            ],
            'recent_requests' => $recentRequests,
            'reviews' => $reviews,
            'notifications' => $notifications,
        ]]);
    }

    /** Provider profile photo: safe image upload, sirf apni profile. */
    public function uploadPhoto(Request $request)
    {
        $profile = DB::table('provider_profiles')->where('user_id', $request->user()->id)->whereNull('deleted_at')->first();
        abort_unless($profile, 403, 'A provider profile is required');
        $request->validate([
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);
        $path = $request->file('photo')->store('provider-photos/' . $profile->id, 'public');
        if (!empty($profile->profile_photo_path ?? null)) {
            Storage::disk('public')->delete($profile->profile_photo_path);
        }
        DB::table('provider_profiles')->where('id', $profile->id)
            ->update(['profile_photo_path' => $path, 'updated_at' => now()]);
        return response()->json(['data' => [
            'profile_photo_url' => Storage::disk('public')->url($path),
        ]]);
    }
}
