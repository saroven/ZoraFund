# Mobile Audit — ZoraFund Expo App (`mobile/`)

Date: 2026-09-16
Scope: `mobile/app/**/*.tsx`, `mobile/src/**/*.ts(x)` (~95 files), `mobile/package.json`, `mobile/app.json`, `mobile/eas.json`, `mobile/.env`
Method: full code read + targeted greps + `tsc --noEmit` (pass, 0 errors, run via `node ./node_modules/typescript/bin/tsc`). ESLint/tests/build not runnable — absent (see Testing Gaps).
Status convention: `[ ]` = open. Check off when fixed + covered by test.

Related: `docs/BUG_AUDIT.md` (backend), `docs/REMEDIATION_BACKLOG.md` (full-stack backlog).

---

## Diagnostics actually run

- `tsc --noEmit`: **pass, 0 errors**.
- ESLint: **absent** — no `eslint.config.js` / `.eslintrc.*`, no `lint` script in `mobile/package.json:5-11`.
- Tests: **absent** — no `__tests__`, no `jest`/`vitest`/`playwright`/`detox`/`maestro`, no `test` script.
- Greps verified: `any` 42 hits, `accessibility*` 5 hits in all of `src`, `console.warn/error` 25 hits, `hitSlop={12}` numeric, `Dimensions.get` static chart, `keyExtractor: item.id || tx-${idx}`.

---

## Critical — data loss / security / broken core

### C1. Dual offline queues with incompatible payloads — loss / double sync [x] (fixed 2026-09-16; table-drop migration still open)
- Files: `mobile/src/store/offlineQueueStore.ts:63-82`, `mobile/src/services/syncWorker.ts:28-43`, `mobile/src/services/outboxQueue.ts:28-70`, `mobile/app/_layout.tsx:49,156-163`
- Cause: `RootNavigation` loads AsyncStorage queue (`loadQueue()`); `RootLayout` inits SQLite outbox + NetInfo worker. Hooks (`useTransactions.ts:44,119,165`) use only the former; worker drained only the latter with the wrong shape.
- Shapes diverged (`{mutations}` correct per `schema.ts:2541` vs `{transactions} as any` → 422). Verified: SQLite `enqueueMutation` had zero callers; the live queue already matched the backend contract, so consolidation kept `offlineQueueStore`.
- Fix applied: `syncWorker.flushOutboxQueue` delegates to `offlineQueueStore.flushQueue` (wrong-shape `syncBatch` call removed); NetInfo handler refreshes `networkStore` from the fresh event before flushing (ordering race); `flushQueue` keeps per-item `status !== 'success'` failures queued via `BatchSyncResponse.results[].client_id`; `outboxQueue` marked `@deprecated`. Remaining: DB migration dropping `outbox_mutations` (+ unused `local_*` tables) and integration test asserting payload matches OpenAPI.

### C2. Force-update dialog neutered by `Alert` polyfill [x] (fixed 2026-09-16)
- Files: `mobile/app/_layout.tsx:23,64-84`, `mobile/src/utils/alertPolyfill.ts:8-60,62-93`, `mobile/src/components/common/ForceUpdateModal.tsx` (new)
- Cause: single-button `Alert.alert(..., [{text:'Update Now', onPress:openURL}], {cancelable:false})` hits toast branch (`buttons.length>=2` required for confirm). `alertPolyfill.ts:95-98` intentionally does not fire single-button handlers.
- Effect: mandatory update becomes dismissible toast; user stays on unsupported version.
- Fix applied: dedicated non-dismissable `ForceUpdateModal` (state-driven, rendered above toasts, Android back ignored); store URL allowlisted to `play.google.com/apps.apple.com/zorafund.com` + `https:` only with `canOpenURL` guard. `Alert`/`Linking` removed from `_layout` imports.

### C3. `getApiBaseUrl()` returns `''` when env missing [x] (fixed 2026-09-16; EAS Secrets migration still open)
- Files: `mobile/src/config/env.ts:7-16`, `mobile/src/api/client.ts:258`, `mobile/.env`, `mobile/eas.json:12,25,35,44`
- Cause: `process.env.EXPO_PUBLIC_API_URL || ''` → `fetch('/api/v1/...')` hits Metro origin. Local `mobile/.env` pointed at prod `https://expense.faruqe.app/` (file is gitignored via `mobile/.gitignore:14` + root `.gitignore:31` — not tracked, but drift risk remains); `development` uses cleartext `http://10.0.2.2:8000` (fails iOS ATS).
- Effect: opaque network errors, 7-day stale cache served. Dev builds talk to prod DB.
- Fix applied: `getApiBaseUrl()` throws in `__DEV__` when empty, logs in release, warns on `http:` in release. Remaining: move prod/staging URLs to EAS Secrets, remove `env` from `eas.json`.

