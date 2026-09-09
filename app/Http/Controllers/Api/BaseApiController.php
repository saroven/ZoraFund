<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;

abstract class BaseApiController extends Controller
{
    use ApiResponse;

    /**
     * Get the authenticated user.
     */
    protected function currentUser(Request $request): ?User
    {
        return $request->user();
    }
}
