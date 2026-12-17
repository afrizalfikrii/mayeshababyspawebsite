<?php

use App\Http\Middleware\CheckRole;
use App\Support\RateLimitMessage;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Trust reverse proxies only from configured trusted IPs/CIDRs (defaults to 127.0.0.1)
        $trustedProxiesRaw = function_exists('config') && app()->bound('config')
            ? (string) config('trustedproxy.proxies', env('TRUSTED_PROXIES', '127.0.0.1'))
            : (string) env('TRUSTED_PROXIES', '127.0.0.1');
        $trustedProxiesTrimmed = trim($trustedProxiesRaw);
        $trustedProxies = $trustedProxiesTrimmed === '*'
            ? '*'
            : (array_values(array_filter(array_map('trim', explode(',', $trustedProxiesTrimmed)))) ?: ['127.0.0.1']);
        $middleware->trustProxies(at: $trustedProxies);

        // Register role middleware alias
        $middleware->alias([
            'role' => CheckRole::class,
        ]);

        // Prepend CORS headers to ALL API requests
        // Using Laravel's built-in HandleCors (fruitcake/php-cors)
        $middleware->prependToGroup('api', \Illuminate\Http\Middleware\HandleCors::class);

        // Do not redirect unauthenticated API requests to a web login route
        $middleware->redirectGuestsTo(fn (Request $request) => null);

        // NOTE: statefulApi() is intentionally NOT called here.
        // We are using Bearer token authentication, NOT cookie-based SPA auth.
        // Calling statefulApi() would enable CSRF verification which breaks token-based auth.
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Force JSON responses for all /api/* requests (prevents HTML debug stack trace exposure)
        $exceptions->shouldRenderJsonWhen(function (Request $request, \Throwable $e) {
            return $request->is('api/*') || $request->expectsJson();
        });

        // Return JSON for all API 404 errors
        $exceptions->render(function (NotFoundHttpException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Endpoint atau data yang diminta tidak ditemukan.',
                    'data'    => null,
                ], 404);
            }
        });

        // Return JSON for 405 Method Not Allowed (e.g. opening POST /api/login via GET in browser)
        $exceptions->render(function (MethodNotAllowedHttpException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Metode akses HTTP tidak diizinkan untuk endpoint ini.',
                    'data'    => null,
                ], 405);
            }
        });

        // Return JSON for unauthenticated API access
        $exceptions->render(function (\Illuminate\Auth\AuthenticationException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Sesi tidak valid atau belum login. Silakan login terlebih dahulu.',
                    'data'    => null,
                ], 401);
            }
        });

        // Return Indonesian JSON message when rate limit (429) is exceeded
        $exceptions->render(function (ThrottleRequestsException $e, Request $request) {
            if ($request->is('api/*')) {
                $retryAfter = (int) ($e->getHeaders()['Retry-After'] ?? 60);
                $waitText = RateLimitMessage::formatWaitDuration($retryAfter);

                return response()->json([
                    'success' => false,
                    'message' => "Terlalu banyak percobaan. Silakan tunggu {$waitText} sebelum mencoba kembali.",
                    'data'    => null,
                ], 429);
            }
        });
    })->create();
