<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->throttleApi();
        // API guest ko web login route par redirect nahi, saaf 401 JSON.
        $middleware->redirectGuestsTo(fn (\Illuminate\Http\Request $request) => $request->is('api/*') ? null : '/login');
        $middleware->append(\App\Http\Middleware\SecurityHeaders::class);
        $middleware->alias(['admin.access' => \App\Http\Middleware\EnsureAdminAccess::class]);
        // Admin guard route-model binding se pehle: guest 401, non-admin 403 hamesha.
        $middleware->prependToPriorityList(
            \Illuminate\Routing\Middleware\SubstituteBindings::class,
            \App\Http\Middleware\EnsureAdminAccess::class,
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // API par guest ko hamesha saaf 401 JSON mile, login redirect/500 nahi.
        $exceptions->render(function (\Illuminate\Auth\AuthenticationException $e, \Illuminate\Http\Request $request) {
            if ($request->is('api/*')) {
                return response()->json(['message' => 'Unauthenticated.'], 401);
            }
        });
    })->create();
