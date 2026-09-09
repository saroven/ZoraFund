<?php

namespace App\Modules\Admin\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Admin\Models\AdminActivityLog;
use App\Modules\Admin\Services\AdminActivityLogger;
use App\Modules\Admin\Services\SystemHealthService;
use App\Modules\Admin\Services\SystemSettingService;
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
        protected SystemSettingService $settingService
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

        $totalTransactions = Transaction::count();
        $recentUsers = User::latest()->limit(5)->get(['id', 'name', 'email', 'created_at', 'is_suspended']);

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'totalUsers' => $userStats->total ?? 0,
                'suspendedUsers' => $userStats->suspended ?? 0,
                'trashedUsers' => $userStats->trashed ?? 0,
                'totalTransactions' => $totalTransactions,
            ],
            'recentUsers' => $recentUsers,
        ]);
    }

    /**
     * Display paginated user list.
     */
    public function users(Request $request): Response
    {
        $search = trim((string) $request->query('search'));

        $users = User::withTrashed()
            ->with('roles')
            ->when(strlen($search) >= 2, function ($query) use ($search) {
                $escaped = addcslashes($search, '%_');
                $query->where(function ($q) use ($escaped) {
                    $q->where('name', 'like', "%{$escaped}%")
                        ->orWhere('email', 'like', "%{$escaped}%");
                });
            })
            ->orderBy('created_at', 'desc')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'filters' => [
                'search' => $search,
            ],
            'userPermissions' => $request->user()->getAllPermissions()->pluck('name'),
        ]);
    }

    /**
     * Display user details.
     */
    public function showUser(User $user): Response
    {
        $user->load(['roles', 'accounts', 'goals'])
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

        // Step 1: Backend soft-delete enforcement
        abort_if(! $user->trashed(), 422, 'User must be soft-deleted before permanent deletion.');

        // Step 2: Validate password field presence
        $request->validate([
            'password' => ['required', 'string'],
        ]);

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
     * Display paginated admin activity log entries.
     */
    public function logs(Request $request): Response
    {
        $search = trim((string) $request->query('search'));
        $actionFilter = $request->query('action');

        $logs = AdminActivityLog::with('adminUser')
            ->when(strlen($search) >= 2, function ($query) use ($search) {
                $escaped = addcslashes($search, '%_');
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

        $stats = [
            'totalLogs' => AdminActivityLog::count(),
            'uniqueAdmins' => AdminActivityLog::distinct('admin_user_id')->whereNotNull('admin_user_id')->count('admin_user_id'),
            'todayCount' => AdminActivityLog::whereDate('created_at', now()->toDateString())->count(),
            'userActionsCount' => AdminActivityLog::where('action', 'like', 'user.%')->count(),
        ];

        $distinctActions = AdminActivityLog::distinct()->pluck('action');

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
        $logs = AdminActivityLog::with('adminUser')
            ->whereIn('action', ['admin.settings_updated', 'admin.setting_reset'])
            ->orderBy('created_at', 'desc')
            ->limit(50)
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