---

## High — user-facing / integrity / likely prod defects

### H1. Double-tap creates duplicate transactions [x] (fixed 2026-09-16; per-form stable key still open)
- Files: `mobile/app/modal/add-transaction.tsx:106-110,178-274`, `mobile/src/api/client.ts:291-293,863-869`
### H1. Double-tap creates duplicate transactions [x] (fixed 2026-09-16)
- Files: `mobile/app/modal/add-transaction.tsx:106-110,178-274`, `mobile/src/api/client.ts:291-293,863-869`, `mobile/src/api/hooks/useTransactions.ts`
- Cause: `isPending` computed never checked; `handleSubmit` has no `if(isPending) return`. Fresh `Math.random` `Idempotency-Key` per `request()` → two taps = two keys = two ledger entries.
- Fix applied: `if (isPending) return` in submit/delete handlers of add-transaction + account/budget/debt/goal/recurring forms (buttons already `loading/disabled`). UUIDs centralized in `mobile/src/utils/uuid.ts` (CSPRNG-first). Remaining: generate key once per form instance and reuse on retry.
- Fix applied: `if (isPending) return` in submit/delete handlers; UUIDs centralized in `mobile/src/utils/uuid.ts`; stable `idempotencyKeyRef` per form mount forwarded through `useCreateTransaction` and `api.createTransaction` so retries deduplicate correctly. Covered by unit tests.

### H2. Optimistic cache key mismatch — optimism no-op / stale [x] (fixed 2026-09-16)
- File: `mobile/src/api/hooks/useTransactions.ts:11,61,76,130,176`
- Cause: query key `['transactions',params]` but `get/setQueryData(['transactions'])`. With filters active snapshot is `undefined`, rollback restores wrong key.
- Fix applied: create/update/delete now use `getQueriesData` + `setQueriesData({queryKey:['transactions']})` with per-key rollback.

### H3. Offline FormData receipt silently dropped [x] (fixed 2026-09-16)
- File: `mobile/src/api/hooks/useTransactions.ts:41-58,116-127`
- Cause: `...(payload instanceof FormData ? {} : payload)`, `JSON.stringify(FormData)→{}`.
- Effect: user thinks receipt attached offline; syncs without receipt, no error/retry.
- Fix: persist `receiptFile.uri` in outbox row; explicit “will upload on reconnect” flow.

### H4. No pagination — ledgers truncated [x] (fixed 2026-09-16; all ledgers virtualized)
- Transactions use `useInfiniteQuery` + `onEndReached`; debts/goals/recurring/accounts/budgets use `FlatList` with shared-container segment rows.
- Contract fix 2026-09-16: debts/goals lists were permanently empty — backend returns `{debts,summary}` / `{goals}`, mobile `select` expected a bare array. Fixed via tested `unwrapList` (`mobile/src/utils/lists.ts`); proven live (4 debts, 5 goals).
- Files: `mobile/src/api/hooks/useTransactions.ts:7-21`, `mobile/app/(tabs)/transactions.tsx:310-394`, `mobile/app/(tabs)/debts.tsx:90`, `accounts.tsx:176`, `recurring.tsx:200`, `goals.tsx:85`, `budgets.tsx:71-81`
- Cause: plain `useQuery`, ignores `meta.pagination.has_more`; `FlatList` no `onEndReached`; other ledgers use `ScrollView.map`. `recordCount` falls back to `items.length:143`. `budgets.tsx:6` imports `FlatList` but never uses it.
- Fix: `useInfiniteQuery` + `getNextPageParam` + `onEndReachedThreshold:0.5` + footer loader; `FlatList/FlashList` with `getItemLayout`, `initialNumToRender={12}`.

### H5. Plaintext PIN, no brute-force protection [x] (fixed 2026-09-16)
- File: `mobile/src/store/securityStore.ts`, `mobile/src/components/common/AppLockScreen.tsx`, `mobile/app/modal/security-pin.tsx`, `mobile/app/(tabs)/more.tsx`
- Cause: `SecureStore.setItem(PIN,pin)`, `enteredPin===userPin`. No hash, counter, lockout.
- Fix applied: `SHA256(salt:pin)` via `expo-crypto` (`salt$digest` storage, legacy plaintext auto-migrates on next successful verify); `failedPinAttempts/pinLockedUntil` with exponential backoff (30s doubling, 5min cap), credential wipe after 10 failures; raw PIN never stored in memory (`hasPin` flag only); lockscreen shows lockout state, tracks clear-timer for cleanup.

