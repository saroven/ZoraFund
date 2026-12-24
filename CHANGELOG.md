# Changelog

User-visible behavior changes. Newest first.

## Unreleased

## 1.1.2 - 2026-12-24

### Security
- Mobile: removed Expo Web biometric App Lock bypass so PIN verification is enforced.
- Backend: enforced atomic `Idempotency-Key` locking with payload-hash verification, prevented email enumeration and added attempt limits on password reset OTPs, and escaped spreadsheet formula prefixes (`=`, `+`, `-`, `@`, tab, CR) across all CSV exports.
- Web & Release: gated demo login credentials strictly to `import.meta.env.DEV`, removed the public Android debug keystore fallback from `/.well-known/assetlinks.json`, and hardened `release.yml` against script/output injection while bumping `android.versionCode`.

### Fixed
- Docker: fixed `docker/entrypoint.sh` and `docker-compose.yml` so `queue` and `scheduler` containers execute `queue:work` and `schedule:run` without racing on migrations/seeders.
- Sync & Offline: added `notification` entity support in `SyncApiController`/`SyncService`, preserved sequential same-batch offline edits from false `stale` rejection, validated `transaction` sync updates before ledger reversal, and preserved unsynced outbox mutations on 401/offline logout.
- Backend: dispatched `PasswordResetOtpNotification` on password reset requests, validated merged transfer state on partial transaction updates, and prevented forging goal `current_amount` on update.
- Mobile: aligned `useBudgetDetail` and `useSetBudget` payload shapes, added `COALESCE` defaults to SQLite migration `0002`, fixed receipt upload/delete hooks and local receipt deletion guard, fixed `dates.ts` local `YYYY-MM-DD` parsing, and fixed `queryPersister` TTL/owner race and account-switch bootstrap gating.

## 1.1.1 - 2026-12-12

### Fixed
- CI pipelines: backend tests exclude the deferred OpenAPI group, and the mobile EAS preview build skips gracefully when `EXPO_TOKEN` is not configured. No user-visible app changes in this release.

## 1.1.0 - 2026-12-12

### Added
- Admin subscription management: edit plan tiers, activate/deactivate tiers, cancel subscriptions with mandatory reasons, and delete tiers with no history. Plan cards show live subscriber counts; price changes warn how many subscribers are affected.
- Admin dashboard now shows revenue and operations (MRR, subscribers, failed jobs, system status) alongside user stats.
- Audit activity log stats are cached; setting revision history is pre-filtered in the database.
- PWA install prompt improvements and a dedicated `/download` page with mobile menu links.

### Fixed
- Admin transaction KPI now counts system-wide instead of the logged-in admin's own rows.
- Churn no longer counts admin grant overrides; distinct users are counted instead of rows.
- Guard failures (suspended grant targets, default-plan deactivation, double cancels) now show inline form errors instead of error pages.
- User dashboard widgets tolerate missing data (empty forecast, unknown health grades, empty portfolios) instead of white-screening; the misleading AnalyticsHub timeframe selector was removed.
- Audit log IP fallback no longer fabricates `127.0.0.1`; unknown IPs render as `N/A`.
- Subscription MRR normalizes yearly (`/12`) and lifetime (one-time, non-recurring) tiers.
- Mobile net-worth trend now reflects actual monthly movement (previously rendered as a flat line).
- App unlock is noticeably faster: hashing no longer blocks the PIN dots, and sync no longer competes with the unlock animation.
- Loan ledger stays in exact agreement with account balances for creation, payments, top-ups, repayments, write-offs, and deletions — including cash (no-account) payments and deleted linked accounts.
- Cross-layer audit fixes: balance recalculation ignores virtual goal allocations and lending write-offs; net worth excludes soft-deleted accounts, debts, and lendings; soft-deleted budgets can be recreated for the same month; budget history includes last-day-of-month spending.
- Recurring schedules settle without duplicates under concurrency, and deleted schedules no longer leave stale recurring badges on past transactions.
- Transfer fees stay attached to their transfer when edited or deleted, on web, API, and offline mobile edits.
- Goal withdrawals now write the matching allocation entry; deleting a goal cleans up its allocation history.
- Payoff simulator rolls leftover monthly budget into the next debt instead of discarding it; monthly totals, category breakdowns, insights, snapshots, and tax exports no longer count loan movements or virtual allocations as income/expenses.
- Mobile dashboard net worth, liquid assets, and monthly totals match server definitions; recurring summaries and tag filtering work in the mobile app; deleted accounts can be restored from the mobile trash view.
- Health-score diagnostics section on the web dashboard loads correctly against the versioned API envelope.

### Changed
- Health score uses a trailing 30-day window instead of calendar month-to-date (no more 1st-of-month score cliff) and computes correctly in scheduled background jobs.
- Paused debts are included in net worth and liability totals.
- Creating a debt or lending with a linked account moves only the amount still owed/outstanding; the already-settled portion no longer touches the account.

### Security
- Suspended users are blocked at login and logged out on their next request; soft-deleted sessions are terminated too.
- `is_suspended` is no longer mass-assignable.
- Admins cannot suspend, delete, grant to, or cancel another superadmin; only superadmins may act on panel users. Self-suspend is blocked.
- Admin routes require verified email; user directory requires `view-users`; force-delete is throttled and requires target-email confirmation.
- System health version details (PHP/Laravel/DB size) are visible to superadmins only.
- Debt payments are capped at the outstanding balance; the confirmation now states the applied amount when capped.
- Goal deposits are capped at the remaining target (never overshoot); non-active goals reject deposits; the confirmation states the applied amount when capped.
- Budget usage % is now scoped to budgeted categories only — overall rates may read lower than before for users with unbudgeted spend. This is the correct figure.
- Editing an account no longer rewrites its opening balance baseline.
- New registrations land on email verification before entering the app.
- Offline sync payloads are validated per entity (amounts, enums, dates, transfer destinations); ledger-owned balances (account, goal, debt, lending) cannot be set directly by clients, and sync creates/deletes route through the same services as web/API.
- Token refresh immediately revokes the previous access token.
- Creating a loan against a deleted account is rejected instead of silently skipping the ledger entry.

### Security
- Email verification is now enforced on all app routes.
- Cross-user record access returns 404/422; related-entity references are ownership-scoped.
- Sessions and password-reset tokens are purged when an account is deleted.
