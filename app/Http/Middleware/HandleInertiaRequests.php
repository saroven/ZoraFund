<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Admin\Services\SystemSettingService;
use App\Modules\Notification\Services\ReminderService;
use App\Modules\Transaction\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\Schema;
use Inertia\Middleware;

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
                'user' => function () use ($request) {
                    $user = $request->user();
                    if (! $user) {
                        return null;
                    }

                    return array_merge(
                        $user->toArray(),
                        [
                            'has_password' => $user->hasPassword(),
                            'roles' => $user->roles->pluck('name')->toArray(),
                            'permissions' => $user->getAllPermissions()->pluck('name')->toArray(),
                        ]
                    );
                },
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
                ? Category::userCategories($request->user()->id)->get(['id', 'name', 'type', 'color', 'is_system'])
                : [],
            'customCategories' => fn () => $request->user()
                ? Category::custom($request->user()->id)->get(['id', 'name', 'type', 'color'])
                : [],
            'unreadInsightsCount' => fn () => $request->user()
                ? $request->user()->insights()->active()->unread()->count()
                : 0,
            'globalInsights' => fn () => $request->user()
                ? $request->user()->insights()->active()->orderBy('is_read')->orderBy('created_at', 'desc')->limit(15)->get()
                : [],
            'unreadNotificationsCount' => fn () => $request->user()
                ? DatabaseNotification::where('notifiable_type', User::class)
                    ->where('notifiable_id', $request->user()->id)
                    ->whereNull('read_at')->count()
                : 0,
            'upcomingDue' => function () use ($request) {
                if (! $request->user()) {
                    return [];
                }

                try {
                    return app(ReminderService::class)->upcoming(5);
                } catch (\Throwable $e) {
                    // Bell preview must never take down a page — but never fail silently either.
                    report($e);

                    return [];
                }
            },
            'system_settings' => function () {
                try {
                    if (Schema::hasTable('system_settings')) {
                        return app(SystemSettingService::class)->getPublicSettings();
                    }
                } catch (\Throwable $e) {
                    report($e);
                }

                return [];
            },
            'subscription' => function () use ($request) {
                $user = $request->user();
                if (! $user) {
                    return null;
                }

                $plan = $user->currentPlan();

                return [
                    'plan_name' => $plan?->name ?? 'Free Baseline',
                    'plan_slug' => $plan?->slug ?? 'free',
                    'entitlements' => $plan?->entitlements ?? [
                        'max_accounts' => 3,
                        'max_goals' => 3,
                        'max_budgets' => 2,
                        'ai_insights_enabled' => false,
                        'report_exports_enabled' => false,
                    ],
                ];
            },
        ];
    }
}
