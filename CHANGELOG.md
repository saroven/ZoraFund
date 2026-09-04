# Changelog

User-visible behavior changes. Newest first.

## Unreleased

### Fixed
- Debt payments are capped at the outstanding balance; the confirmation now states the applied amount when capped.
- Goal deposits are capped at the remaining target (never overshoot); non-active goals reject deposits; the confirmation states the applied amount when capped.
- Budget usage % is now scoped to budgeted categories only — overall rates may read lower than before for users with unbudgeted spend. This is the correct figure.
- Editing an account no longer rewrites its opening balance baseline.
- New registrations land on email verification before entering the app.

### Security
- Email verification is now enforced on all app routes.
- Cross-user record access returns 404/422; related-entity references are ownership-scoped.
- Sessions and password-reset tokens are purged when an account is deleted.
