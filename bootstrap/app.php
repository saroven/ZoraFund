<?php

use App\Http\Middleware\CheckMaintenanceMode;
use App\Http\Middleware\CheckSuspended;
use App\Http\Middleware\EnsureApiEmailIsVerified;
use App\Http\Middleware\EnsureIdempotency;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Middleware\PermissionMiddleware;
use Spatie\Permission\Middleware\RoleMiddleware;
use Spatie\Permission\Middleware\RoleOrPermissionMiddleware;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            CheckMaintenanceMode::class,
            CheckSuspended::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        $middleware->api(append: [
            CheckMaintenanceMode::class,
            CheckSuspended::class,
        ]);

        $middleware->alias([
            'role' => RoleMiddleware::class,
            'permission' => PermissionMiddleware::class,
            'role_or_permission' => RoleOrPermissionMiddleware::class,
            'idempotent' => EnsureIdempotency::class,
            'verified.api' => EnsureApiEmailIsVerified::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (ValidationException $e, Request $request) {
            if ($request->is('api/v1/*') || $request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'The given data was invalid.',
                    'data' => null,
                    'meta' => [
                        'timestamp' => now()->toIso8601String(),
                        'version' => 'v1',
                    ],
                    'errors' => $e->errors(),
                ], 422);
            }
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->is('api/v1/*') || $request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthenticated.',
                    'data' => null,
                    'meta' => [
                        'timestamp' => now()->toIso8601String(),
                        'version' => 'v1',
                    ],
                    'errors' => null,
                ], 401);
            }
        });

        $exceptions->render(function (AuthorizationException|AccessDeniedHttpException $e, Request $request) {
            if ($request->is('api/v1/*') || $request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => $e->getMessage() ?: 'This action is unauthorized.',
                    'data' => null,
                    'meta' => [
                        'timestamp' => now()->toIso8601String(),
                        'version' => 'v1',
                    ],
                    'errors' => null,
                ], 403);
            }
        });

        $exceptions->render(function (ThrottleRequestsException $e, Request $request) {
            if ($request->is('api/v1/*') || $request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Too many requests. Please slow down and try again later.',
                    'data' => null,
                    'meta' => [
                        'timestamp' => now()->toIso8601String(),
                        'version' => 'v1',
                        'retry_after' => $e->getHeaders()['Retry-After'] ?? null,
                    ],
                    'errors' => null,
                ], 429, $e->getHeaders());
            }
        });

        $exceptions->render(function (ModelNotFoundException|NotFoundHttpException $e, Request $request) {
            if ($request->is('api/v1/*') || $request->expectsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'The requested resource was not found.',
                    'data' => null,
                    'meta' => [
                        'timestamp' => now()->toIso8601String(),
                        'version' => 'v1',
                    ],
                    'errors' => null,
                ], 404);
            }
        });

        $exceptions->render(function (Throwable $e, Request $request) {
            if ($request->is('api/v1/*') || $request->is('api/*') || $request->expectsJson()) {
                if (
                    $e instanceof ValidationException ||
                    $e instanceof AuthenticationException ||
                    $e instanceof AuthorizationException ||
                    $e instanceof AccessDeniedHttpException ||
                    $e instanceof ThrottleRequestsException ||
                    $e instanceof ModelNotFoundException ||
                    $e instanceof NotFoundHttpException
                ) {
                    return null;
                }

                Log::error('API Error: '.$e->getMessage(), [
                    'exception' => $e,
                    'url' => $request->fullUrl(),
                ]);

                return new JsonResponse([
                    'success' => false,
                    'message' => config('app.debug') ? $e->getMessage() : 'An internal server error occurred.',
                    'data' => null,
                    'meta' => [
                        'timestamp' => now()->toIso8601String(),
                        'version' => 'v1',
                    ],
                    'errors' => config('app.debug') ? ['details' => $e->getMessage()] : null,
                ], 500);
            }
        });
    })->create();