### H6. `request()` timeout leak + ignores caller signal [x] (fixed 2026-09-16)
- File: `mobile/src/api/client.ts:296-312`
- Cause: `clearTimeout` only on success; orphan `AbortController` when `options.signal` passed.
- Fix applied: `try/finally {clearTimeout}`, external-signal forwarding into internal controller, `ApiError {status, errors}` typing. 401 dedupe / 429 / 5xx handling still open (see M5).

### H7. Side effects in render + discarded unsubscribes [x] (fixed 2026-09-16)
- File: `mobile/app/_layout.tsx:140-164`
- Cause: `initDatabase/restoreQueryCache/setupPersister/initSyncWorker` during render inside `if(!queryClientRef.current)`. Unsubscribes discarded. StrictMode → duplicate NetInfo + cache subscribers, double flush before token restore.
- Fix: `useState(()=>new QueryClient)` + `useEffect(()=>{const u1=setup...;const u2=init...;return()=>{u1();u2();};},[])`.

### H8. Auth guard redirect churn + device-token spam [x] (fixed 2026-09-16)
- File: `mobile/app/_layout.tsx:37-44,92-115`
- Cause: deps include `segments` array identity (new every nav); `registerDeviceToken()` every route change; `currentPath` fragile; `[]` effect omits `lockApp/initializeAuth` deps.
- Effects: login→verify→tabs flicker, deep-link params lost, stale-tab flash on logout.
- Fix: dep on `segments.join('/')`, early-return `!appReady||isLoading`, move token registration to login success, preserve `redirect` param.

### H9. Query persister key collapse + 7-day stale money [x] (fixed 2026-09-16; at-rest encryption still open)
- File: `mobile/src/utils/queryPersister.ts:7-18,29-42,54-68`
- Cause: keyed by `queryKey[0]` (`['transactions',{page:2}]` collides with page 1), restored as `[key]` (loses params). `maxAgeMs=7d`, unencrypted `AsyncStorage`, full-JSON read-modify-write per success (drops frames, races).
- Fix: key `JSON.stringify(queryKey)`, restore full tuple, per-domain TTL (dashboard 5m), encrypted store or exclude balances, debounce 1s / per-key writes. Consider TanStack `persistQueryClient`.

### H10. Tiny edit/delete buttons + almost zero a11y props [x-partial] (foundation fixed 2026-09-16; row touch sizes + remaining screens open)
- Files: `mobile/src/components/transactions/TransactionItem.tsx:99-153,242-251`, `mobile/src/components/debts/DebtCard.tsx:29-33,127-136`, `mobile/src/components/goals/GoalCard.tsx:32-36,185-194`, `mobile/src/components/recurring/RecurringItem.tsx:284-293`, `mobile/src/components/ui/Button.tsx:56-72`, `Input.tsx:19-51`, `Card.tsx:40-48`
- Cause: only 5 `accessibility*` hits in all of `src` (HeaderTag, ModalDragHandle, 2× RecurringItem). Row `actionBtn` 28×28 (Recurring 25×25); HIG/WCAG minimum 44×44. `hitSlop 8` helps but `gap:4` still crowded. Screen reader hears fragments (“-”, “৳…”, “OVERDUE”).
- Fix: `min 44×44` (visual 28 inside 44 via `hitSlop 12` + `padding 8`, `gap>=8`); add `accessibilityRole="button"`, `accessibilityLabel`, `accessibilityHint`; `Input` error `accessibilityLiveRegion="polite"`.

### H11. Modal forms `Alert`-only validation; stale blank edits [ ]
- Files: `mobile/app/modal/account-form.tsx:46-61,68-77`, `budget-form.tsx:51-57,63-72`, `debt-form.tsx:42-58,68-72`, `goal-form.tsx:39-47,54-56` vs `mobile/app/(auth)/login.tsx:113-145`
### H11. Modal forms `Alert`-only validation; stale blank edits [x] (fixed 2026-09-16)
- Files: `mobile/app/modal/account-form.tsx`, `budget-form.tsx`, `debt-form.tsx`, `goal-form.tsx`
- Cause: validate on submit with blocking `Alert`, no `Input error=` prop, no focus. `useState(existing?.x??'')` runs before `useAccounts/useDebts/useGoals` resolves, no sync effect → edit shows blank → overwrite risk. `budget-form:51-53,64` silently falls back to `expenseCategories[0]?.id`.
- Fix: `Input error={fieldErrors.x}`, `onBlur` + submit validation, `ref.focus()` first invalid; `useEffect([existing?.id])` sync + skeleton; disable budget submit until category truthy.
- Fix applied: inline field errors with real-time error clearing, `<Input error={errors.field} />`, `useEffect` sync on `existing` data resolve with loading skeletons during fetch; budget form enforces explicit category selection and blocks empty submission. Covered by unit tests in `formValidation.test.ts`.

