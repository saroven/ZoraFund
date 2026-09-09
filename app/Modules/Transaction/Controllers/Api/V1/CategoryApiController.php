<?php

namespace App\Modules\Transaction\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Requests\StoreCategoryRequest;
use App\Modules\Transaction\Resources\V1\CategoryResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class CategoryApiController extends BaseApiController
{
    /**
     * List all categories (system categories and user-created categories).
     */
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $categories = Category::userCategories($userId)->orderBy('name')->get();

        return $this->respondSuccess([
            'categories' => CategoryResource::collection($categories),
        ]);
    }

    /**
     * Create a custom category.
     */
    public function store(StoreCategoryRequest $request): JsonResponse
    {
        Gate::authorize('create', Category::class);

        $validated = $request->validated();

        $typeMap = [
            'credit' => 'income',
            'income' => 'income',
            'debit' => 'expense',
            'expense' => 'expense',
            'transfer' => 'transfer',
        ];
        $validated['type'] = $typeMap[$validated['type']] ?? 'expense';

        $category = Category::create($validated);

        return $this->respondCreated(new CategoryResource($category), 'Category created successfully.');
    }

    /**
     * Delete a user custom category.
     */
    public function destroy(string $id): JsonResponse
    {
        $category = Category::find($id);

        if (! $category) {
            return $this->respondNotFound('Category not found.');
        }

        Gate::authorize('delete', $category);

        $category->delete();

        return $this->respondSuccess(null, 'Category deleted successfully.');
    }
}
