# ZoraFund Mobile — Architecture

Backend-authoritative financial product with a mobile UI. The backend
(Laravel 13 + Sanctum, `app/Modules/*`) owns money, authz, and idempotency.
Mobile owns presentation, offline queueing, and session isolation.

## Layering (mobile)

```
Screens (app/)              → coordinate state, hooks, navigation, layout
Feature hooks (src/api/hooks) → TanStack Query: fetch, mutate, invalidate
Domain (src/utils/)           → pure functions: money, validation, dates
Infrastructure                → api/client, stores, sqlite, storage
```

Rules:

- No financial math in components. Use `src/utils/currency.ts`
  (`safeAdd/safeSub/safeMul/safeDiv/safePercentOf`) and validate with
  `src/utils/moneyValidation.ts` (mirrors backend FormRequest limits).
- No server data duplicated into Zustand. Server state → TanStack Query.
  Zustand holds: auth session, offline queue, network, toasts, security.
- One API client (`src/api/client.ts`). No ad-hoc `fetch` in screens.
- One offline queue (`src/store/offlineQueueStore.ts`). The SQLite
  `outboxQueue` is deprecated — do not add callers.

## Money flow

```
decimal(12,2) DB → decimal:2 casts → JSON strings → minor-unit math
on mobile → Intl display with per-currency scale
```

Backend `LedgerService` is the single balance kernel
(`DB::transaction + lockForUpdate`). Mobile never computes balances as
truth — dashboard/summary endpoints do.

## Session boundary

`authStore.logout()` clears: offline queue, query cache (storage),
SecureStore token/user, security state, in-memory QueryClient (via
`store/sessionReset.ts` registry). Persisted cache/queue entries carry
`owner` (user id); restore hydrates only the current owner's entries.
Any new per-user store MUST register a resetter and scope its storage.

## Offline

Single outbox: `QueuedMutation { client_id, entity, action, payload,
receipt?, createdAt, retryCount }`, owner-scoped, max 100, backoff with
429 `Retry-After`, dead-letter after 10 retries. Batch sync requires
`Idempotency-Key`; money mutations mint one key per user intent
(see `account-transfer.tsx`). Receipts require connectivity — never
serialize FormData into the queue.

## Query states

Every data screen renders exactly one of LOADING / ERROR+retry /
EMPTY / SUCCESS via `src/components/ui/QueryState.tsx`. Empty must
never mean failure. Mutations invalidate their affected domains
(transactions → transactions, summary, dashboard, accounts, budgets).

## Navigation

expo-router with typed routes (`experiments.typedRoutes`). Use `replace`
for create→detail/edit transitions, `back()` only to dismiss. All modal
chrome (drag handle, top inset) comes from `ModalSheet` — screens must
not add their own top safe-area padding.
