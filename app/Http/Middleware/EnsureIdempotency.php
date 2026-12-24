<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

/**
 * Ensures financial mutations are idempotent to protect mobile clients from network retries.
 */
class EnsureIdempotency
{
    /**
     * Cache duration in seconds (24 hours).
     */
    protected const TTL = 86400;

    public function handle(Request $request, Closure $next): Response
    {
        // Only apply to state-mutating HTTP methods
        if (! in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE'])) {
            return $next($request);
        }

        $idempotencyKey = $request->header('Idempotency-Key') ?? $request->header('X-Idempotency-Key');

        // If client did not supply an idempotency key, proceed normally
        if (empty($idempotencyKey)) {
            return $next($request);
        }

        if (strlen($idempotencyKey) > 128) {
            return response()->json([
                'success' => false,
                'message' => 'Idempotency-Key exceeds maximum length of 128 characters.',
                'data' => null,
                'meta' => [
                    'timestamp' => now()->toIso8601String(),
                    'version' => 'v1',
                ],
                'errors' => null,
            ], 422);
        }

        $userId = $request->user()?->id ?? 'guest';
        $cacheKey = 'idempotency:'.hash('sha256', "{$userId}|{$request->method()}|{$request->path()}|{$idempotencyKey}");
        $payloadHash = hash('sha256', (string) $request->getContent());

        // Atomically acquire the processing lock so concurrent requests cannot race
        if (! Cache::add($cacheKey, ['state' => 'processing', 'payload_hash' => $payloadHash], 60)) {
            $cached = Cache::get($cacheKey);

            if (is_array($cached) && ($cached['payload_hash'] ?? null) !== $payloadHash) {
                return response()->json([
                    'success' => false,
                    'message' => 'Idempotency-Key cannot be reused with a different request payload.',
                    'data' => null,
                    'meta' => [
                        'timestamp' => now()->toIso8601String(),
                        'version' => 'v1',
                    ],
                    'errors' => null,
                ], 422);
            }

            if (! is_array($cached) || ($cached['state'] ?? null) === 'processing') {
                return response()->json([
                    'success' => false,
                    'message' => 'A request with this Idempotency-Key is currently being processed. Please wait.',
                    'data' => null,
                    'meta' => [
                        'timestamp' => now()->toIso8601String(),
                        'version' => 'v1',
                    ],
                    'errors' => null,
                ], 409);
            }

            // Return cached response directly
            return response()->json(
                $cached['body'],
                $cached['status'],
                array_merge($cached['headers'] ?? [], ['X-Cache-Lookup' => 'HIT-IDEMPOTENT'])
            );
        }

        try {
            /** @var Response $response */
            $response = $next($request);

            // Only cache successful or client-error responses, avoid caching server 5xx errors
            if ($response instanceof JsonResponse && $response->getStatusCode() < 500) {
                Cache::put($cacheKey, [
                    'state' => 'completed',
                    'payload_hash' => $payloadHash,
                    'status' => $response->getStatusCode(),
                    'headers' => [
                        'Content-Type' => 'application/json',
                    ],
                    'body' => json_decode($response->getContent(), true),
                ], self::TTL);
            } else {
                Cache::forget($cacheKey);
            }

            return $response;
        } catch (\Throwable $e) {
            Cache::forget($cacheKey);
            throw $e;
        }
    }
}
