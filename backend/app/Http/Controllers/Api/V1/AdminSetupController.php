<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Cache;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Validation\Rules\Password;

/**
 * First-time Super Admin setup (Round 8).
 *
 * Security: setup sirf tab allowed hai jab database mein EK BHI super_admin
 * maujood na ho. Pehla Super Admin bante hi ye endpoint hamesha ke liye
 * band ho jata hai (403). Is liye koi bahar wala baad mein is se admin
 * nahi bana sakta.
 */
class AdminSetupController extends Controller
{
    private function superAdminExists(): bool
    {
        return DB::table('role_user')
            ->join('roles', 'roles.id', '=', 'role_user.role_id')
            ->where('roles.name', 'super_admin')
            ->exists();
    }

    public function status()
    {
        return response()->json(['setup_required' => ! $this->superAdminExists()]);
    }

    public function store(Request $request)
    {
        // Serialize first-admin setup across workers. Without a shared lock,
        // simultaneous requests could both observe an empty admin table.
        try {
            return Cache::lock('service-marketplace:first-super-admin', 30)
                ->block(5, fn () => $this->createFirstAdmin($request));
        } catch (LockTimeoutException) {
            return response()->json(['message' => 'Admin setup is already in progress. Please try again shortly.'], 429);
        }
    }

    private function createFirstAdmin(Request $request)
    {
        if ($this->superAdminExists()) {
            return response()->json([
                'message' => 'Super Admin pehle se maujood hai. Setup band hai, Admin Login se login karein.',
            ], 403);
        }

        $request->merge([
            'mobile' => AuthController::normalizeMobile($request->input('mobile')),
            'email' => mb_strtolower(trim((string) $request->input('email'))),
            'username' => trim((string) $request->input('username')),
        ]);
        $data = $request->validate([
            'username' => ['required', 'string', 'min:3', 'max:50', 'regex:/^[A-Za-z0-9_.-]+$/'],
            'email' => ['required', 'email', 'max:150'],
            'mobile' => ['required', 'string', 'min:10', 'max:20'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        // Existing account username/email/mobile kisi se bhi mile to usi ko
        // Super Admin banao (duplicate-mobile crash wala masla na ho).
        $matches = [];
        $addMatch = function (?User $found, string $via) use (&$matches) {
            if ($found) $matches[$found->id][] = $via;
        };
        $addMatch(User::whereRaw('LOWER(username) = ?', [mb_strtolower($data['username'])])->first(), 'username');
        $addMatch(User::whereRaw('LOWER(email) = ?', [$data['email']])->first(), 'email');
        $mobile = $data['mobile'];
        $variants = array_unique(array_filter([
            $mobile,
            str_starts_with($mobile, '0') ? '92' . substr($mobile, 1) : null,
            str_starts_with($mobile, '0') ? '+92' . substr($mobile, 1) : null,
        ]));
        $addMatch(User::whereIn('mobile', $variants)->first(), 'mobile');

        if (count($matches) > 1) {
            return response()->json([
                'message' => 'Username, email aur mobile alag alag accounts par hain. Pehle woh accounts theek karein ya dusri details istemal karein.',
            ], 422);
        }

        $existing = $matches ? User::find(array_key_first($matches)) : null;

        $user = DB::transaction(function () use ($data, $existing, $request) {
            // Transaction ke andar dobara check: do requests ek sath aayein
            // to dusri ko setup band mile.
            if ($this->superAdminExists()) {
                abort(403, 'Super Admin pehle se maujood hai. Setup band hai.');
            }
            $roleId = DB::table('roles')->where('name', 'super_admin')->value('id');
            if (! $roleId) {
                $roleId = DB::table('roles')->insertGetId([
                    'name' => 'super_admin', 'display_name' => 'Super Admin',
                    'created_at' => now(), 'updated_at' => now(),
                ]);
            }
            $attributes = [
                'name' => $existing?->name ?: 'Super Admin',
                'username' => $data['username'],
                'email' => $data['email'],
                'mobile' => $data['mobile'],
                'password' => Hash::make($data['password']),
                'preferred_locale' => $existing?->preferred_locale ?: 'en',
                'status' => 'active',
                'mobile_verified_at' => now(),
            ];
            if ($existing) {
                $existing->forceFill($attributes)->save();
                $user = $existing->fresh();
            } else {
                $user = new User();
                $user->forceFill($attributes)->save();
            }
            DB::table('role_user')->updateOrInsert(['role_id' => $roleId, 'user_id' => $user->id]);
            DB::table('audit_logs')->insert([
                'user_id' => $user->id, 'action' => 'admin.first_time_setup',
                'auditable_type' => User::class, 'auditable_id' => $user->id,
                'ip_address' => $request->ip(), 'created_at' => now(), 'updated_at' => now(),
            ]);
            return $user;
        });

        return response()->json([
            'message' => 'Super Admin ban gaya. Ab panel khul raha hai.',
            'token' => $user->createToken('web')->plainTextToken,
            'user' => $user,
            'roles' => ['super_admin'],
        ], 201);
    }
}
