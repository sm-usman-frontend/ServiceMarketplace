<?php

// Env-driven CORS. At launch set, for example:
// CORS_ALLOWED_ORIGINS=https://YOUR-DOMAIN,https://localhost,capacitor://localhost
// (https://localhost = Android Capacitor, capacitor://localhost = iOS Capacitor.)
$origins = array_values(array_filter(array_map(
    'trim',
    explode(',', (string) env('CORS_ALLOWED_ORIGINS', ''))
)));
if ($frontendUrl = env('FRONTEND_URL')) {
    $origins[] = rtrim($frontendUrl, '/');
}
if (! $origins) {
    // Local development defaults only; production must set CORS_ALLOWED_ORIGINS.
    $origins = ['http://localhost:5173', 'http://127.0.0.1:5173', 'https://localhost', 'capacitor://localhost'];
}

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => array_values(array_unique($origins)),
    'allowed_origins_patterns' => [
        '/^capacitor:\/\/localhost$/',
        '/^https:\/\/localhost$/',
    ],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => true,
];
