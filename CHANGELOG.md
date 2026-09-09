# Changelog

User-visible behavior changes. Newest first.

## Unreleased

### Added
- Admin subscription management: edit plan tiers, activate/deactivate tiers, cancel subscriptions with mandatory reasons, and delete tiers with no history. Plan cards show live subscriber counts; price changes warn how many subscribers are affected.
- Admin dashboard now shows revenue and operations (MRR, subscribers, failed jobs, system status) alongside user stats.
- Audit activity log stats are cached; setting revision history is pre-filtered in the database.

### Fixed
- Admin transaction KPI now counts system-wide instead of the logged-in admin's own rows.
- Churn no longer counts admin grant overrides; distinct users are counted instead of rows.
- Guard failures (suspended grant targets, default-plan deactivation, double cancels) now show inline form errors instead of error pages.
- User dashboard widgets tolerate missing data (empty forecast, unknown health grades, empty portfolios) instead of white-screening; the misleading AnalyticsHub timeframe selector was removed.
- Audit log IP fallback no longer fabricates `127.0.0.1`; unknown IPs render as `N/A`.
- Subscription MRR normalizes yearly (`/12`) and lifetime (one-time, non-recurring) tiers.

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

### Security
- Email verification is now enforced on all app routes.
- Cross-user record access returns 404/422; related-entity references are ownership-scoped.
- Sessions and password-reset tokens are purged when an account is deleted.
