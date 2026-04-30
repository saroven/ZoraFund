<?php

namespace App\Modules\Insight\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Insight\Models\Insight;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class InsightController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Insights/Index', [
            'insights' => Insight::active()
                ->orderBy('is_read')
                ->orderBy('severity', 'desc')
                ->orderBy('created_at', 'desc')
                ->get(),
        ]);
    }

    public function markAsRead(Insight $insight): RedirectResponse
    {
        $insight->markAsRead();
        return back()->with('success', 'Insight marked as read.');
    }

    public function destroy(Insight $insight): RedirectResponse
    {
        $insight->delete();
        return back()->with('success', 'Insight dismissed.');
    }
}
