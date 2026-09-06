<?php

namespace App\Modules\Investment\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Investment\Models\BrokerageAccount;
use App\Modules\Investment\Models\CorporateAction;
use App\Modules\Investment\Models\IncomePayout;
use App\Modules\Investment\Models\Instrument;
use App\Modules\Investment\Models\IpoApplication;
use App\Modules\Investment\Requests\AllotIpoRequest;
use App\Modules\Investment\Requests\StoreCorporateActionRequest;
use App\Modules\Investment\Requests\StoreIpoRequest;
use App\Modules\Investment\Services\IpoService;
use App\Modules\Investment\Services\PayoutService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class CorporateActionController extends Controller
{
    public function __construct(
        private PayoutService $payouts,
        private IpoService $ipos,
    ) {}

    public function index(): Response
    {
        Gate::authorize('viewAny', CorporateAction::class);

        $userId = auth()->id();

        return Inertia::render('Investments/Income', [
            'accounts' => BrokerageAccount::where('user_id', $userId)->get(),
            'liquidAccounts' => Account::where('user_id', $userId)
                ->whereIn('type', ['bank', 'wallet', 'cash'])->get(),
            'instruments' => Instrument::where('user_id', $userId)
                ->orderBy('symbol')->get(),
            'actions' => CorporateAction::where('user_id', $userId)
                ->orderByDesc('record_date')->limit(50)->get(),
            'ipos' => IpoApplication::where('user_id', $userId)
                ->orderByDesc('created_at')->limit(50)->get(),
            'payouts' => IncomePayout::where('user_id', $userId)
                ->orderByDesc('created_at')->limit(50)->get(),
        ]);
    }

    public function store(StoreCorporateActionRequest $r): RedirectResponse
    {
        Gate::authorize('create', CorporateAction::class);

        $action = new CorporateAction($r->only([
            'instrument_id', 'type', 'ratio', 'cash_per_share', 'record_date',
        ]));
        $action->user_id = auth()->id();
        $action->save();

        if (in_array($r->type, ['cash_dividend'], true) && $r->account_id) {
            $this->payouts->applyCash(auth()->id(), $action->id, $r->account_id, (float) ($r->tds_rate ?? 0));
        } elseif (in_array($r->type, ['stock', 'bonus', 'split', 'right'], true) && $r->brokerage_account_id) {
            $this->payouts->applyStock(auth()->id(), $action->id, $r->brokerage_account_id);
        }

        return redirect()->back()->with('success', 'Corporate action recorded.');
    }

    public function storeIpo(StoreIpoRequest $r): RedirectResponse
    {
        Gate::authorize('create', IpoApplication::class);

        $this->ipos->apply(auth()->id(), $r->validated());

        return redirect()->back()->with('success', 'IPO application recorded.');
    }

    public function allotIpo(AllotIpoRequest $r, IpoApplication $ipo): RedirectResponse
    {
        Gate::authorize('update', $ipo);

        $d = $r->validated();
        $this->ipos->allot(auth()->id(), $ipo->id, (float) $d['qty'], (float) $d['offer_price']);

        return redirect()->back()->with('success', 'IPO allotted as new lot.');
    }

    public function refundIpo(IpoApplication $ipo): RedirectResponse
    {
        Gate::authorize('update', $ipo);

        $this->ipos->refund(auth()->id(), $ipo->id);

        return redirect()->back()->with('success', 'IPO refunded.');
    }
}
