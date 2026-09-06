# Bug Audit — Personal Wealth (PWMS)

Date: 2026-09-06 (cleaned 2026-09-07)
Scope: `app/Modules/*` (Transaction, Account, Debt, Recurring, Goal, Budget, Snapshot, Insight, Report), `app/Traits/*`, `app/Providers/*`, `resources/js/*`, migrations, routes.
Method: full code read + cross-check of balance sync, authz, reporting, frontend/backend contracts.

Status convention: `[ ]` = open. Check off when fixed + covered by test.

---

## Critical — money / data correctness, security

### C1. Insight `updateOrCreate` can never match — duplicates every run [x]
- File: `app/Modules/Insight/Services/InsightEngine.php:52-58,89-94,137-141,171-176,221-226`
- Cause: `is_read => false` is in the **match** attributes. After user marks read (`true`), next `analyze()` inserts a second row for same user/type/key.
- Fix: match on `user_id + type + data key` only; set `is_read`, `title`, `severity`, `data` in values (do not overwrite `is_read=true` on update). Add unique index on `(user_id, type, <key>)` or explicit nullable FK columns instead of `data->x` JSON-path (MySQL-only, breaks on pgsql/sqlite).

### C2. `debt_id` unvalidated + no FK — cross-user link + ledger divergence [x]
- Files: `app/Modules/Transaction/Models/Transaction.php:20` (`debt_id` fillable), `Requests/StoreTransactionRequest.php:15-37` + `UpdateTransactionRequest.php:15-37` (no `debt_id` rule), migration `2026_09_03_000011_add_debt_id_to_transactions_table.php:12` (plain `uuid nullable`, no FK/index), `Services/TransactionService.php:181-215`, `Debt/Models/Debt.php:52`, `Debt/Services/DebtService.php:49-56,84-91,116-123`.
- Effects:
  1. Any auth user can attach own tx to victim's `debt_id`; shows under victim's `Debt::payments()`.
  2. `TransactionService::update/delete` only reverses `accounts.balance`, never `debts.current_balance`. Editing/deleting a "Debt Pay-Down" debit refunds the account but leaves debt reduced = money created. Same for "Loan Received" / "Liability Deleted" rows.
- Fix: add scoped rule `Rule::exists('debts','id')->where('user_id', auth()->id())` to store/update; change migration to `foreignUuid('debt_id')->nullable()->constrained()->nullOnDelete()`; block editing `debt_id`-linked txs via normal update/delete OR adjust `debts.current_balance` symmetrically in same DB tx.

### C3. Policies are dead code — never registered, wrong namespace `[ ]`
- Files: `app/Modules/Account/Policies/AccountPolicy.php`, `app/Modules/Transaction/Policies/TransactionPolicy.php`, `app/Providers/AppServiceProvider.php:21-24` (registers nothing), `Account/Controllers/AccountController.php:40,49,59`, `Transaction/Controllers/TransactionController.php:70,80`.
- Cause: Laravel discovers `App\Policies\*`, not `App\Modules\*\Policies\*`. No `Gate::policy()` / `AuthServiceProvider`. `Gate::authorize` resolves to no policy → owner throws, cross-user only 404s today via `BelongsToUser` scope.
- Fix: explicit `Gate::policy(Account::class, AccountPolicy::class)` etc. in `AppServiceProvider::boot()`, add missing Goal/Budget/Debt/Recurring/Insight/Category policies.

### C4. Net worth defined twice + floored at zero `[ ]`
- Files: `app/Modules/Account/Services/AccountService.php:79-88` (`max(0, assets-liabilities)`), `app/Modules/Snapshot/Services/SnapshotService.php:25` (`sum(balance)` of `include_in_net_worth`, debts never subtracted).
- Effect: insolvent users see ৳0; dashboard vs snapshot trend disagree; indebted users overstated in history.
- Fix: single definition (assets − liabilities, allow negative), reuse in both services.

---

## High — balance concurrency, filtering, insights, performance

### H1. Update/delete reverse + recurring settle race + missing `WithoutOverlapping` `[ ]`
- Files: `TransactionService.php:183-199,204-215` (no `lockForUpdate` on tx row), `Recurring/Services/RecurringTransactionService.php:99-103` (`where('reference')->exists()` no user scope, no lock), migration `2024_01_01_000004_create_transactions_table.php:21` (`reference` not unique), `Recurring/Jobs/ProcessRecurringTransactionsJob.php:15-70` (catch-up loop, no `WithoutOverlapping` queue middleware), `DebtService.php:101-110` (debt row not locked).
- Fix: `lockForUpdate()` tx + debt rows; unique index on `reference` (nullable) or `(user_id, reference)`; `where('user_id', $ownerId)` in dedup check; add `WithoutOverlapping` to job.

