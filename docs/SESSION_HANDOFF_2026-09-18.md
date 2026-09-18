# Session Handoff — 2026-09-18 (Mobile Technical-Debt Pass)

Context for a fresh conversation. This session ran a full audit of the ZoraFund
mobile app, then worked through the findings in commits. Branch:
`feat/mobile-redesign-v3` (name changed mid-session as other work landed on it —
don't be surprised if it's moved again).

**Important:** this repo had a second, independent stream of work landing on the
same branch throughout this session — a large feature effort (account
reconciliation, reports, a "plan" tab, a "settings" tab, an onboarding checklist,
transaction export, a privacy-mask toggle) driven by
`docs/final_design_discovery_specification.md` (722 lines, added mid-session).
That work is **not** covered by this handoff — this document only tracks the
technical-debt backlog described below. A new session should treat the
reconciliation/reports/plan work as its own thread requiring fresh investigation.

---

## What this session did, in order

1. **Full audit** — architecture, performance, security, accessibility across
   the mobile app, using three parallel research agents plus direct code
   reading. Delivered as a prioritized findings report in chat (not saved to a
   file — if you need it again, it covered: PIN security, offline-queue
   inconsistency, dashboard chart perf, dead code, response-shape duplication,
   receipt image handling, test coverage gaps).

2. **Phase 0 — PIN security (P0)**: `24ff4b5`
   - Fixed: 10 failed PIN attempts used to *delete the PIN and unlock the app*
     (via `resetSecurity()`) instead of ending the session. Now calls a
     forced-logout handler registered by `authStore`.
   - Fixed: failed-attempt count and backoff lockout were memory-only and reset
     on every app restart — force-quitting between guesses removed all
     throttling from a 4-digit PIN. Now persisted to SecureStore.
   - Added `securityStore.test.ts` (previously zero coverage), verified by
     reverting each fix and confirming the right tests fail.

3. **Phase 1 — mechanical fixes**: `88017f6`, `c3e4d53`, `29bb5ff`
   - `React.memo` on `TransactionRow`/`AccountRow` + stable `renderItem`
     callbacks; root layout switched from whole-store to field-level Zustand
     selectors.
   - Accessibility labels on ~13 icon-only controls (PIN keypad backspace, ~9
     modal close buttons, search-clear, date-picker clear, toast dismiss).
     Duplicate `OfflineBanner` removed from Debts/Goals/Recurring tabs.
   - `budget-detail.tsx` no longer fetches the entire budget list as an
     unconditional fallback; receipt images get `discardLocalReceipt()`'d after
     upload.

4. **Phase 2 — test coverage for untested critical modules**: `bfbe40e`
   - `client.ts` (auth headers, idempotency keys, 401 dedupe window,
     Retry-After parsing) and `offlineQueueStore.ts` (backoff, dead-letter,
     ownership guards) had **zero** coverage before this. Added real tests.
   - Rewrote two "test-theater" files that asserted against reimplemented
     stand-ins instead of production code (`mutationProtection.test.ts`,
     `syncWorker.test.ts`).

5. **Phase 3 — offline-support honesty**: `9927999`, `4994c95`
   - Decision made (D1): offline queueing stays scoped to **transactions
     only** — that's the only entity that actually queues. Every other
     mutation (accounts/budgets/goals/debts/recurring — create, edit, delete,
     deposit, repayment, settle, pause/resume) now fails closed offline with
     an `OfflineEditNotice` and disabled controls, instead of promising sync
     that never happens. Banner copy corrected to match.

6. **Perf — receipts**: `19e5197`, `c217231`
   - Receipt photos downscaled to 1600px before upload/display (previously
     full sensor resolution, often 3000px+).
   - Migrated all 5 receipt `<Image>` usages from RN core to `expo-image` for
     real cross-platform disk caching (the old `cache: 'force-cache'` hint was
     iOS-only).

7. **Cleanup pass**: `e89b4ef`, `ab8f06f`, `2ab180d`, `531b53a`, `a20e8e7`
   - Removed dead `onEdit`/`onDelete`/`onSettle` props on `DebtCard`/
     `GoalCard`/`RecurringItem` that their JSX never called.
   - `syncWorker.ts` ALL-CAPS toast titles → Title Case; `budgets.tsx` FlatList
     tuning brought in line with sibling screens; `useAccount(id)` no longer
     masks 401/500 as "not found."
   - All 19 remaining `Alert.alert()` call sites migrated to the app's own
     toast store (fixes the fragility the audit flagged: severity was being
     guessed by sniffing English words in the message string).
   - `unwrapList<T>()` helper replaces 6 hand-rolled "array or `{key:[...]}`"
     response-shape guards.
   - **D3 decided**: removed dead `expo-sqlite`/`database.ts` (zero tables,
     zero readers — its own comment admitted it did nothing) and the
     `expo-sqlite` dependency.

8. **Architecture fix**: `106fbf5`
   - `authStore.refreshProfile()` and `useProfile()` fetched the same
     `/profile` endpoint independently. Consolidated to `authStore` as the
     single source (`useAuthStore((s) => s.user)`); the old `useProfile()`
     query is gone. **Found and fixed a real bug in the process**:
     `refreshProfile()` didn't unwrap `{user: ...}`/`{profile: ...}` container
     responses the way `useProfile()` did — moved to a shared
     `src/utils/extractUser.ts`.

