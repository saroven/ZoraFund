<?php

namespace App\Modules\Transaction\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Requests\StoreTransactionRequest;
use App\Modules\Transaction\Requests\UpdateTransactionRequest;
use App\Modules\Transaction\Resources\V1\TransactionResource;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class TransactionApiController extends BaseApiController
{
    public function __construct(
        private TransactionService $transactionService
    ) {}

    /**
     * Get paginated transactions with optional filters.
     */
    public function index(Request $request): JsonResponse
    {
        $filters = $request->only([
            'type', 'account_id', 'category_id',
            'date_from', 'date_to', 'search',
            'min_amount', 'max_amount', 'is_recurring', 'tag', 'tags',
        ]);

        $perPage = (int) $request->query('per_page', 20);
        $perPage = max(1, min(100, $perPage));

        $transactions = $this->transactionService->getPaginated($perPage, $filters, $request->user()->id);

        return $this->respondPaginated($transactions, TransactionResource::class);
    }

    /**
     * Get summary metrics for transactions.
     */
    public function summary(Request $request): JsonResponse
    {
        $filters = $request->only([
            'type', 'account_id', 'category_id',
            'date_from', 'date_to', 'is_recurring', 'tag', 'tags',
        ]);

        return $this->respondSuccess(
            $this->transactionService->getTransactionSummary($filters, $request->user()->id)
        );
    }

    /**
     * Create a new transaction (income, expense, or transfer).
     */
    public function store(StoreTransactionRequest $request): JsonResponse
    {
        if ($request->hasFile('receipt') && ! $request->user()->canUseFeature('receipt_uploads_enabled')) {
            return $this->respondForbidden('Receipt and invoice attachment is a Pro tier feature. Please upgrade your subscription.');
        }

        $transaction = $this->transactionService->create($request->validated());

        if ($request->hasFile('receipt')) {
            $transaction = $this->transactionService->attachReceipt(
                $transaction,
                $request->file('receipt'),
                $request->user()->id
            );
        }

        return $this->respondCreated(
            new TransactionResource($transaction->load(['account', 'toAccount', 'category'])),
            'Transaction recorded successfully.'
        );
    }

    /**
     * View transaction details.
     */
    public function show(Transaction $transaction): JsonResponse
    {
        Gate::authorize('view', $transaction);

        return $this->respondSuccess(
            new TransactionResource($transaction->load(['account', 'toAccount', 'category']))
        );
    }

    /**
     * Update an existing transaction and sync balances.
     */
    public function update(UpdateTransactionRequest $request, Transaction $transaction): JsonResponse
    {
        Gate::authorize('update', $transaction);

        if ($request->hasFile('receipt') && ! $request->user()->canUseFeature('receipt_uploads_enabled')) {
            return $this->respondForbidden('Receipt and invoice attachment is a Pro tier feature. Please upgrade your subscription.');
        }

        $updated = $this->transactionService->update($transaction, $request->validated());

        if ($request->hasFile('receipt')) {
            $updated = $this->transactionService->attachReceipt(
                $updated,
                $request->file('receipt'),
                $request->user()->id
            );
        }

        return $this->respondSuccess(
            new TransactionResource($updated->load(['account', 'toAccount', 'category'])),
            'Transaction updated successfully.'
        );
    }

    /**
     * Delete a transaction and reverse balance impacts.
     */
    public function destroy(Transaction $transaction): JsonResponse
    {
        Gate::authorize('delete', $transaction);

        $this->transactionService->delete($transaction);

        return $this->respondSuccess(null, 'Transaction deleted successfully.');
    }

    /**
     * Get all unique tags used across user transactions.
     */
    public function tags(Request $request): JsonResponse
    {
        return $this->respondSuccess([
            'tags' => $this->transactionService->getAllTags($request->user()->id),
        ]);
    }

    /**
     * Upload and attach a receipt file (image/PDF) to a transaction.
     */
    public function uploadReceipt(Request $request, Transaction $transaction): JsonResponse
    {
        Gate::authorize('update', $transaction);

        if (! $request->user()->canUseFeature('receipt_uploads_enabled')) {
            return $this->respondForbidden('Receipt and invoice attachment is a Pro tier feature. Please upgrade your subscription.');
        }

        $request->validate([
            'receipt' => ['required', 'file', 'mimes:jpeg,jpg,png,webp,pdf', 'max:10240'],
        ]);

        $updated = $this->transactionService->attachReceipt(
            $transaction,
            $request->file('receipt'),
            $request->user()->id
        );

        return $this->respondSuccess(
            new TransactionResource($updated->load(['account', 'toAccount', 'category'])),
            'Receipt uploaded and attached successfully.'
        );
    }

    /**
     * Delete an attached receipt from a transaction.
     */
    public function deleteReceipt(Transaction $transaction): JsonResponse
    {
        Gate::authorize('update', $transaction);

        $updated = $this->transactionService->detachReceipt($transaction);

        return $this->respondSuccess(
            new TransactionResource($updated->load(['account', 'toAccount', 'category'])),
            'Receipt removed successfully.'
        );
    }
}
