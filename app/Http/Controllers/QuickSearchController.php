<?php

namespace App\Http\Controllers;

use App\Modules\Account\Models\Account;
use App\Modules\Debt\Models\Debt;
use App\Modules\Goal\Models\Goal;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuickSearchController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $query = trim((string) $request->get('q', ''));

        // Cap length: silently truncate (GET JSON endpoint must never 422 on typing).
        if (mb_strlen($query) > 100) {
            $query = mb_substr($query, 0, 100);
        }

        if (mb_strlen($query) < 1) {
            return response()->json([
                'accounts' => [],
                'debts' => [],
                'goals' => [],
                'transactions' => [],
            ]);
        }

        $driver = DB::connection()->getDriverName();
        $likeOp = $driver === 'pgsql' ? 'ilike' : 'like';
        // Escape LIKE wildcards (% _ \) so user input is literal.
        $escapedQuery = addcslashes($query, '%_\\');
        $wildcard = "%{$escapedQuery}%";
        $userId = auth()->id();

        // 1. Debts / Liabilities
        $debts = Debt::where('user_id', $userId)
            ->where(function ($q) use ($wildcard, $likeOp) {
                $q->where('name', $likeOp, $wildcard)
                  ->orWhere('lender_name', $likeOp, $wildcard);
            })
            ->take(4)
            ->get(['id', 'name', 'lender_name', 'type', 'current_balance', 'status']);

        // 2. Accounts
        $accounts = Account::where('user_id', $userId)
            ->where(function ($q) use ($wildcard, $likeOp) {
                $q->where('name', $likeOp, $wildcard)
                  ->orWhere('provider', $likeOp, $wildcard)
                  ->orWhere('account_number', $likeOp, $wildcard);
            })
            ->take(4)
            ->get(['id', 'name', 'provider', 'type', 'balance']);

        // 3. Goals
        $goals = Goal::where('user_id', $userId)
            ->where('name', $likeOp, $wildcard)
            ->take(3)
            ->get(['id', 'name', 'current_amount', 'target_amount', 'status']);

        // 4. Transactions
        $transactions = Transaction::where('user_id', $userId)
            ->where(function ($q) use ($wildcard, $likeOp, $query) {
                $q->where('description', $likeOp, $wildcard)
                  ->orWhere('payee', $likeOp, $wildcard)
                  ->orWhere('reference', $likeOp, $wildcard);

                if (is_numeric($query)) {
                    $q->orWhere('amount', (float) $query);
                }
            })
            ->with(['account:id,name', 'category:id,name'])
            ->orderBy('transaction_date', 'desc')
            ->take(5)
            ->get(['id', 'account_id', 'category_id', 'description', 'payee', 'amount', 'type', 'transaction_date']);

        return response()->json([
            'accounts' => $accounts,
            'debts' => $debts,
            'goals' => $goals,
            'transactions' => $transactions,
        ]);
    }
}
