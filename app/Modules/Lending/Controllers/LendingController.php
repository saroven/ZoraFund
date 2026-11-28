<?php

namespace App\Modules\Lending\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Contact\Services\ContactService;
use App\Modules\Lending\Models\Lending;
use App\Modules\Lending\Requests\RecordRepaymentRequest;
use App\Modules\Lending\Requests\StoreLendingRequest;
use App\Modules\Lending\Requests\TopUpLendingRequest;
use App\Modules\Lending\Requests\UpdateLendingRequest;
use App\Modules\Lending\Requests\WriteOffLendingRequest;
use App\Modules\Lending\Services\LendingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class LendingController extends Controller
{
    public function __construct(
        private LendingService $lendingService
    ) {}

    public function index(): Response
    {
        return Inertia::render('Lendings/Index', [
            'lendings' => $this->lendingService->getAll(),
            'summary' => $this->lendingService->getSummary(),
            'accounts' => Account::where('user_id', auth()->id())
                ->active()
                ->select('id', 'name', 'type', 'balance')
                ->get(),
            'contacts' => app(ContactService::class)->getSelectList(),
        ]);
    }

    public function store(StoreLendingRequest $request): RedirectResponse
    {
        Gate::authorize('create', Lending::class);

        $validated = $request->validated();
        $accountId = $validated['account_id'] ?? null;
        unset($validated['account_id']);

        $this->lendingService->create($validated, $accountId);

        return redirect()->back()
            ->with('success', 'Loan given recorded successfully.');
    }

    public function update(UpdateLendingRequest $request, Lending $lending): RedirectResponse
    {
        Gate::authorize('update', $lending);

        $this->lendingService->update($lending, $request->validated());

        return redirect()->back()
            ->with('success', 'Loan details updated successfully.');
    }

    public function destroy(Lending $lending): RedirectResponse
    {
        Gate::authorize('delete', $lending);

        $this->lendingService->delete($lending);

        return redirect()->back()
            ->with('success', 'Loan record deleted successfully.');
    }

    public function topUp(TopUpLendingRequest $request, Lending $lending): RedirectResponse
    {
        Gate::authorize('update', $lending);

        $validated = $request->validated();

        $this->lendingService->topUp(
            $lending,
            (float) $validated['amount'],
            (string) $validated['account_id'],
            $validated['date'] ?? null,
            $validated['notes'] ?? null
        );

        return redirect()->back()
            ->with('success', 'Additional amount lent and added to total.');
    }

    public function recordRepayment(RecordRepaymentRequest $request, Lending $lending): RedirectResponse
    {
        Gate::authorize('update', $lending);

        $validated = $request->validated();
        $requested = (float) $validated['amount'];
        $applied = min($requested, max(0, (float) $lending->outstanding_balance));

        $this->lendingService->recordRepayment(
            $lending,
            $requested,
            (string) $validated['account_id'],
            $validated['date'] ?? null
        );

        $message = $applied < $requested
            ? 'Payment capped at what was still owed ('.number_format($applied).') and recorded.'
            : 'Repayment recorded successfully.';

        return redirect()->back()
            ->with('success', $message);
    }

    public function writeOff(WriteOffLendingRequest $request, Lending $lending): RedirectResponse
    {
        Gate::authorize('update', $lending);

        $this->lendingService->writeOff($lending, $request->validated('reason'));

        return redirect()->back()
            ->with('success', 'Loan marked as lost.');
    }
}