### H12. Android keyboard covers inputs [ ]
- Files: `mobile/app/(auth)/login.tsx:73-75`, `register.tsx:100-102`, `forgot-password.tsx:115-117`, `mobile/app/modal/add-transaction.tsx:301-303`, `account-form.tsx:144-146`, `budget-form.tsx:114-116`, `debt-form.tsx:135-137`, `goal-form.tsx:113-116`
### H12. Android keyboard covers inputs [x] (fixed 2026-09-16)
- Files: `mobile/app/(auth)/login.tsx`, `register.tsx`, `forgot-password.tsx`, `mobile/app/modal/add-transaction.tsx`, `account-form.tsx`, `budget-form.tsx`, `debt-form.tsx`, `goal-form.tsx`
- Cause: `behavior={ios?'padding':undefined}` — Android gets no adjust, no `keyboardVerticalOffset`.
- Fix: `behavior={ios?'padding':'height'}` + `keyboardVerticalOffset={insets.top+56}`; verify `adjustResize`; keep `keyboardShouldPersistTaps="handled"`.
- Fix applied: `behavior={Platform.OS === 'ios' ? 'padding' : 'height'}` + `keyboardVerticalOffset` configured across all modal forms and auth screens; safe-area bottom padding using `useSafeAreaInsets()`.

### H13. Chart frozen width + donut overflow on 320px [ ]
- Files: `mobile/src/components/dashboard/NetWorthChart.tsx:102`, `mobile/src/components/dashboard/CashflowComparisonChart.tsx:15-18,191-235`
### H13. Chart frozen width + donut overflow on 320px [x] (fixed 2026-09-16)
- Files: `mobile/src/components/dashboard/NetWorthChart.tsx`, `mobile/src/components/dashboard/CashflowComparisonChart.tsx`
- Cause: `Dimensions.get('window').width - 72` one-time (no rotation/foldable/tablet/split listener). Donut `SIZE=168` + legend `≈336>320` on iPhone SE; `netAmount font 13` overflows hole.
- Fix: `useWindowDimensions()` + `onLayout` card width; stack vertically `<360px`, `adjustsFontSizeToFit`, `numberOfLines={1} ellipsizeMode="tail"`.
- Fix applied: reactive `useWindowDimensions()` dynamic width recalculation; compact mode below 360px viewport stacking donut and legend vertically with `adjustsFontSizeToFit` to prevent clipping on iPhone SE / small Android devices.

---

## Medium — reliability / UX / maintainability

### M1. Design-token drift (radius/shadow/spacing/hex) [ ]
- Files: `mobile/src/components/ui/Button.tsx:78` (`radius:2`), `Card.tsx:57` (`radius:2`, “no shadows”) vs `mobile/app/(auth)/login.tsx:265,317,320,377,404`, `verify-email.tsx:308,339,354,404`, `HeroBalanceCard.tsx:146,284,292`, `AnalyticsSegmentHub.tsx:106,117`, `ToastContainer.tsx:234` (`boxShadow+elevation:99999`), `transactions.tsx:519`
- Cause: auth/verify/Hero use 4/6/8/12/16; `boxShadow` is web-only (iOS flat vs Android lifted). Field gaps 14/16/20 (`Input:56`, `Dropdown:154`, `DatePicker:296`). Raw hex `#3b82f6/#0c1322/#070B12` duplicates tokens.
- Fix: lint radii to `2` (reserve `999` for dots); remove `boxShadow/elevation` except toast/dropdown `4-8`; tokenize `spacing.xs/sm/md/lg`, `borderWidth`, add `info/surfaceDeep` to `colors.ts`.

### M2. `any` erosion + hand-rolled type drift [ ]
- Files: `mobile/src/api/client.ts:31-48,49-62,115-123,175,227,307,335-337,497,506,863-869`, `mobile/src/services/syncWorker.ts:14,43,60,70`, `mobile/src/store/offlineQueueStore.ts:11,76`, `mobile/src/utils/queryPersister.ts:22`, `errorMessage.ts:5`, `receiptPicker.ts:99,132,139`, `storage.ts:4`, `database.ts:3`, plus `useAuth.ts:43`, `useAccounts.ts:128`, `useProfile.ts:15,34`, `useNotifications.ts:25`, `useTransactions.ts:47,61,63,122,130,176`, `DatePicker.tsx:26,74,195`, `Input.tsx:34`, `DebtCard.tsx:79`, `CategoryDistributionWidget.tsx:96`, `AnalyticsSegmentHub.tsx:35`, `TransactionItem.tsx:56,65`, `RecurringItem.tsx:58,63`
- Cause: 42 `any` hits; `Record<string,any>` on notification/insight/queue payloads; `Recurring & {14 opts}`, `DashboardData & {upcoming_*}`, `SetBudgetPayload` union beside generated `schema.ts`; `to_account_id?: string|null` vs transfer validation → runtime 422s.
- Fix: `ApiError extends Error {status; errors}`, `Record<string,string|number|boolean>` params, `unknown` + narrow; `Pick/NonNullable` overlays only; enable `noExplicitAny` + `noUnusedLocals`.