### H2. `DebtService` writes ownerless, lockless, `auth()`-dependent rows `[ ]`
- File: `app/Modules/Debt/Services/DebtService.php:45,78-91,113-123`.
- `Account::where('user_id', auth()->id())->find()`, `increment/decrement` without lock (except payment account), `Transaction::create` with no `user_id` (trait hook → null in queue/console).
- Fix: pass `$userId` explicitly (like `TransactionService::create:161-166` and `RecurringTransactionService::settle:124,145,171`), scope + `lockForUpdate()` all balance writes.

### H3. `scopeForAccount` hides inbound transfers `[ ]`
- Files: `Transaction/Models/Transaction.php:83-86` (only `account_id`), used in `TransactionService.php:30-32,82-84,112-114`.
- Fix: `where('account_id', $id)->orWhere('to_account_id', $id)` (careful with grouping) for list/summary/counts.

### H4. `Debt::delete` only reverses linked account `[ ]`
- File: `DebtService.php:76-96`. Payments from any account, reversal only to `linked_account_id`; no-linked-account debts reverse nothing.
- Fix: reverse per-payment account breakdown, or block delete with non-zero payment history (require explicit write-off).

### H5. Insight severity sort is alphabetical `[ ]`
- File: `Insight/Controllers/InsightController.php:15-19` (`orderBy('severity','desc')` → warning > info > critical).
- Fix: `ORDER BY CASE severity WHEN 'critical' THEN 0 WHEN 'warning' THEN 1 ELSE 2 END` (see `GoalService.php:12` pattern).

### H6. Income-drop false positive first half of month `[ ]`
- File: `InsightEngine.php:116-156`. Partial current month vs full last month.
- Fix: gate until e.g. day >= 15, or compare same-day-last-month / prorate.

### H7. `show`/`edit` without authorize; `destroyCategory` oracle `[ ]`
- Files: `TransactionController.php:58-66` (no `Gate::authorize`, leaks description/reference into redirect), `:112-131` (`withoutGlobalScopes()->find()` + 3 distinct messages = UUID enumeration).
- Fix: `Gate::authorize('view', $tx)`; scoped `Category::find()` → 404 then `abort_if(403)`.

### H8. `AccountController::show` causes PHP Memory Exhaustion (HTTP 500) on active accounts `[ ]`
- File: `app/Modules/Account/Controllers/AccountController.php:43`
- Cause: `$account->load(['transactions.category', 'transactions.toAccount'])` loads all transaction records into memory without pagination or limit. For accounts with high transaction volume, PHP crashes with `Allowed memory size of X bytes exhausted`.
- Fix: Remove `$account->load('transactions...')` in the controller; paginate transactions via `TransactionService::getPaginated(20, ['account_id' => $account->id])`.

### H9. `GoalService::addDeposit()` generates virtual money — no account deduction or transaction ledger entry `[ ]`
- Files: `app/Modules/Goal/Services/GoalService.php:44-58`, `app/Modules/Goal/Controllers/GoalController.php:74-94`
- Cause: `addDeposit()` increments `$goal->current_amount`, but **never deducts funds from any bank/cash `Account`** and **never creates a `Transaction`**. Deposit actions silently create unbacked balance on goals without updating the user's account balances or transaction ledger. Product decision required: either goals are off-ledger (then label in UI) or ledger-backed.
- Fix (if ledger-backed): require an `account_id` parameter in `addDeposit()`, deduct funds under a row lock (`lockForUpdate()`), and record a transaction in the ledger.

### H10. `ReportController` date range filters ignored by trend charts `[ ]`
- File: `app/Modules/Report/Controllers/ReportController.php:59-68`
- Cause: When user selects custom `date_from` and `date_to` filters on the Reports page, `ReportController` passes custom range to `getCategoryBreakdown()`, but passes `$months` (default 6) to `getMonthlyTrend()` and `getGrowthTrend()`. Pie chart updates, but line charts ignore custom date filter.
- Fix: Update `getMonthlyTrend` and `getGrowthTrend` to accept custom date boundaries (`date_from`, `date_to`).

### H11. `chunkById` on string UUIDs with custom ordering in CSV export — skips/duplicates records `[ ]`
- File: `app/Modules/Transaction/Controllers/TransactionController.php:177-204`
- Cause: `Transaction` uses UUID string PKs. `export` calls `chunkById(250)` with `orderBy('transaction_date', 'desc')->orderBy('id')`. `chunkById` paginates by `id > lastId ORDER BY id ASC`, which conflicts with the custom date ordering and lexicographic UUID paging → skipped/duplicated rows on export. (Does not reliably throw; data-loss/omission risk.) Note `ReportExportController.php:60` already uses `cursor()` correctly.
- Fix: Replace `chunkById()` with `cursor()` (`Transaction::where('user_id', auth()->id())->orderBy('transaction_date', 'desc')->cursor()`). Demoted from Critical: export-only, no ledger corruption.

