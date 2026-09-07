<?php

namespace App\Modules\Investment\Controllers;

use App\Exceptions\InsufficientBalanceException;
use App\Exceptions\InsufficientLotQuantityException;
use App\Exceptions\UnvoidableExecutionException;
use App\Http\Controllers\Controller;
use App\Modules\Investment\Models\BrokerageAccount;
use App\Modules\Investment\Models\IncomePayout;
use App\Modules\Investment\Models\Instrument;
use App\Modules\Investment\Models\MarketConfig;
use App\Modules\Investment\Models\PriceSnapshot;
use App\Modules\Investment\Models\TradeExecution;
use App\Modules\Investment\Requests\ImportTradesRequest;
use App\Modules\Investment\Requests\StoreBrokerageAccountRequest;
use App\Modules\Investment\Requests\StorePriceRequest;
use App\Modules\Investment\Requests\StoreTradeRequest;
use App\Modules\Investment\Requests\UpdateInstrumentRequest;
use App\Modules\Investment\Requests\UpdateMarketConfigRequest;
use App\Modules\Investment\Services\OrderService;
use App\Modules\Investment\Services\PortfolioService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class InvestmentController extends Controller
{
    public function __construct(
        private OrderService $orders,
        private PortfolioService $portfolio,
    ) {}

    public function index(): Response
    {
        Gate::authorize('viewAny', BrokerageAccount::class);

        return Inertia::render('Investments/Index', $this->portfolio->getOverview(auth()->id()));
    }

    public function show(BrokerageAccount $brokerageAccount): Response
    {
        Gate::authorize('view', $brokerageAccount);

        $data = $this->portfolio->getAccount(auth()->id(), $brokerageAccount->id);

        return Inertia::render('Investments/Show', array_merge($data, [
            'account' => $brokerageAccount,
        ]));
    }

    public function holdings(): Response
    {
        Gate::authorize('viewAny', BrokerageAccount::class);

        $userId = auth()->id();

        return Inertia::render('Investments/Holdings', [
            'holdings' => $this->portfolio->getOverview($userId)['holdings'],
            'instruments' => Instrument::where('user_id', $userId)->orderBy('symbol')->get(),
        ]);
    }

    public function trades(): Response
    {
        Gate::authorize('viewAny', BrokerageAccount::class);

        $userId = auth()->id();

        return Inertia::render('Investments/Trades', [
            'accounts' => BrokerageAccount::where('user_id', $userId)->get(),
            'liquidAccounts' => \App\Modules\Account\Models\Account::where('user_id', $userId)
                ->whereIn('type', ['bank', 'wallet', 'cash'])->get(),
            'trades' => TradeExecution::with('instrument')->where('user_id', $userId)
                ->orderByDesc('executed_at')->get(),
            'instruments' => Instrument::where('user_id', $userId)->orderBy('symbol')->get(),
            'marketConfig' => MarketConfig::forUser($userId),
        ]);
    }

    public function importPage(): Response
    {
        Gate::authorize('viewAny', BrokerageAccount::class);

        $userId = auth()->id();

        return Inertia::render('Investments/Import', [
            'accounts' => BrokerageAccount::where('user_id', $userId)->get(),
            'liquidAccounts' => \App\Modules\Account\Models\Account::where('user_id', $userId)
                ->whereIn('type', ['bank', 'wallet', 'cash'])->get(),
        ]);
    }

    public function settings(): Response
    {
        Gate::authorize('viewAny', BrokerageAccount::class);

        return Inertia::render('Investments/Settings', [
            'marketConfig' => MarketConfig::forUser(auth()->id()),
        ]);
    }

    public function storeAccount(StoreBrokerageAccountRequest $r): RedirectResponse
    {
        Gate::authorize('create', BrokerageAccount::class);

        BrokerageAccount::updateOrCreate(
            ['user_id' => auth()->id()],
            $r->validated() + ['type' => 'cash', 'is_active' => true]
        );

        return redirect()->back()->with('success', 'Brokerage identity saved.');
    }

    public function trade(StoreTradeRequest $r): RedirectResponse
    {
        Gate::authorize('create', BrokerageAccount::class);

        $d = $r->validated();
        $d['brokerage_account_id'] ??= BrokerageAccount::where('user_id', auth()->id())->value('id');
        if (! $d['brokerage_account_id']) {
            throw ValidationException::withMessages([
                'brokerage_account_id' => 'Set up your brokerage identity first.',
            ]);
        }

        $d['symbol'] = strtoupper($d['symbol']);
        Instrument::firstOrCreate(
            ['user_id' => auth()->id(), 'exchange' => $d['exchange'], 'symbol' => $d['symbol']],
            ['category' => 'B']
        );

        try {
            if ($d['side'] === 'BUY') {
                $this->orders->buy(auth()->id(), $d);
            } else {
                $this->orders->sell(auth()->id(), $d);
            }
        } catch (InsufficientBalanceException|InsufficientLotQuantityException $e) {
            throw ValidationException::withMessages(['qty' => $e->getMessage()]);
        }

        return redirect()->back()->with('success', 'Trade recorded.');
    }

    public function voidTrade(TradeExecution $trade): RedirectResponse
    {
        Gate::authorize('delete', $trade);

        try {
            $this->orders->void(auth()->id(), $trade->id);
        } catch (InsufficientBalanceException|UnvoidableExecutionException $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }

        return redirect()->back()->with('success', 'Execution voided with compensating entry.');
    }

    public function updateInstrument(UpdateInstrumentRequest $r, Instrument $instrument): RedirectResponse
    {
        Gate::authorize('update', $instrument);

        $instrument->update($r->validated());

        return redirect()->back()->with('success', 'Instrument updated.');
    }

    public function import(ImportTradesRequest $r): RedirectResponse
    {
        Gate::authorize('create', BrokerageAccount::class);

        $d = $r->validated();
        $count = 0;

        foreach ($d['rows'] as $row) {
            $row['brokerage_account_id'] = $d['brokerage_account_id'];
            $row['account_id'] = $d['account_id'];
            $row['exchange'] = $row['exchange'] ?? 'DSE';
            Instrument::firstOrCreate(
                ['user_id' => auth()->id(), 'exchange' => $row['exchange'], 'symbol' => strtoupper($row['symbol'])],
                ['category' => 'B']
            );
            try {
                if (strtoupper($row['side']) === 'BUY') {
                    $this->orders->buy(auth()->id(), $row);
                } else {
                    $this->orders->sell(auth()->id(), $row);
                }
                $count++;
            } catch (\Throwable $e) {
                continue;
            }
        }

        return redirect()->back()->with('success', "Imported {$count} rows (duplicates skipped).");
    }

    public function storePrice(StorePriceRequest $r): RedirectResponse
    {
        Gate::authorize('create', BrokerageAccount::class);

        PriceSnapshot::updateOrCreate(
            ['user_id' => auth()->id(), 'instrument_id' => $r->instrument_id, 'price_date' => $r->price_date],
            ['close' => $r->close, 'source' => 'manual']
        );

        return redirect()->back()->with('success', 'Price saved.');
    }

    public function updateConfig(UpdateMarketConfigRequest $r): RedirectResponse
    {
        Gate::authorize('create', BrokerageAccount::class);

        MarketConfig::forUser(auth()->id())->update($r->validated());

        return redirect()->back()->with('success', 'Market rates updated.');
    }

    public function export(): StreamedResponse
    {
        Gate::authorize('viewAny', BrokerageAccount::class);

        $userId = auth()->id();
        $trades = TradeExecution::where('user_id', $userId)
            ->orderBy('executed_at')->get();
        $payouts = IncomePayout::where('user_id', $userId)->get();

        return response()->streamDownload(function () use ($trades, $payouts) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['date', 'symbol_id', 'side', 'qty', 'price', 'brokerage', 'ait', 'laga', 'net']);
            foreach ($trades as $t) {
                fputcsv($out, [
                    $t->executed_at->format('Y-m-d'), $t->instrument_id, $t->side,
                    $t->qty, $t->price, $t->brokerage, $t->ait, $t->laga, $t->net_amount,
                ]);
            }
            fputcsv($out, []);
            fputcsv($out, ['payout_action', 'gross', 'tds', 'net']);
            foreach ($payouts as $p) {
                fputcsv($out, [$p->corporate_action_id, $p->gross, $p->tds, $p->net]);
            }
            fclose($out);
        }, 'investment-tax-report.csv');
    }

    public function exportTaxReportHtml(): \Illuminate\Http\Response
    {
        Gate::authorize('viewAny', BrokerageAccount::class);

        $html = app(\App\Modules\Investment\Services\PdfReportService::class)->generateTaxStatementHtml(auth()->id());

        return response($html, 200, [
            'Content-Type' => 'text/html; charset=UTF-8',
        ]);
    }
}
