<?php

namespace App\Modules\Lending\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Lending\Models\Lending;
use App\Modules\Lending\Requests\RecordRepaymentRequest;
use App\Modules\Lending\Requests\StoreLendingRequest;
use App\Modules\Lending\Requests\TopUpLendingRequest;
use App\Modules\Lending\Requests\UpdateLendingRequest;
use App\Modules\Lending\Requests\WriteOffLendingRequest;
use App\Modules\Lending\Resources\V1\LendingResource;
use App\Modules\Lending\Services\LendingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class LendingApiController extends BaseApiController
{
    public function __construct(
        private LendingService $lendingService
    ) {}

    public function index(): JsonResponse
    {
        $lendings = $this->lendingService->getAll();

        return $this->respondSuccess([
            'lendings' => LendingResource::collection($lendings),
            'summary' => $this->lendingService->getSummary(),
        ]);
    }

    public function store(StoreLendingRequest $request): JsonResponse
    {
        Gate::authorize('create', Lending::class);

        $validated = $request->validated();
        $accountId = $validated['account_id'] ?? null;
        unset($validated['account_id']);

        $lending = $this->lendingService->create($validated, $accountId);

        return $this->respondCreated(new LendingResource($lending), 'Loan given recorded successfully.');
    }

    public function show(Lending $lending): JsonResponse
    {
        Gate::authorize('view', $lending);

        return $this->respondSuccess(new LendingResource($lending->load(['transactions.account', 'linkedAccount:id,name,type'])));
    }

    public function update(UpdateLendingRequest $request, Lending $lending): JsonResponse
    {
        Gate::authorize('update', $lending);

        $updated = $this->lendingService->update($lending, $request->validated());

        return $this->respondSuccess(new LendingResource($updated), 'Loan details updated successfully.');
    }

    public function destroy(Lending $lending): JsonResponse
    {
        Gate::authorize('delete', $lending);

        $this->lendingService->delete($lending);

        return $this->respondSuccess(null, 'Loan record deleted successfully.');
    }

    public function topUp(TopUpLendingRequest $request, Lending $lending): JsonResponse
    {
        Gate::authorize('update', $lending);

        $validated = $request->validated();

        $updated = $this->lendingService->topUp(
            $lending,
            (float) $validated['amount'],
            (string) $validated['account_id'],
            $validated['date'] ?? null,
            $validated['notes'] ?? null
        );

        return $this->respondSuccess(new LendingResource($updated), 'Additional amount lent and recorded.');
    }

    public function recordRepayment(RecordRepaymentRequest $request, Lending $lending): JsonResponse
    {
        Gate::authorize('update', $lending);

        $validated = $request->validated();
        $requested = (float) $validated['amount'];
        $applied = min($requested, max(0, (float) $lending->outstanding_balance));

        $updated = $this->lendingService->recordRepayment(
            $lending,
            $requested,
            (string) $validated['account_id'],
            $validated['date'] ?? null
        );

        return $this->respondSuccess([
            'lending' => new LendingResource($updated),
            'amount_received' => round($applied, 2),
        ], $applied < $requested
            ? 'Payment capped at what was still owed and recorded.'
            : 'Repayment recorded successfully.');
    }

    public function writeOff(WriteOffLendingRequest $request, Lending $lending): JsonResponse
    {
        Gate::authorize('update', $lending);

        $updated = $this->lendingService->writeOff($lending, $request->validated('reason'));

        return $this->respondSuccess(new LendingResource($updated), 'Loan marked as lost.');
    }
}
