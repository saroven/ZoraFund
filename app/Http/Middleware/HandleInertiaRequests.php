<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;
use App\Modules\Account\Models\Account;
use App\Modules\Insight\Models\Insight;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user() ? array_merge($request->user()->toArray(), [
                    'is_pro' => $request->user()->isPro(),
                    'has_investments' => $request->user()->hasFeature('investments'),
                ]) : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'info' => fn () => $request->session()->get('info'),
            ],
            'accounts' => fn () => $request->user()
                ? Account::active()->select('id', 'name', 'type', 'balance')->get()
                : [],
            'categories' => fn () => $request->user()
                ? \App\Modules\Transaction\Models\Category::userCategories($request->user()->id)->get(['id', 'name', 'type', 'color', 'is_system'])
                : [],
            'customCategories' => fn () => $request->user()
                ? \App\Modules\Transaction\Models\Category::custom($request->user()->id)->get(['id', 'name', 'type', 'color'])
                : [],
            'unreadInsightsCount' => fn () => $request->user()
                ? Insight::active()->unread()->count()
                : 0,
            'globalInsights' => fn () => $request->user()
                ? Insight::active()->orderBy('is_read')->orderBy('created_at', 'desc')->limit(15)->get()
                : [],
        ];
    }
}
