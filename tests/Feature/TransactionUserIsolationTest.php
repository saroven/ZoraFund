<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Transaction reads must never leak across users.
 */
class TransactionUserIsolationTest extends TestCase
{
    use RefreshDatabase;

    private function makeDebit(User $user, string $date, float $amount): void
    {
        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Probe Checking',
            'type' => 'bank',
            'balance' => 50000,
            'initial_balance' => 50000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        Transaction::create([
            'user_id' => $user->id,
            'account_id' => $account->id,
            'type' => 'debit',
            'amount' => $amount,
            'description' => 'Isolation probe',
            'transaction_date' => $date,
        ]);
    }

    public function test_dashboard_reads_only_return_own_transactions(): void
    {
        $mine = User::factory()->create();
        $theirs = User::factory()->create();
        $september = now()->format('Y-m-').'10';

        $this->makeDebit($mine, $september, 1000);
        $this->makeDebit($theirs, $september, 99999);

        $service = app(TransactionService::class);

        $totals = $service->getMonthlyTotals(null, null, $mine->id);
        $this->assertEquals(1000, $totals['expense']);

        $breakdown = $service->getCategoryBreakdown(null, null, $mine->id);
        $this->assertEquals(1000, $breakdown->sum('total'));

        $recent = $service->getRecent(10, $mine->id);
        $this->assertCount(1, $recent);

        $trend = $service->getMonthlyTrend(1, null, null, $mine->id);
        $this->assertEquals(1000, $trend->first()['expense']);

        $paginated = $service->getPaginated(10, [], $mine->id);
        $this->assertEquals(1, $paginated->total());

        $summary = $service->getTransactionSummary([], $mine->id);
        $this->assertEquals(1000, $summary['outflow']);
    }
}