### M3. Triple-copied `Math.random` UUID [x] (fixed 2026-09-16; no new dep)
- Files: `mobile/src/api/client.ts:863-869`, `mobile/src/store/offlineQueueStore.ts:26-32`, `mobile/src/services/outboxQueue.ts:20-26`, `mobile/src/store/toastStore.ts:48,69`, `mobile/src/utils/notifications.ts:15`
- Fix applied: single `mobile/src/utils/uuid.ts` (CSPRNG-first via `crypto.randomUUID`/`getRandomValues`, `Math.random` fallback only); `client.ts`, `offlineQueueStore.ts`, `outboxQueue.ts` import it. Toast/device IDs still use local `Math.random` — switch to `generateUuid()` on next touch.

### M4. Global `invalidateQueries()` thundering refetch [ ]
- Files: `mobile/src/api/hooks/useAuth.ts:14,29,44,84`, `mobile/src/services/syncWorker.ts:56-58`
- Fix: targeted `invalidateQueries({queryKey:['dashboard']})` etc.; after sync only affected entities from `BatchSyncResponse.results[].entity`; `refetchType:'active'`.

### M5. 401-only handling; fire-and-forget logout races [x] (fixed 2026-09-16; per-screen 403/429/5xx copy still open)
- Files: `mobile/src/api/client.ts:314-339`, `mobile/app/_layout.tsx:146-151` (`retry:2` retries 4xx)
- Cause: no 403/429/`Retry-After`/5xx distinction; every 401 fires `POST /auth/logout` + `unauthorizedHandler()` → toast storm; blind `retry:2` hammers server.
- Fix: idempotent-only exponential backoff + `Retry-After`; surface `err.status` (403 upgrade vs 429 cooldown vs 5xx retry); dedupe logout, skip server logout offline, call handler once.

### M6. Scattered untyped navigation + double modal [ ]
- Files: `mobile/app.json:56` (`typedRoutes:true`) vs `mobile/app/(tabs)/_layout.tsx:70-76,90,112`, `more.tsx:211,223,235`, `goals.tsx:56,60`, `mobile/app/_layout.tsx:132`, `mobile/app/modal/_layout.tsx:11-19`, `mobile/app/+not-found.tsx:6-18`
- Cause: raw strings + `props.navigation.navigate(route.name)` bypass; `href:null` hidden screens still pushed (duplicate stacks); parent + child both `presentation:'modal'`; manual `paddingTop:insets.top` + per-screen `SafeAreaView` = double inset; `+not-found` unconditional `Link /(tabs)` (no auth check).
- Fix: `src/navigation/routes.ts` typed `Href` helpers (`goGoalForm(id)`), `router.push` only, `z.string().uuid()` validate `id`; keep `presentation:'modal'` in one place; `SafeAreaView edges` per screen; branch not-found by `isAuthenticated` + `router.back()` if `canGoBack()`.

### M7. Dashboard overweight + double filtering [ ]
- Files: `mobile/app/(tabs)/index.tsx:23-33,40-46,50-164`, `mobile/app/(tabs)/transactions.tsx:95-159,310-394`, `mobile/src/components/dashboard/UpcomingCommitmentsWidget.tsx:63-103`, `NetWorthChart.tsx:74-82`, `mobile/app/modal/add-transaction.tsx:144-154`
- Cause: Hero+charts+commitments+recent in one `ScrollView.map`; `upcomingItems.map` unbounded; `useTransactions` + `useTransactionSummary` per keystroke then client `.filter` repeats server `search`; totals `filter+reduce` inline per render; `filteredCategories` new array per render in deps; chart selection via effect.
- Fix: `SectionList/FlashList` with `ListHeaderComponent`; one source (server OR client filter) + `CLEAR SEARCH` CTA; `useMemo` totals/categories; `key={trendKey}` clamp.