### H12. Unregistered event listener `TriggerInsightCheck` — insights never auto-trigger `[ ]`
- Files: `app/Modules/Transaction/Listeners/TriggerInsightCheck.php:9-17`, `app/Providers/AppServiceProvider.php:21-24`, `bootstrap/app.php:7-22` (no `withEvents` discovery, no `Event::listen`).
- Cause: `TriggerInsightCheck` (handles only `TransactionCreated`) is never registered. Firing `TransactionCreated` in `TransactionService::create` does nothing. Updates/deletes have no insight listeners at all.
- Fix: Explicitly register `TransactionCreated`, `TransactionUpdated`, `TransactionDeleted` listeners in `AppServiceProvider::boot()`, implement `ShouldDispatchAfterCommit` on events/listeners to prevent pre-commit execution. Demoted from Critical: stale insights, not money loss.

---

## Medium — validation, reporting, UX truthfulness

### M1. Budget hides deficits, drops uncategorized `[ ]`
- File: `Budget/Services/BudgetService.php:47,59-83,100-107`. `remaining_budget = max(0,...)`; overall % budgeted-only vs `total_spent` incl. unbudgeted; `null`-keyed uncategorized bucket never added; `:47` queries `['debit','expense']` but txs are `credit|debit|transfer`.
- Fix: allow negative remaining (style red), scope both KPIs consistently, add uncategorized to totals, drop dead `'expense'` arm.

### M2. Fabricated charts / dead controls `[ ]`
- Files: `resources/js/Pages/Accounts/Show.tsx:70-76` (`balance*[0.8..1.0]` labeled "BALANCE PROGRESSION"), `Components/Dashboard/AnalyticsHub.tsx:23,92-102,207` (timeframe sets state only, claims "Audited Dataset"), `Pages/Transactions/Index.tsx:329-334`, `Components/Dashboard/TransactionLedgerWidget.tsx:152,161-163` (transfers as `-`/expense, no transfer tab).
- Fix: back Show chart with snapshots or remove; wire timeframe to `router.get` or remove; neutral `⇄` rendering + transfer filter.

### M3. Goal date/progress `[ ]`
- Files: `Goal/Models/Goal.php:70-93`, `Goal/Services/GoalService.php:29-33`. Due-today marked overdue (`isPast()` on midnight cast); `days_remaining` clamped at 0; `diffInDays` truncation makes 1-day goals instantly behind; manual `completed` silently reverts.
- Fix: compare `endOfDay`, return signed days, ceil day diffs or min 1-day denominator, 422 or respect manual completion explicitly.

### M4. Recurring settle advances schedule with no ledger entry (incl. missing transfer destination) `[ ]`
- Files: `RecurringTransactionService.php:147-180`, `Recurring/Controllers/RecurringTransactionController.php:60-66,93-98`, `Jobs/ProcessRecurringTransactionsJob.php:38-40`.
- Cause: transfer with null `$toAccountId`, unknown type, or `record_transaction=false` skips the insert but still runs `advanceNextDueDate()+save()`. For transfers specifically: throw `422` if `$toAccountId` missing.
- Fix: only `advanceNextDueDate()` on successful insert (or explicit skip reason); require `to_account_id` for transfer type on store+update.

### M5. CSV import duplicates + coercion; events pre-commit (incl. invalid-date default) `[ ]`
- Files: `Transaction/Services/CsvImportService.php:93-120,102-114`, `TransactionService.php:172,195,211`, `Transaction/Listeners/TriggerInsightCheck.php:13`.
- Cause: unparseable dates silently default to `today` (`strtotime` fallback); `abs(preg_replace...)` mangles negatives/EU decimals; non-credit → `debit`; every row `reference='CSV Import'` with no content hash → re-import duplicates everything and corrupts balances. Outer `DB::transaction` + per-row nested tx + pre-commit events.
- Fix: validate dates strictly, skip/report invalid rows; generate unique reference hash per row (`CSV-` + md5) to ignore double imports; preserve sign; strict type validation; `ShouldDispatchAfterCommit`, handle update/delete insights.

### M6. FK / cascade issues `[ ]`
- Files: `Budget/Database/Migrations/2026_09_03_000008...:14` (`cascadeOnDelete` deletes budget history on category delete), `Debt/Database/Migrations/2026_09_03_000009...:26` (no FK for `linked_account_id`), `AccountService.php:71-74` (soft-delete leaves txs visible while `transactions.account_id` is `cascadeOnDelete`).
- Fix: `restrict`/`nullOnDelete` for budgets, FK for linked account, decide soft-delete restore vs hard purge with ledger annotation.

