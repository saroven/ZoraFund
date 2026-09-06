# ZoraFund — Full-Stack Remediation Backlog

Brief, ordered list of what needs doing after the full-stack audit (9 modules, frontend + backend).
Details with file:line evidence live in conversation history; this doc tracks actions only.

## P0 — Security (completed)

- [x] `app/Models/User.php` → `implements MustVerifyEmail`; add `verified` to profile/password routes. (Verification is currently a no-op.)
- [x] Scope every `exists` rule with `->where('user_id', auth()->id())` (transactions, recurring rules, CSV import, budgets, debts) + ownership checks on all show/update/destroy paths.
- [x] Remove `user_id` from `$fillable` in all models; set explicitly on create.
- [x] Purge `sessions` + `password_reset_tokens` on account delete.
- [x] Bound/paginate `TransactionController@export`; add ownership + header validation to CSV import.

## P1 — Money correctness (completed)

- [x] Balance engine: handle `transfer` type, add `lockForUpdate`, stop edit-account overwriting `initial_balance`.
- [x] Debts: clamp deduction to amount owed; require `account_id` audit trail; validate status transitions.
- [x] Goals: block deposits on paused/completed/over-target; fix auto-complete stale-target + revert logic; align update validation with store.
- [x] Budgets: validate `?month`, count `expense` spend, fix overall % numerator/denominator; single KPI definition shared by backend/frontend/widget.
- [x] Fix category type-enum mismatch; make Reports timeframe buttons real; fix insight dedup key + tax-year query; fix `PrintTransactions` type check.
- [x] Delete or build UI for `recurring-rules.update`; remove dead `QuickActionModal 'request'` type; fix `User.id` TS type; throttle confirm-password; name its POST route.

## P2 — Consistency (completed)

- [x] Unify header/H2/Head strings per page; one empty-state sentence; shared pill/progress tokens.
- [x] Toast: read `status` key, queue all flashes; wire header search or remove it.
- [x] Print pass: `print:text-black`, single type scale, signature footers, responsive control bars, user identity on all 6 templates.
- [x] Scheduler: prune `snapshots`/`insights`; move insight fan-out to queued dispatcher.

## Suggestions (beyond fixes)

1. [x] **Policies over scopes** — wire policies across all domain modules (`Goal`, `Budget`, `Debt`, `RecurringTransaction`, `Insight`, `Category`, `Account`, `Transaction`) and register in `AppServiceProvider`; global scope stays as backstop.
2. [x] **Single money kernel** — `LedgerService` owns all balance mutations (transfers, debt payments/issuances, goal deposits) with DB row locks (`lockForUpdate()`); deletes transfer-blind-spot and desync risks.
3. [x] **Contract tests** — Expanded `TenantIsolationTest` assertions across all 9 domain modules (cross-user route access, forged `account_id`/`to_account_id` foreign keys, system asset protection, CSV import isolation).
4. [x] **KPI single source** — Backend services and Eloquent accessors compute all KPI summaries, net worth, budget overruns, and progress percentages; frontend renders props directly.
5. [x] **Request objects everywhere** — Extracted inline validation across `Goal`, `Budget`, `Debt`, `RecurringTransaction`, and `Transaction` (category/CSV) modules into 11 dedicated `FormRequest` classes.
6. [x] **Soft-delete discipline** — Implemented `restore` policies and controller endpoints across soft-deleted models (`Account`, `Category`) and standardized hard-purge cascade safety.
