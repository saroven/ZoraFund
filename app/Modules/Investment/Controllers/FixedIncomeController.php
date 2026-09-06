<?php

namespace App\Modules\Investment\Controllers;

use App\Exceptions\InsufficientBalanceException;
use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Investment\Models\FixedIncome;
use App\Modules\Investment\Requests\MatureFixedIncomeRequest;
use App\Modules\Investment\Requests\StoreFixedIncomeRequest;
use App\Modules\Investment\Services\FixedIncomeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class FixedIncomeController extends Controller
{
    public function __construct(private FixedIncomeService $fixedIncome) {}

    public function index(): Response
    {
        Gate::authorize('viewAny', FixedIncome::class);

        $userId = auth()->id();

        return Inertia::render('Investments/Fixed', [
            'liquidAccounts' => Account::where('user_id', $userId)
                ->whereIn('type', ['bank', 'wallet', 'cash'])->get(),
            'fixed' => FixedIncome::where('user_id', $userId)
                ->orderBy('maturity_date')->get(),
        ]);
    }

    public function store(StoreFixedIncomeRequest $r): RedirectResponse
    {
        Gate::authorize('create', FixedIncome::class);

        try {
            $this->fixedIncome->open(auth()->id(), $r->validated());
        } catch (InsufficientBalanceException $e) {
            throw ValidationException::withMessages(['principal' => $e->getMessage()]);
        }

        return redirect()->back()->with('success', 'Fixed income opened.');
    }

    public function mature(MatureFixedIncomeRequest $r, FixedIncome $fixedIncome): RedirectResponse
    {
        Gate::authorize('update', $fixedIncome);

        $d = $r->validated();
        $this->fixedIncome->mature(
            auth()->id(),
            $fixedIncome->id,
            $d['account_id'],
            (float) ($d['penalty_rate'] ?? 0)
        );

        return redirect()->back()->with('success', 'Fixed income settled to liquid account.');
    }
}