### M7. Report windows disagree, empty months vanish, no TZ `[ ]`
- Files: `Report/Controllers/ReportController.php:54-62`, `TransactionService.php:234-242,285`, `SnapshotService.php:32-40,100-111`, `InsightEngine.php:196-218`, `PrintTransactions.tsx:72-73` (`'income'` vs `'credit'` dead branch).
- Fix: align to calendar months, zero-fill trend, use user timezone (`auth()->user()->timezone`, default Asia/Dhaka) for bucketing, fix print type check, add `limit()` + SQL-side dedup to `getGrowthTrend`.

---

## Low / hardening

- `L1` `Category.php:34-40` `is_system` fillable — remove from `$fillable`. `storeCategory` (`TransactionController.php:88-110`) safe today via whitelist only.
- `L2` `Insight.php:18-29`, `Snapshot.php:18-30` `user_id` fillable — prefer explicit assignment.
- `L3` `TransactionService.php:161-162` honors caller-supplied `user_id` — strip instead (web callers safe, service callers shouldn't override).
- `L4` `Account.php:17-28` `balance`/`initial_balance` fillable + `AccountService.php:53-66` passes `$data` through — non-controller callers can overwrite ledger. Unfillable + explicit set.
- `L5` `RecurringTransactionService.php:99-103` dedup cross-user (`where reference` w/o `user_id`) — add scope on 8-hex collision path.
- `L6` `SnapshotService::getGrowthTrend` missing-user guard — `getGrowthTrend(?string $userId = null)` (`SnapshotService.php:90-98`): `$targetUserId = $userId ?? auth()->id()`; when null (CLI/job/unauthenticated) the `if ($targetUserId)` is skipped and the query returns **all tenants'** snapshots. Web path safe via `auth` middleware; background misuse risk only. Fix: `abort_unless($targetUserId, 401)` / require explicit `$userId`.
- `L7` `BelongsToUser.php:20-24` scope only when `auth()->check()` — console/queue unscoped by default; audit every job for explicit `where('user_id')`.
- `L8` Unbounded/N+1: `InsightController.php:15-19` no pagination, `GoalService.php:12-14,62` `all()` + in-memory sum, `AccountController.php:43` loads all txs, `DashboardController.php:39-40` missing `with()`.
- `L9` `PrintGoalsProgress.tsx:90` "Average" is actually weighted ratio (`GoalService.php:76`); category-breakdown merge differs Dashboard vs Reports; `YYYY-MM` rendered via `new Date()` → "Mar 1" labels — format `MMM` explicitly. Note: `ReportExportController.php:333-335` also uses `total_target`/`overall_progress` keys inconsistently with `GoalService` summary.
- `L10` `AccountService::recalculateBalance()` dead code `[ ]`
  - File: `app/Modules/Account/Services/AccountService.php:104-126` — never called (grep: zero callers); intended as audit/repair utility.
  - Correction: debt payments/reversals are plain `debit`/`credit` txs and **are** already included in the `credits/debits/transfer` sums — no separate debt accounting missing.
  - Fix: keep as repair tool, wire into an artisan audit command; no logic change needed for debts.

---

## Verified OK (do not "fix")

- All 8 module `web.php` + `routes/web.php:19-26` use `auth` (+`verified`); session `http_only`, `same_site=lax` sane.
- `StoreTransactionRequest:18-19`, Budget/Recurring/Debt controllers scope `exists` to `auth()->id()` (except `debt_id` above); `TransactionService::lockedAccount:322-328` scopes + locks balance writes.
- `user_id` non-fillable on Account/Transaction/Goal/Budget/Debt/Recurring; `foreignUuid('user_id')->constrained()->cascadeOnDelete()` (only `categories.user_id` nullable — correct for system rows).
- Credit/debit-only sums correctly exclude transfers (no double-count in monthly totals, category breakdown, tax cert); transfer reverse/apply under row locks correct.
- Insight routes match frontend (`PATCH insights/{insight}/read`, `POST mark-all-read`); `HandleInertiaRequests.php:53-58` shares global props; Report `timeframe` whitelist + Budget month guard avoid 500s.

---

## Suggested fix order

1. **Phase 1 (Data & Security Critical):** C1, C2
2. **Phase 2 (Authorization & Concurrency Locks):** C3, H7, H1, H2, H4, H12
3. **Phase 3 (Financial Ledger & System Stability):** C4, H8, H9, H11, M1, M7
4. **Phase 4 (Reporting & UX Accuracy):** H5, H6, H10, M2, M3
5. **Phase 5 (Hardening & Import Safety):** M4, M5, M6, L1-L10