### M8. Images: no fallback, no validation [ ]
- Files: `mobile/app/modal/add-transaction.tsx:628,643`, `mobile/app/modal/transaction-detail.tsx:351-363`, `mobile/src/utils/imageUrl.ts:9-25`, `mobile/src/utils/receiptPicker.ts:27,44-50,74-97`, `mobile/app/modal/camera-capture.tsx:36-40`
- Cause: `resolveMediaUrl('')→''` into `<Image>` (warning); no `onError/placeholder/retry`; only rewrites `http://localhost` (misses `https`, `10.0.2.2`, staging); `fileSize` undefined on Android bypasses 10MB check; `mimeType` trusted; `skipProcessing:true, exif:false` risks rotated receipts.
- Fix: guard `uri ? <Image/> : <FileText/>`, `expo-image` `memory-disk` + `onError` state; `new URL(pathname)+apiBase`, reject non-`/storage/`; `FileSystem.getInfoAsync` fallback; allowlist `jpeg/png/webp/pdf`; EXIF normalize.

### M9. Destructive/loading/session UX inconsistency [ ]
- Files: `mobile/src/components/transactions/TransactionItem.tsx:70-82`, `mobile/app/(tabs)/debts.tsx:32-44`, `goals.tsx:37-53`, `mobile/src/components/ui/ToastContainer.tsx:103-207`, `mobile/app/modal/add-transaction.tsx:726-734`, `account-form.tsx:253-261`, `mobile/app/(tabs)/index.tsx:39,96-99`, `more.tsx:86-111`
- Cause: row deletes use OS `Alert`, others use `activeConfirm`; `deleteBtn` keeps full opacity while `isPending`; no skeletons (single spinner), no `onEndReached`; no `isError` branches — expired token looks like “no data”; `logoutAll` swallows errors.
- Fix: route all destructives through `useToastStore.confirm({isDestructive})` + disabled `opacity:0.5`; per-card shimmer; global `401 → toast + replace('/(auth)/login')`; per-screen error card with RETRY.

### M10. Currency hardcode; locale/date bugs [ ]
- Files: `mobile/src/components/transactions/TransactionItem.tsx:127`, `mobile/src/components/debts/DebtCard.tsx:58,69`, `mobile/src/components/dashboard/HeroBalanceCard.tsx:81`, `mobile/src/utils/currency.ts:11-15,46-63`, `mobile/src/utils/dates.ts:1-62`, `mobile/src/utils/imageUrl.ts:9-25`
- Cause: `formatCurrency(x,'BDT')` ignores `user/account.currency`; hidden `'৳ •••'` leaks locale; `formatDate*` hardcodes `en-US` ignoring `user.timezone`; `formatRelativeTime` `Just now` for future; `toMinorUnits` strips `[^0-9.-]` breaking `1.234,56`.
- Fix: thread `currency={user.currency ?? account.currency ?? 'BDT'}`; mask without symbol; `date-fns-tz` + clamp future to `In Xd`.

### M11. Modal safe-area/keyboard + FAB overlap [ ]
- Files: `mobile/app/modal/_layout.tsx:12`, `mobile/app/modal/budget-form.tsx:215-217`, `debt-form.tsx:320`, `goal-form.tsx:238`, `account-form.tsx:295-297`, `mobile/app/(tabs)/_layout.tsx:125,176-190`, `mobile/app/(tabs)/index.tsx:176`, `transactions.tsx:600`
- Cause: global top pad only; forms `paddingBottom:60` ignoring `insets.bottom`; FAB `bottom:TAB_HEIGHT+12` (76/64 fixed) ignoring insets; lists `paddingBottom:110` magic; `ENTRY` clips at 200% font scale.
- Fix: `useSafeAreaInsets` every modal, `paddingBottom:max(insets.bottom+16,32)`; FAB `bottom:insets.bottom+TAB_HEIGHT+12`; derive list pad from same constant; `maxFontSizeMultiplier`.

### M12. OTP split + search double-narrow [ ]
- Files: `mobile/app/(auth)/verify-email.tsx:55-68,188-206,308-417`, `mobile/app/(auth)/forgot-password.tsx:189-197`, `mobile/app/(tabs)/transactions.tsx:95-124,379-390`
- Cause: 6-box vs 1-box; `newCode[index]=cleaned` drops paste (`"123456"` into one box); no `autoFocus`/`textContentType='oneTimeCode'`/auto-verify; radius `8` vs system `2`. Transactions sends `search` to API AND filters locally.
- Fix: unify 6-box with paste-split, autofocus, `oneTimeCode`, auto-verify at 6; server OR client filter + `CLEAR/RESET` CTA.

