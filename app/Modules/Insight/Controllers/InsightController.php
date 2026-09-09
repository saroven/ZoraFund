<?php

namespace App\Modules\Insight\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Insight\Models\Insight;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class InsightController extends Controller
{
    public function index(): Response
    {
        $user = auth()->user();
        $insights = $user->insights()
            ->active()
            ->orderBy('is_read')
            ->orderByRaw("CASE severity WHEN 'critical' THEN 0 WHEN 'warning' THEN 1 ELSE 2 END")
            ->orderBy('created_at', 'desc')
            ->get();

        return Inertia::render('Insights/Index', [
            'insights' => $insights,
            'aiInsightsEnabled' => $user->canUseFeature('ai_insights_enabled'),
            'summary' => [
                'total' => $insights->count(),
                'unread' => $insights->where('is_read', false)->count(),
                'critical' => $insights->where('severity', 'critical')->count(),
                'warning' => $insights->where('severity', 'warning')->count(),
                'info' => $insights->where('severity', 'info')->count(),
            ],
        ]);
    }

    public function markAsRead(Insight $insight): RedirectResponse
    {
        Gate::authorize('update', $insight);

        $insight->markAsRead();

        return back()->with('success', 'Insight marked as read.');
    }

    public function markAllAsRead(): RedirectResponse
    {
        Insight::where('user_id', auth()->id())
            ->active()
            ->unread()
            ->update(['is_read' => true]);

        return back()->with('success', 'All notifications marked as read.');
    }

    public function destroy(Insight $insight): RedirectResponse
    {
        Gate::authorize('delete', $insight);

        $insight->delete();

        return back()->with('success', 'Insight dismissed.');
    }
}
