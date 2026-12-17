<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => (static function (): array {
        $origins = array_values(array_filter(
            array_map('trim', explode(',', (string) env('FRONTEND_URL', 'https://mayeshababyspa.my.id'))),
            fn (string $origin): bool => $origin !== '' && $origin !== '*'
        ));

        return $origins !== [] ? $origins : ['https://mayeshababyspa.my.id'];
    })(),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    // Set to false because we are using Bearer token auth, NOT cookie-based auth.
    // Setting this to true would require CSRF handling on the frontend.
    'supports_credentials' => false,

];
