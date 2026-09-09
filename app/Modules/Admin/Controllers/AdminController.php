<?php

namespace App\Modules\Admin\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Admin\Models\AdminActivityLog;
use App\Modules\Admin\Services\AdminActivityLogger;
use App\Modules\Admin\Services\SystemHealthService;
use App\Modules\Admin\Services\SystemSettingService;
use App\Modules\Billing\Services\SubscriptionService;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AdminController extends Controller
{
    public function __construct(
        protected AdminActivityLogger $logger,
        protected SystemHealthService $healthService,
        protected SystemSettingService $settingService,
        protected SubscriptionService $subscriptionService
    ) {}

    /**
     * Display the Admin Dashboard.
     */
    public function index(): Response
    {
        $userStats = User::withTrashed()
            ->selectRaw('COUNT(*) as total')
            ->selectRaw('COUNT(CASE WHEN is_suspended = true AND deleted_at IS NULL THEN 1 END) as suspended')
            ->selectRaw('COUNT(CASE WHEN deleted_at IS NOT NULL THEN 1 END) as trashed')
            ->first();

        $totalTransactions = Transaction::withoutGlobalScopes()->count();
        $recentUsers = User::latest()->limit(5)->get(['id', 'name', 'email', 'created_at', 'is_suspended']);

        $revenue = $this->subscriptionService->getFinancialMetrics();

        $pendingJobs = 0;
        $failedJobs = 0;
        try {
            if (\Illuminate\Support\Facades\Schema::hasTable('jobs')) {
                $pendingJobs = DB::table('jobs')->count();
            }
            if (\Illuminate\Support\Facades\Schema::hasTable('failed_jobs')) {
                $failedJobs = DB::table('failed_jobs')->count();
            }
        } catch (\Throwable $e) {
            report($e);
        }

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'totalUsers' => $userStats->total ?? 0,
                'suspendedUsers' => $userStats->suspended ?? 0,
                'trashedUsers' => $userStats->trashed ?? 0,
                'totalTransactions' => $totalTransactions,
            ],
            'recentUsers' => $recentUsers,
            'ops' => [
                'mrr' => $revenue['mrr'] ?? 0.0,
                'activeSubscribers' => $revenue['active_subscribers_count'] ?? 0,
                'churnRate' => $revenue['churn_rate'] ?? 0.0,
                'pendingJobs' => $pendingJobs,
                'failedJobs' => $failedJobs,
                'systemStatus' => $this->settingService->get('system_status', 'operational'),
            ],
        ]);
    }

    /**
     * Display paginated user list.
     */
    public function users(Request $request): Response
    {
        $search = trim((string) $request->query('search'));
        $status = $request->query('status');

        $users = User::withTrashed()
            ->with('roles')
            ->when(strlen($search) >= 2, function ($query) use ($search) {
                $escaped = addcslashes($search, '%_\\');
                $query->where(function ($q) use ($escaped) {
                    $q->where('name', 'like', "%{$escaped}%")
                        ->orWhere('email', 'like', "%{$escaped}%");
                });
            })
            ->when($status === 'active', fn ($q) => $q->whereNull('deleted_at')->where('is_suspended', false))
            ->when($status === 'suspended', fn ($q) => $q->whereNull('deleted_at')->where('is_suspended', true))
            ->when($status === 'trashed', fn ($q) => $q->whereNotNull('deleted_at'))
            ->orderBy('created_at', 'desc')
            ->paginate(15)
            ->withQueryString();

        $summary = [
            'total' => User::withTrashed()->count(),
            'active' => User::whereNull('deleted_at')->where('is_suspended', false)->count(),
            'suspended' => User::whereNull('deleted_at')->where('is_suspended', true)->count(),
            'softDeleted' => User::onlyTrashed()->count(),
        ];

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
            'summary' => $summary,
            'userPermissions' => $request->user()->getAllPermissions()->pluck('name'),
        ]);
    }

    /**
     * Display user details.
     */
    public function showUser(User $user): Response
    {
        // Only roles + counts: the view renders aggregates, not relations.
        $user->load(['roles'])
            ->loadCount(['transactions', 'accounts', 'goals']);

        return Inertia::render('Admin/Users/Show', [
            'user' => $user,
        ]);
    }

    /**
     * Toggle user suspension state.
     */
    public function suspend(Request $request, User $user): RedirectResponse
    {
        abort_if($user->trashed(), 422, 'Cannot suspend a deleted user.');
        abort_if($user->id === $request->user()->id, 403, 'You cannot suspend your own account.');
        $this->guardAgainstAdminTarget($request, $user);

        $user->is_suspended = ! $user->is_suspended;
        $user->save();

        if ($user->is_suspended) {
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        $action = $user->is_suspended ? 'user.suspend' : 'user.unsuspend';
        $this->logger->log($request, $action, User::class, $user->id, [
            'is_suspended' => $user->is_suspended,
        ]);

        return back()->with('success', $user->is_suspended ? 'User suspended successfully.' : 'User unsuspended successfully.');
    }

    /**
     * Soft delete a user record.
     */
    public function destroy(Request $request, User $user): RedirectResponse
    {
        abort_if($user->id === $request->user()->id, 403, 'You cannot delete your own account.');
        $this->guardAgainstAdminTarget($request, $user);

        $user->delete();

        $this->logger->log($request, 'user.soft_delete', User::class, $user->id);

        return back()->with('success', 'User soft-deleted successfully.');
    }

    /**
     * Permanently force delete a user record.
     */
    public function forceDelete(Request $request, User $user): RedirectResponse
    {
        abort_if($user->id === $request->user()->id, 403, 'You cannot delete your own account.');
        $this->guardAgainstAdminTarget($request, $user);

        // Step 1: Backend soft-delete enforcement
        abort_if(! $user->trashed(), 422, 'User must be soft-deleted before permanent deletion.');

        // Step 2: Validate password + target-email confirmation
        $request->validate([
            'password' => ['required', 'string'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255'],
        ]);

        if (strtolower($request->input('email')) !== strtolower($user->email)) {
            throw ValidationException::withMessages([
                'email' => ['The confirmation email does not match the target user.'],
            ]);
        }

        // Step 3: Validate password against acting admin
        if (! Hash::check($request->password, $request->user()->password)) {
            throw ValidationException::withMessages([
                'password' => ['The provided password does not match our records.'],
            ]);
        }

        // Step 4: Execute permanent delete
        $userId = $user->id;
        $user->forceDelete();

        // Step 5: Log action
        $this->logger->log($request, 'user.force_delete', User::class, $userId);

        return redirect()->route('admin.users.index')->with('success', 'User permanently deleted.');
    }

    /**
     * Distinct log actions as a plain array. Only arrays are ever cached,
     * and any stale non-array entry is discarded and recomputed, so the
     * frontend always receives a shape it can `.map()` over.
     */
    protected function cachedDistinctActions(): array
    {
        $cached = \Illuminate\Support\Facades\Cache::get('admin.logs.actions');
        if (is_array($cached)) {
            return array_values($cached);
        }

        $fresh = AdminActivityLog::select('action')
            ->distinct()
            ->orderBy('action')
            ->pluck('action')
            ->values()
            ->all();

        \Illuminate\Support\Facades\Cache::put('admin.logs.actions', $fresh, 300);

        return $fresh;
    }

    /**
     * Prevent non-superadmins from acting on panel users, and prevent
     * anyone from acting on another superadmin (avoids lockout / escalation).
     */
    protected function guardAgainstAdminTarget(Request $request, User $target): void
    {
        if (! $target->can('view-admin-panel')) {
            return;
        }

        // Target is an admin/support user: only superadmins may proceed,
        // and never against another superadmin account.
        abort_unless($request->user()->hasRole('superadmin'), 403, 'Only superadmins can manage admin accounts.');
        abort_if($target->hasRole('superadmin'), 403, 'Superadmin accounts cannot be suspended or deleted from the panel.');
    }

    /**
     * Display paginated admin activity log entries.
     */
    public function logs(Request $request): Response
    {
        $search = trim((string) $request->query('search'));
        $actionFilter = $request->query('action');

        $logs = AdminActivityLog::with('adminUser')
            ->when(strlen($search) >= 2, function ($query) use ($search) {
                $escaped = addcslashes($search, '%_\\');
                $query->where(function ($q) use ($escaped) {
                    $q->where('action', 'like', "%{$escaped}%")
                        ->orWhere('ip_address', 'like', "%{$escaped}%")
                        ->orWhere('target_id', 'like', "%{$escaped}%")
                        ->orWhereHas('adminUser', function ($uq) use ($escaped) {
                            $uq->where('email', 'like', "%{$escaped}%")
                                ->orWhere('name', 'like', "%{$escaped}%");
                        });
                });
            })
            ->when($actionFilter, function ($query, $action) {
                $query->where('action', $action);
            })
            ->orderBy('created_at', 'desc')
            ->paginate(20)
            ->withQueryString();

        $stats = \Illuminate\Support\Facades\Cache::remember('admin.logs.stats', 60, fn () => [
            'totalLogs' => AdminActivityLog::count(),
            'uniqueAdmins' => AdminActivityLog::whereNotNull('admin_user_id')->distinct()->count('admin_user_id'),
            'todayCount' => AdminActivityLog::whereDate('created_at', now()->toDateString())->count(),
            'userActionsCount' => AdminActivityLog::where('action', 'like', 'user.%')->count(),
        ]);

        $distinctActions = $this->cachedDistinctActions();

        return Inertia::render('Admin/Logs/Index', [
            'logs' => $logs,
            'stats' => $stats,
            'distinctActions' => $distinctActions,
            'filters' => [
                'search' => $search,
                'action' => $actionFilter,
            ],
        ]);
    }

    /**
     * Display real-time system health and infrastructure telemetry.
     */
    public function health(Request $request): Response
    {
        $telemetry = $this->healthService->getSystemHealthData();

        // Version + sizing details are useful for debugging but aid
        // fingerprinting — only superadmins see exact values.
        if (! $request->user()->hasRole('superadmin')) {
            $telemetry['runtime']['phpVersion'] = 'Restricted';
            $telemetry['runtime']['laravelVersion'] = 'Restricted';
            $telemetry['database']['dbSize'] = 'Restricted';
        }

        return Inertia::render('Admin/Health/Index', [
            'telemetry' => $telemetry,
        ]);
    }

    /**
     * Display System Settings Hub.
     */
    public function settings(Request $request): Response
    {
        return Inertia::render('Admin/Settings/Index', [
            'groupedSettings' => $this->settingService->getGroupedSettings(),
        ]);
    }

    /**
     * Update system settings batch.
     */
    public function updateSettings(Request $request): RedirectResponse
    {
        $input = $request->except(['_token', '_method']);

        try {
            $changed = $this->settingService->updateSettings($input, $request);

            $count = count($changed);
            $message = $count > 0 ? "Successfully updated {$count} system setting(s)." : 'No settings were changed.';

            return back()->with('success', $message);
        } catch (ValidationException $e) {
            throw $e;
        }
    }

    /**
     * Reset a setting back to factory default.
     */
    public function resetSetting(Request $request, string $key): RedirectResponse
    {
        $reset = $this->settingService->resetSetting($key, $request);

        if ($reset) {
            return back()->with('success', "Setting '{$key}' reset to factory default.");
        }

        return back()->with('error', "Setting '{$key}' could not be found.");
    }

    /**
     * Get revision audit history for a specific setting key.
     */
    public function settingHistory(Request $request, string $key): JsonResponse
    {
        $likeKey = addcslashes($key, '%_\\');

        $logs = AdminActivityLog::with('adminUser')
            ->whereIn('action', ['admin.settings_updated', 'admin.setting_reset'])
            // DB-level pre-filter so the correct rows survive the limit.
            ->where('details', 'like', "%{$likeKey}%")
            ->orderBy('created_at', 'desc')
            ->limit(200)
            ->get()
            ->filter(function ($log) use ($key) {
                $details = $log->details;
                if (! is_array($details)) {
                    return false;
                }

                if (isset($details['key']) && $details['key'] === $key) {
                    return true;
                }

                if (isset($details['updated_keys']) && is_array($details['updated_keys']) && in_array($key, $details['updated_keys'])) {
                    return true;
                }

                return false;
            })
            ->values()
            ->take(15);

        return response()->json([
            'key' => $key,
            'history' => $logs,
        ]);
    }
}
