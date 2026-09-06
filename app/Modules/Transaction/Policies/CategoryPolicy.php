<?php

namespace App\Modules\Transaction\Policies;

use App\Models\User;
use App\Modules\Transaction\Models\Category;

class CategoryPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Category $category): bool
    {
        return $category->is_system || $user->id === $category->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, Category $category): bool
    {
        return ! $category->is_system && $user->id === $category->user_id;
    }

    public function delete(User $user, Category $category): bool
    {
        return ! $category->is_system && $user->id === $category->user_id;
    }

    public function restore(User $user, Category $category): bool
    {
        return ! $category->is_system && $user->id === $category->user_id;
    }
}
