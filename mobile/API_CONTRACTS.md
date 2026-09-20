# ZoraFund — API Contracts (mobile-relevant)

Envelope: `{ success, message, data, meta{timestamp,version}, errors }`.
Paginated: `meta.pagination{current_page,per_page,total,total_pages,has_more}`.
Auth: Sanctum Bearer, 30-day tokens. Throttles: `api` 60/min authed,
`api.auth` 5/min, `api.mutations` 30/min, `api.heavy` 15/min.

## Pagination status

| Endpoint | Contract |
|----------|----------|
| `GET /transactions` | Paginated (`per_page`, default 20). Mobile uses infinite query. |
| accounts / goals / debts / recurring / budgets | Full lists (no paging). Mobile must not silently truncate — show all returned or explicit limits. |
| notifications | Raw `paginate(20)` (non-envelope). Needs envelope migration. |

## Mutations

- `POST/PUT/PATCH/DELETE` accept `Idempotency-Key` (middleware replays
  cached `<500` responses for 24h; `processing` → 409). Mobile mints one
  UUID per user intent for transfers/creates.
- Transfers: `type=transfer` requires `to_account_id ≠ account_id`,
  owner-scoped `exists` rules. Cross-currency 1:1 preview on mobile is
  a preview only — server owns balances.
- Batch sync (`POST /v1/sync/batch`, requires key): entities
  `transaction|account|category|budget|goal`. Debt/recurring offline are
  NOT supported by this contract — extending it is a backend change
  (SyncService + OpenAPI + mobile `batchSync.ts` union together).
- Receipts: multipart upload keyed to server id, no idempotency key —
  upload only after the owning mutation succeeds; never requeue the
  mutation because its receipt failed.

## Ownership

`BelongsToUser` global scope + Policies + `Gate::authorize` on every
resource controller. `user_id` is never fillable. Mobile must still
scope dropdowns/pickers to the current user's data (no cross-user IDs).

## Changing a contract

Update together: backend OpenAPI spec (`OpenApiSpecBuilder`), mobile
`src/api/schema.ts` + hooks, `DOMAIN_RULES.md` if money/date semantics
change, and tests on both sides. Never change one side silently.