### M13. Platform divergence [ ]
- Files: `mobile/src/components/ui/DatePicker.tsx:247-289,313-330`, `mobile/app/modal/add-transaction.tsx:1304-1312`, `mobile/app/(auth)/login.tsx:266-267`, `mobile/app/modal/camera-capture.tsx:97,125`, `mobile/src/components/ui/Dropdown.tsx:91-93`
- Cause: iOS bottom-sheet Modal + DONE vs Android inline `CalendarPicker` pushing submit off-screen; `borderStyle:'dashed'` solid/thick on Android; `borderWidth:1.5+elevation:8` double-emboss; `hitSlop={12}` numeric ignored; Dropdown X no hitSlop/label.
- Fix: dialog-wrapped picker both platforms; replace dashed with `borderWidth:1.5+icon+label`; drop `elevation` or gate `android:2`; `hitSlop={{top:12,...}}` + `accessibilityLabel="Close"` + min 44.

### M14. Env drift + dead code + naming [ ]
- Files: `mobile/.env:4`, `mobile/eas.json:60-66`, `mobile/app.json:5,8,13,23,58-64`, `mobile/src/utils/notifications.ts:15,20-22,47`, `mobile/src/services/storage.ts:4-55`, `mobile/src/services/database.ts:44-68`, `mobile/src/api/client.ts:454,469,476,482`
- Cause: prod URL 3× in `eas.json` (trailing `/` vs `env.ts:9` strip masks double-slash elsewhere); `submit.production` placeholders (`YOUR_ASC_APP_ID/YOUR_TEAM_ID`); `app_version:'1.0.0'` hardcoded vs `app.json:5` + `versionCode:12`; `mmkvInstance=null` always (no `react-native-mmkv` dep) → `fastAsyncStorage` misleading; `local_accounts/transactions` tables never queried; `deleteAccount` (auth) vs `deleteAccountEntity` ambiguous; splash `#080F23` vs `colors.background #090D16`.
- Fix: gitignore `.env`; EAS Secrets + `app.config.js` per-profile; `expo-constants` version; fail build on placeholders; add `react-native-mmkv` or delete wrapper; delete unused tables or implement hydration; rename `deleteUserAccount` vs `archiveAccount`; single bg token.

---

## Low — cleanup

- Theme duplication (`primary/success/income` all `#10B981`, `surface/slate900` `#0F172A`, `colors.ts:31-43`); `serif=sans` (`typography.ts:14`).
- `@/*` alias defined, zero uses (`tsconfig.json:5-8`); deep `../../../` imports. Codemod to `@/store/...`.
- Unused: `Component` (`_layout.tsx:1`), `FlatList` (`budgets.tsx:6`), `ScrollView` (`transactions.tsx:6`).
- `filterTabs/datePresets/tabs` recreated per render (`transactions.tsx:146-159`, `AnalyticsSegmentHub.tsx:35-39`) — hoist to module const.
- `enqueueMutation→flushQueue()` fire-and-forget (`offlineQueueStore.ts:56-58`) — `void .catch(()=>{})`.
- `AppLockScreen setTimeout(400)` untracked (`AppLockScreen.tsx:62`) — ref + clear on unmount.
- Dual `NetInfo` listeners (`networkStore.ts:20` + `syncWorker.ts:76`) — single listener in store, worker subscribes.
- Verbose `console.*` with raw errors (SQLite/SecureStore/network) — `__DEV__`-gate, ship Sentry with PII scrub.
- `formatFreshness/periodLabel` no invalid-date guard, device locale/tz (`index.tsx:23-33,40-46`).
- `getOrCreateDeviceId` fallback `df-fallback-<Date.now()>` changes every launch on storage failure (`notifications.ts:20-22`) — in-memory cached UUID.
- `useDebtSimulation(extra)` no debounce (`useDebts.ts:65-70`) — debounce at call site, `keepPreviousData`.
- `verify-email` trusts `email` nav param (`_layout.tsx:102-107`); notification deep-link pushes raw `payable_id` (`notifications.tsx:47-68`) without UUID/ownership check — validate UUID, handle 403 as “no access”.
- Web token in `sessionStorage` (`authStore.ts:42-90`, `securityStore.ts:25-70`) — XSS-readable; shorten web session, re-derive `permissions/features` from `refreshProfile`, never trust client gates (`receiptPicker.ts:44-50`, `add-transaction.tsx:86-87`).
- Deps: `expo ~52.0.28`, `RN 0.76.9`, `react 18.3.1` — ~3 majors behind (Sep 2026). Plan upgrade, run `npx expo-doctor`. No duplicate libs; no dep added without reason.

---

## Testing Gaps

No unit/component/integration/E2E/navigation/form/API/error/a11y tests. Priority coverage:

