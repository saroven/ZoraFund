<?php

namespace App\Traits;

use Illuminate\Http\JsonResponse;
use Illuminate\Pagination\LengthAwarePaginator;

trait ApiResponse
{
    /**
     * Send a standardized success JSON response.
     */
    protected function respondSuccess(
        mixed $data = null,
        ?string $message = null,
        int $status = 200,
        array $meta = []
    ): JsonResponse {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
            'meta' => array_merge([
                'timestamp' => now()->toIso8601String(),
                'version' => 'v1',
            ], $meta),
            'errors' => null,
        ], $status);
    }

    /**
     * Send a 201 Created JSON response.
     */
    protected function respondCreated(
        mixed $data = null,
        string $message = 'Resource created successfully.'
    ): JsonResponse {
        return $this->respondSuccess($data, $message, 201);
    }

    /**
     * Send a standardized error JSON response.
     */
    protected function respondError(
        string $message,
        int $status = 400,
        mixed $errors = null
    ): JsonResponse {
        return response()->json([
            'success' => false,
            'message' => $message,
            'data' => null,
            'meta' => [
                'timestamp' => now()->toIso8601String(),
                'version' => 'v1',
            ],
            'errors' => $errors,
        ], $status);
    }

    /**
     * Send a 404 Not Found JSON response.
     */
    protected function respondNotFound(string $message = 'Resource not found.'): JsonResponse
    {
        return $this->respondError($message, 404);
    }

    /**
     * Send a 403 Forbidden JSON response.
     */
    protected function respondForbidden(string $message = 'This action is unauthorized.'): JsonResponse
    {
        return $this->respondError($message, 403);
    }

    /**
     * Send a 401 Unauthorized JSON response.
     */
    protected function respondUnauthorized(string $message = 'Unauthenticated.'): JsonResponse
    {
        return $this->respondError($message, 401);
    }

    /**
     * Send a standardized paginated JSON response.
     */
    protected function respondPaginated(
        LengthAwarePaginator $paginator,
        string $resourceClass,
        ?string $message = null,
        array $extraMeta = []
    ): JsonResponse {
        $data = $resourceClass::collection($paginator->items());

        return $this->respondSuccess(
            $data,
            $message,
            200,
            array_merge([
                'pagination' => [
                    'current_page' => $paginator->currentPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'total_pages' => $paginator->lastPage(),
                    'has_more' => $paginator->hasMorePages(),
                ],
            ], $extraMeta)
        );
    }
}
