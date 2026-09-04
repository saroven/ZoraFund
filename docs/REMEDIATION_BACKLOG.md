# ZoraFund — Full-Stack Remediation Backlog

Brief, ordered list of what needs doing after the full-stack audit (9 modules, frontend + backend).
Details with file:line evidence live in conversation history; this doc tracks actions only.

## P0 — Security (do first)

- [ ] `app/Models/User.php` → `implements MustVerifyEmail`; add `verified` to profile/password routes. (Verification is currently a no-op.)
- [ ] Scope every `exists` rule with `->where('user_id', auth()->id())` (transactions, recurring rules, CSV import, budgets, debts) + ownership checks on all show/update/destroy paths.
- [ ] Remove `user_id` from `$fillable` in all models; set explicitly on create.
- [ ] Purge `sessions` + `password_reset_tokens` on account delete.
- [ ] Bound/paginate `TransactionController@export`; add ownership + header validation to CSV import.

## P1 — Money correctness

- [ ] Balance engine: handle `transfer` type, add `lockForUpdate`, stop edit-account overwriting `initial_balance`.
- [ ] Debts: clamp deduction to amount owed; require `account_id` audit trail; validate status transitions.
- [ ] Goals: block deposits on paused/completed/over-target; fix auto-complete stale-target + revert logic; align update validation with store.
- [ ] Budgets: validate `?month`, count `expense` spend, fix overall % numerator/denominator; single KPI definition shared by backend/frontend/widget.
- [ ] Fix category type-enum mismatch; make Reports timeframe buttons real; fix insight dedup key + tax-year query; fix `PrintTransactions` type check.
- [ ] Delete or build UI for `recurring-rules.update`; remove dead `QuickActionModal 'request'` type; fix `User.id` TS type; throttle confirm-password; name its POST route.

## P2 — Consistency (planned, not executed)

- [ ] Unify header/H2/Head strings per page; one empty-state sentence; shared pill/progress tokens.
- [ ] Toast: read `status` key, queue all flashes; wire header search or remove it.
- [ ] Print pass: `print:text-black`, single type scale, signature footers, responsive control bars, user identity on all 6 templates.
- [ ] Scheduler: prune `snapshots`/`insights`; move insight fan-out to queued dispatcher.

## Suggestions (beyond fixes)

1. **Policies over scopes** — wire the existing `AccountPolicy`/`TransactionPolicy` and add per-module policies; global scope stays as backstop, not the wall.
2. **Single money kernel** — one `LedgerService` owning balance mutations (transfers, debt payments, goal deposits) with row locks; deletes the transfer-blind-spot class of bugs permanently.
3. **Contract tests** — Pest tests asserting tenant isolation per endpoint (`actingAs A, touch B's UUID → 404/422`); cheapest P0 insurance.
4. **KPI single source** — backend computes, frontend renders; kill the three-way progress math.
5. **Request objects everywhere** — Budget/Goal/Debt/Insight/Report currently validate inline; FormRequests make rules auditable.
6. **Soft-delete discipline** — decide: restore flow or hard purge with ledger annotation; current orphan-transactions middle state is the worst option.