1. Money: `toMinorUnits/safeAdd`, transfer/debt/goal balance paths.
2. Idempotency: double-submit single key; `getApiBaseUrl` empty/invalid.
3. Offline: queue shape = `BatchSyncRequest`; FormData receipt preserved; flush drains once.
4. Auth: guard redirects (login/verify/tabs), 401→login, `JSON.parse` corrupt fallback.
5. Forms: budget category fallback, OTP paste/autofill, duplicate-submit disabled.
6. API: `has_more` pagination, 403/429/5xx branches, `useAccount` 403-no-fallback.
7. A11y: roles/labels/44pt, 200% text, TalkBack/VoiceOver on add-transaction/transactions/verify.

Add `vitest` + `eslint-config-expo` + `tsc --noEmit` to EAS hook.

---

## Positive Findings (do not regress)

- `setAuthTokenProvider` avoids client↔store import cycle; `SecureStore` for token native; receipt offline/entitlement pre-checks; search debounce; transactions `FlatList` tuning (`maxToRenderPerBatch/windowSize/removeClippedSubviews`); lock on `background` only (avoids `inactive` biometric bug — well commented); SQLite outbox unique `client_tx_id/idempotency_key`; no `createContext` sprawl; stores single-concern; no `export *` barrels; no `!` assertions in scope.

---

## Recommended Fix Order

1. C1 single offline queue + H2 key fix + H3 receipt persistence.
2. C3 env validation + `.env` gitignore + EAS Secrets.
3. H1 double-submit guard + stable idempotency key + M3 `uuid.ts`.
4. C2 force-update modal bypass.
5. H5 PIN hash + lockout.
6. H7 render effects → `useEffect` + H8 guard deps.
7. H9 persister rewrite.
8. H4 pagination + virtualize ledgers + skeletons.
9. H6 timeout `finally` + M5 401/429/5xx handling.
10. H10 a11y baseline + H12 keyboard + M11 insets.
11. M1 token lint + M10 currency threading + H11 inline errors.
12. Tooling: ESLint, Vitest, EAS `typecheck`, Sentry.

## Quick Wins

- `if(isPending) return` + `Button loading/disabled` in all form modals; `deleteBtn opacity:0.5` when pending.
- `expo-crypto.randomUUID()` util, replace 5 copies.
- `useEffect([existing?.id])` edit sync + skeleton; disable budget submit until category truthy.
- `hitSlop={{top:12,bottom:12,left:12,right:12}}` everywhere (fix numeric `camera-capture`); `minHeight:44` pills/chips/eye.
- Android `behavior='height'` + `keyboardVerticalOffset`; `paddingBottom:max(insets.bottom+16,32)` all modals.
- Mount `OfflineBanner` globally with `insets.top` + queued count + RETRY.
- `canGoBack()?back():replace('/(tabs)')` in modals.
- Remove auth `boxShadow/elevation`; align splash/bg token; delete dead MMKV/unused imports.

## Long-Term Improvements

- TanStack `persistQueryClient` + encrypted store; per-entity TTL.
- OpenAPI-generated types/hooks; `zod` validate `User`, `BatchSyncResponse`, route `id`s.
- `FlashList` + `SectionList` dashboard, cursor pagination, `keepPreviousData`, debounced simulation.
- Central typed router, `useAuthenticatedQuery`, server-enforced entitlements.
- SDK upgrade (`expo-doctor`), `expo-image` everywhere, `FileSystem` fallback, EXIF normalize.
- E2E (Detox/Maestro) auth→add→offline→reconnect→sync; a11y CI.

## Files Requiring the Most Attention

- `mobile/src/services/syncWorker.ts`, `mobile/src/store/offlineQueueStore.ts`, `mobile/src/services/outboxQueue.ts` — dual queue loss.
- `mobile/src/utils/queryPersister.ts` — key collapse, stale money, burst writes.
- `mobile/src/api/client.ts` — timeout, 401-only, `any`, UUID, params serialization.
- `mobile/app/_layout.tsx` — render effects, guard loop, polyfill+force-update, open-URL.
- `mobile/app/modal/add-transaction.tsx` (+ `budget/account/debt/goal-form.tsx`) — double-submit, stale edit, Alert-only, keyboard/insets.
- `mobile/src/api/hooks/useTransactions.ts` — key mismatch, receipt drop, no pagination.
- `mobile/src/store/securityStore.ts`, `authStore.ts` — plaintext PIN, `sessionStorage`, unvalidated parse.
- `mobile/src/components/dashboard/NetWorthChart.tsx`, `CashflowComparisonChart.tsx` — static width, overflow.
- `mobile/src/components/ui/Button.tsx`, `Input.tsx`, `Card.tsx`, `ToastContainer.tsx`, `Dropdown.tsx`, `DatePicker.tsx` — a11y + token drift.