9. **Security hardening**: `5bf3740`
   - PIN hash upgraded from a single SHA-256 round to PBKDF2-HMAC-SHA256
     (10,000 iterations) via `@noble/hashes` (pure JS, zero dependencies, no
     native module). Credential format bumped `v1` → `v2`; a stale-format
     credential is detected and cleared on `initializeSecurity()` rather than
     left permanently unverifiable (which would have silently burned a user's
     failed-attempt budget on their *correct* PIN).

10. **Big refactor**: `36ab0e2`
    - Broke up the 1,372-line `add-transaction.tsx` god-component:
      - `buildTransactionPayload()` (`src/utils/transactionPayload.ts`) — pure,
        unit-tested payload-assembly + transfer validation logic, previously
        inline in `handleSubmit`.
      - `ReceiptAttachmentField` and `TransactionPickerModal`
        (`src/components/transactions/`) — the two largest self-contained JSX
        blocks extracted as controlled components.
      - Deliberately did **not** touch the ~15 `useState`/`useEffect` hooks
        that own the form's state — real regression risk with no
        device/simulator available in this session to verify visually.
      - File went 1,372 → 1,005 lines.

11. **Final refactor this session**: `6b07940`
    - `FormModalShell` (`src/components/ui/FormModalShell.tsx`) extracted from
      `account-form.tsx`, `budget-form.tsx`, `debt-form.tsx`, `goal-form.tsx` —
      these four had byte-identical header/loading-state/ScrollView-wrapper
      blocks (~80-100 lines each). `recurring-form.tsx` was deliberately left
      out — it already uses a different picker component (`Dropdown`) and chip
      color scheme, so folding it in would be a real UI change, not a pure
      extraction.

**Verification discipline maintained throughout**: every commit is
`tsc --noEmit` clean and passes the full test suite (163 tests at session
start → 273 now). Every security- or correctness-critical fix was verified by
mutation testing — temporarily reverting the fix and confirming the specific
new test(s) fail, then restoring it.

---

## What's still open from this backlog

| Item | Status | Why it's not done |
|---|---|---|
| **ESLint adoption** | Not started | No ESLint config exists at all. Deliberately deferred: it would surface a repo-wide violation backlog, including in files the parallel feature-work session is actively rewriting — bad timing, do it once that settles. |
| **Encrypted AsyncStorage cache** | Not started | Financial data (balances, transactions, budgets) is cached in plaintext AsyncStorage — SecureStore is used correctly for the token/PIN, but not the query cache. Needs an actual design decision (what to encrypt, key management, cache read/write latency), not a mechanical fix. Flagged, not scoped. |
| **`recurring-form.tsx`** | Not folded into `FormModalShell` | Real structural divergence (different picker, different chip colors) — candidate for its own pass if you want it brought in line stylistically with the other 4 form modals. |
| **OpenAPI schema regen** | Blocked | `client.ts` has 5 hand-patched types compensating for fields the generated schema is missing. Needs backend codegen access this session didn't have. |
| **PIN KDF iteration count** | Done, but worth knowing | 10,000 iterations chosen for interactive-unlock latency (~20ms in Node; expect somewhat more on-device, untested on a real phone). The actual protection against brute force is the attempt lockout (Phase 0), not the hash — a 4-digit PIN's keyspace is too small for any iteration count to meaningfully resist a determined offline attack on its own. |

## Things a new session should know before touching this code

- **This is pre-production** — the user has explicitly authorized rewriting
  code freely, breaking backward compatibility, and adding dependencies
  without migration paths. Don't over-engineer for back-compat that isn't
  needed.
- **Design pattern**: `useTheme()` hook for colors (not the old static
  `theme/colors` import), natural-case copy (no ALL-CAPS shouting labels),
  hairline `borderSubtle` borders — see `docs/MOBILE_DESIGN_PATTERNS.md` and
  `.agents/rules/mobile-design-patterns.md`.
- **Test-running gotcha**: importing the real `client.ts` (or anything that
  transitively imports `receiptPicker.ts` → `networkStore` →
  `@react-native-community/netinfo`) crashes vitest unless netinfo is stubbed —
  it declares a `"react-native"` package-exports entry pointing at raw
  TypeScript, which vitest can't parse. Same problem hit `expo-image-manipulator`
  (reaches into `expo-modules-core`'s native JSI installer at import time).
  Both are stubbed in `client.test.ts`/`mutationProtection.test.ts` — copy that
  pattern for any new test touching these.
- **Offline scope is transactions-only, by design** (D1, item 5 above) — don't
  "fix" the other entities' offline behavior without revisiting that decision
  first; the UI now honestly reflects the limitation rather than hiding it.
- **No device/simulator was available this session.** Every UI change was
  verified by `tsc --noEmit` + the test suite + careful manual code review, not
  by actually running the app. Worth a real device pass, especially on the
  bigger refactors (`add-transaction.tsx`, `FormModalShell`) and the receipt
  image pipeline (downscale + `expo-image` caching).

## Quick verification commands

```bash
cd mobile
node ./node_modules/typescript/bin/tsc --noEmit
npm test
```

Both should be clean/green. If either isn't, something changed since this
handoff was written (check `git log` for what landed after `6b07940`).
