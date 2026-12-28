<?php
namespace App\Support;
use Illuminate\Support\Facades\Storage;
class CategoryImage
{
    public static function defaultPath(string $slug): string { return '/images/categories/'.$slug.'.svg'; }
    public static function isDefault(?string $path, string $slug): bool { return !$path || $path === self::defaultPath($slug); }
    public static function url(?string $path, ?string $slug = null): ?string
    {
        if (!$path) return $slug ? self::defaultPath($slug) : null;
        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://') || str_starts_with($path, '/')) return $path;
        return '/storage/'.ltrim($path, '/');
    }
    public static function deleteUploaded(?string $path): void
    {
        if ($path && !str_starts_with($path, 'http') && !str_starts_with($path, '/')) {
            Storage::disk('public')->delete($path);
        }
    }
}
