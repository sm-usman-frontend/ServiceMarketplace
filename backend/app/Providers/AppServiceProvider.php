<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use App\Contracts\{EmailNotificationAdapter, SmsNotificationAdapter};
use App\Services\{LocalLogEmailAdapter, LocalLogSmsAdapter};

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(EmailNotificationAdapter::class, LocalLogEmailAdapter::class);
        $this->app->bind(SmsNotificationAdapter::class, LocalLogSmsAdapter::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(300)->by($request->user()?->id ?: $request->ip());
        });
    }
}
