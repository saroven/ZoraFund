# Mobile Remediation Plan — ZoraFund Expo App

Date: 2026-09-16
Source: `docs/MOBILE_AUDIT.md` (C1-C3, H1-H13, M1-M14)
Non-goals: no redesign, no new deps without justification, no behavior change except where flagged as bug.
Working agreement: fix in phase order. Do not skip Phase 0. Each task lists files, steps, acceptance criteria, verification.

Status: `[ ]` = open. Check off only when code + test + manual verify are done.

---

## Phase 0 — Safety net + env hygiene (0.5-1 day, unblocks everything)

### 0.1 Add lint / typecheck / unit runner [ ]
- Files: `mobile/package.json:5-11`, new `mobile/eslint.config.js`, `mobile/vitest.config.ts`
- Steps:
  1. Add `eslint-config-expo`, `eslint`, `vitest`, `@testing-library/react-native` (dev only).
  2. Scripts: `"lint": "eslint .", "typecheck": "tsc --noEmit", "test": "vitest run"`.
  3. Enable `noExplicitAny: warn`, `noUnusedLocals: true` in `mobile/tsconfig.json`.
  4. Wire EAS `postinstall`/CI to run `lint + typecheck + test`.
- Accept: `npm run lint && npm run typecheck && npm test` pass on clean tree.
- Verify: `node ./node_modules/typescript/bin/tsc --noEmit` (already passes — must stay green).

### 0.2 Fix env handling + stop leaking prod URL [x] (code done 2026-09-16; EAS Secrets migration open) (covers C3, M14)
- Files: `mobile/src/config/env.ts:7-16`, `mobile/src/api/client.ts:258`, `mobile/.env:4`, `mobile/.env.example`, `mobile/eas.json:12-44`, `.gitignore`
- Steps:
  1. `getApiBaseUrl()`: throw in `__DEV__` if empty; `console.error` + blocking startup screen in release; validate `^https:` in release (allow `http://10.0.2.2` only if `__DEV__` + Android).
  2. Gitignore `mobile/.env`; keep `mobile/.env.example` with `http://localhost:8000` placeholder only.
  3. Remove `env.EXPO_PUBLIC_API_URL` from `eas.json`; move prod/staging URLs to EAS Secrets per profile.
  4. Read `app_version` from `expo-constants` instead of hardcoded `mobile/src/utils/notifications.ts:47`.
  5. Fail build if `YOUR_ASC_APP_ID` / `your-apple-id@example.com` placeholders present (`eas.json:60-66`).
- Accept: unset env → explicit startup error, never silent `fetch('/api/...')`; `git status` shows no `.env`; dev never hits prod by default.
- Verify: delete `.env` → dev boot shows config error; `rg EXPO_PUBLIC_API_URL eas.json` empty; prod build uses secret URL.

---

## Phase 1 — Data integrity (1-3 days, highest risk)

### 1.1 Single offline queue [x] (code done 2026-09-16; table-drop migration + contract test open) (covers C1)

### 2.1 PIN hashing + lockout [x] (code done 2026-09-16) (covers H5)

### 2.2 Force-update blocking modal [x] (code done 2026-09-16) (covers C2)
- Files: `mobile/src/store/offlineQueueStore.ts:34-113`, `mobile/src/services/outboxQueue.ts:28-135`, `mobile/src/services/syncWorker.ts:14-89`, `mobile/app/_layout.tsx:49,156-163`, `mobile/src/api/hooks/useTransactions.ts:44,119,165`
- Decision: keep SQLite `outboxQueue` as source of truth (durable, unique `client_tx_id`/`idempotency_key`). Delete AsyncStorage queue or demote to read-only view.
- Steps:
  1. Add `enqueueOutbox({endpoint, payload, receiptUri?})` used by all mutation hooks.
  2. Single `flushOutbox(queryClient)` sending `BatchSyncRequest {mutations: [...]}` — remove `{transactions} as any` cast in `syncWorker.ts:43`.
  3. One NetInfo listener (in `networkStore`); worker subscribes to store (removes `networkStore.ts:20` + `syncWorker.ts:76` duplication).
  4. Move `initDatabase/restoreQueryCache/setupPersister/initSyncWorker` from render (`_layout.tsx:140-164`) into `useEffect` with cleanup return.
  5. Delete dead path + dead tables (`local_accounts/local_transactions` in `database.ts:44-68`) or implement hydration — do not leave both.
- Accept: airplane-mode create → single row in one queue; reconnect → one `syncBatch` with correct shape; no duplicate; no 422.
- Verify: unit test payload shape vs OpenAPI; manual: offline create 3 tx → online → server has 3, queue empty; `rg "transactions: payloadMutations" mobile/src` empty.

### 1.2 Double-submit + idempotency [x] (code done 2026-09-16; per-form stable key open) (covers H1, M3)
- Files: `mobile/app/modal/add-transaction.tsx:106-110,178-274`, `mobile/app/modal/account-form.tsx`, `budget-form.tsx`, `debt-form.tsx`, `goal-form.tsx`, `mobile/src/api/client.ts:291-293,863-869`, new `mobile/src/utils/uuid.ts`
- Steps:
  1. New `uuid.ts` using `expo-crypto.randomUUID()`; replace 5 `Math.random` copies (`client.ts`, `offlineQueueStore.ts`, `outboxQueue.ts`, `toastStore.ts`, `notifications.ts`).
  2. `handleSubmit`: `if (createMutation.isPending || updateMutation.isPending) return;` + `Button loading={isPending} disabled={isPending}`.
  3. Generate idempotency key once per form instance (`useRef`), reuse on retry; `request()` only mints if caller did not supply.
  4. Adjacent `deleteBtn` gets `opacity:0.5` when `isPending`.
- Accept: rapid double-tap = 1 server row; retry after timeout reuses key.
- Verify: manual double-tap test on slow network; unit test `uuid` uniqueness; `rg "Math.random" mobile/src` empty (except tests).

### 1.3 Optimistic cache keys [x] (code done 2026-09-16) (covers H2)
- File: `mobile/src/api/hooks/useTransactions.ts:59-95,128-155,174-198`
- Steps: `cancelQueries({queryKey:['transactions']})` + `get/setQueryData(['transactions', params])` (pass `params` through `onMutate` context) or `setQueriesData`. Same for update/delete.
- Accept: with active filter, create shows optimistically; error rolls back to same filtered list.
- Verify: filter → create → row appears; force error (airplane) → rollback correct.

### 1.4 Offline receipt preservation [ ] (covers H3, M8-partial)
- Files: `mobile/src/api/hooks/useTransactions.ts:41-58`, `mobile/src/utils/receiptPicker.ts:83-97`, `mobile/src/services/outboxQueue.ts`
- Steps:
  1. Outbox row stores `receiptUri + mimeType + filename` alongside JSON payload (never `JSON.stringify(FormData)`).
  2. `flushOutbox` uploads receipt after tx sync; explicit UI copy “Receipt will upload on reconnect” when offline-with-receipt.
  3. `fileSize` unknown (Android `undefined`) → `FileSystem.getInfoAsync(uri)` fallback; allowlist `jpeg/png/webp/pdf`.
- Accept: offline tx + receipt → reconnect → tx has receipt; no silent drop.
- Verify: offline create with photo → online → `receipt_url` present.

---

## Phase 2 — Auth / security / networking (1-2 days)

### 2.1 PIN hashing + lockout [ ] (covers H5)
- File: `mobile/src/store/securityStore.ts:114-121,201-208`
- Steps: store `SHA256(pin + deviceSalt)` (salt in SecureStore, generated once); `verifyPin` compares hash; add `failedAttempts, lockedUntil`; exponential backoff; wipe after 10 fails; keep only `hasPin` in memory.
- Accept: SecureStore dump yields no usable PIN; 10k brute force infeasible via UI.
- Verify: set PIN → inspect SecureStore → hash only; 5 wrong → delay; 10 wrong → wipe + logout.

### 2.2 Force-update blocking modal [ ] (covers C2)
- Files: `mobile/app/_layout.tsx:64-84`, `mobile/src/utils/alertPolyfill.ts:8-99`
- Steps: replace `Alert.alert` force-update with dedicated `ForceUpdateModal` (`dismissable:false`, no polyfill path); `Linking.openURL` allowlisted to `play.google.com/*`, `apps.apple.com/*`, `zorafund.com/*` + `canOpenURL` + try/catch.
- Accept: force_update=true → cannot dismiss, cannot use app until update; polyfill changes cannot regress it.
- Verify: mock `getAppConfig force_update:true` → modal blocks; tap Update → store URL opens.

### 2.3 `request()` hardening + status handling [x-partial] (timeout/signal/ApiError done 2026-09-16; 401 dedupe + 429/5xx open) (covers H6, M5)
- File: `mobile/src/api/client.ts:272-342`
- Steps:
  1. `try/finally {clearTimeout}`; compose caller signal via `AbortSignal.any` or skip internal controller when external signal present.
  2. Dedupe 401 logout (in-flight flag); skip server `POST logout` when offline; call `unauthorizedHandler()` once.
  3. Map `err.status`: 403 → upgrade/no-access copy, 429 → respect `Retry-After` + cooldown copy, 5xx → retry button copy. Retry only idempotent GETs with backoff; stop blind `retry:2` on 4xx (`_layout.tsx:146-151` → per-query config).
  4. `URLSearchParams(params as any)` → strip `undefined/null`, serialize arrays as repeated keys (`client.ts:497,506`).
  5. Replace `err:any` with `ApiError extends Error {status:number; errors:Record<string,string[]>|null}`.
- Accept: no timer pile-up on flaky net; single logout toast on 401 storm; 429 shows cooldown.
- Verify: unit test timeout + abort; manual 401/429/500 matrix.

### 2.4 Auth guard + startup sequence [ ] (covers H8, H7-partial)
- File: `mobile/app/_layout.tsx:37-115`
- Steps:
  1. Dep on `segments.join('/')` (not array identity); early-return `!appReady||isLoading`; preserve deep-link via `params:{email, redirect:segKey}`.
  2. Move `registerDeviceToken()` from layout effect to login success + push-token change only.
  3. Fix `[]` effect deps (`initializeNetworkListener/initializeSecurity/lockApp/initializeAuth`) or disgarding with stable refs + `exhaustive-deps` lint.
  4. `+not-found.tsx` branches by `isAuthenticated`; modal `router.back()` → `canGoBack()?back():replace('/(tabs)')` (apply to all `app/modal/*.tsx` success/close paths).
- Accept: no login→verify→tabs flicker; deep-link `/modal/debt-detail?id=X` preserved through verify; no token spam (1 registration per login).
- Verify: manual auth matrix (logged-out/in-unverified/in-verified × deep-link/modal/back).

---

## Phase 3 — Cache / lists / perf (2-3 days)

### 3.1 Persister rewrite [ ] (covers H9)
- File: `mobile/src/utils/queryPersister.ts:1-79`
- Steps: key `JSON.stringify(queryKey)`, restore full tuple; per-domain TTL (dashboard 5m, transactions 1h, never 7d for money); exclude or encrypt balances (SecureStore/SQLite, never plain AsyncStorage); debounce 1s / per-key writes; add `buster` version; wipe persister file on logout (`useAuth.ts` clears client but not file today).
- Accept: boot shows fresh balances; page-2 key never collides with page-1; large ledger does not exceed quota.
- Verify: paginate → kill → relaunch → correct pages; 7-day-old cache not served for dashboard.

### 3.2 Pagination + virtualization [ ] (covers H4, M7)
- Files: `useTransactions.ts:7-21`, `transactions.tsx:310-394`, `index.tsx:50-164`, `UpcomingCommitmentsWidget.tsx:63-103`, all ledger tabs
- Steps:
  1. `useTransactions` → `useInfiniteQuery` with `getNextPageParam` from `meta.pagination.has_more`.
  2. `FlatList/FlashList` everywhere (`getItemLayout`, `initialNumToRender={12}`, `maxToRenderPerBatch`, `windowSize={7}`); `SectionList` for dashboard (header = Hero+Analytics).
  3. Stable keys: always `client_tx_id`/optimistic UUID at creation; never `idx` fallback (`transactions.tsx:312`, `index.tsx:147`).
  4. One source for search (server OR client, not both); `useMemo` totals; `keepPreviousData`; empty state gets `CLEAR SEARCH` + `RESET DATE`.
  5. Per-card shimmer skeletons matching Hero/ledger geometry (replace full-screen spinner only).
- Accept: 1000-row ledger scrolls at 60fps on low-end Android; page 2 loads on scroll; totals stable.
- Verify: profiler + manual large-account test; `onEndReached` fires once per page.

### 3.3 Image pipeline [ ] (covers M8)
- Files: `add-transaction.tsx:628,643`, `transaction-detail.tsx:351-363`, `imageUrl.ts:9-25`, `camera-capture.tsx:36-40`
- Steps: `expo-image` `memory-disk` + placeholder + `onError → FileText` + retry; `resolveMediaUrl` via `new URL().pathname + apiBase`, return `null` (not `''`), reject non-`/storage/`; EXIF normalize after `skipProcessing`.
- Accept: broken URL shows icon, never blank box or `uri:''` warning.
- Verify: 404 URL, offline reopen, sideways OEM photo.

---

## Phase 4 — Forms / UX consistency (1-2 days)

### 4.1 Inline validation + edit sync [ ] (covers H11, M12-partial)
- Files: `account/budget/debt/goal-form.tsx`, `add-transaction.tsx:178-274`, `verify-email.tsx`, `forgot-password.tsx`
- Steps:
  1. All modal forms use `Input error={fieldErrors.x}`, `onBlur` + submit validation, `ref.focus()` first invalid; `Alert` only for server errors.
  2. `useEffect([existing?.id])` sync for edits + loading skeleton; budget submit disabled until `selectedCategoryId` truthy.
  3. OTP: unify 6-box, paste-split, `autoFocus`, `textContentType='oneTimeCode'`, auto-verify at 6, radius `2`.
- Accept: edit never shows blank overwritable form; validation never hides context behind dialog.
- Verify: open edit on slow net → skeleton → filled; paste `123456` fills all boxes.

### 4.2 Destructive + session UX [ ] (covers M9)
- Files: `TransactionItem.tsx:70-82`, `debts.tsx:32-44`, `goals.tsx:37-53`, `ToastContainer.tsx:103-207`
- Steps: all destructives via `useToastStore.confirm({isDestructive, confirmText, cancelText})`; disable while pending; global `401 → toast + replace('/(auth)/login')`; per-screen error card with RETRY.
- Accept: single delete copy/order/loading everywhere; expired token never looks like “no data”.

### 4.3 Currency / dates / deep-links [ ] (covers M10, M6-partial)
- Files: `TransactionItem.tsx:127`, `DebtCard.tsx:58`, `HeroBalanceCard.tsx:81`, `currency.ts`, `dates.ts`, `notifications.tsx:47-68`
- Steps: thread `currency={user.currency ?? account.currency ?? 'BDT'}`; mask without symbol; `date-fns-tz` with `user.timezone`; clamp future relative to `In Xd`; notification `payable_id` UUID-validate + 403 “no access” state; `verify-email` reads email from session, not nav param.
- Accept: USD user never sees `৳`; future tx never says “Just now”.

---

## Phase 5 — A11y + platform + visual tokens (1-2 days, parallelizable after Phase 1)

### 5.1 A11y baseline [ ] (covers H10)
- Files: `Button.tsx`, `Input.tsx`, `Card.tsx`, all row/card/dashboard components
- Steps: `role="button"`, `accessibilityLabel/Hint` on every interactive; `accessible={false}` on decorative icons + `//` prefix (`HeaderTag.tsx:18`); keep `role="header"`; error `liveRegion="polite"`; `OfflineBanner role="alert"`.
- Accept: TalkBack/VoiceOver completes add-tx, filter, OTP flows; `rg accessibilityLabel mobile/src` >> 5 hits.

### 5.2 Touch targets + keyboard + insets [ ] (covers H10, H12, M11, M13)
- Steps: 44×44 min (visual 28 inside 44 via `hitSlop 12`, `gap>=8`); fix `hitSlop={12}` numeric → object; `behavior={ios?'padding':'height'}` + `keyboardVerticalOffset`; every modal `paddingBottom:max(insets.bottom+16,32)`; FAB `bottom:insets.bottom+TAB_HEIGHT+12`; `maxFontSizeMultiplier:1.3` smoke at 200%.
- Accept: no CTA under keyboard/home-indicator/FAB on SE + Pixel + iPad.

### 5.3 Token lint [ ] (covers M1)
- Steps: radii → `2`; remove `boxShadow/elevation` except toast/dropdown `4-8`; `spacing.*`/`borderWidth.*` tokens; `colors.info/surfaceDeep`; align splash `#080F23` → `colors.background`; codemod `rg "borderRadius: (4|6|8|12|16)"`, `rg "width: (25|28)"`, `rg "formatCurrency\(.*'BDT'"`, `rg "#[0-9a-fA-F]{3,6}"` outside theme → empty.
- Accept: screenshots match on iOS + Android; no raw hex outside `colors.ts`.

### 5.4 Platform parity [ ] (covers M13)
- Steps: dialog-wrapped DatePicker both platforms; replace `dashed` upload box; gate `elevation`; tablet breakpoints (`isPad?640:480`, `>768` two-col dashboard); `useWindowDimensions` chart (covers H13).
- Accept: rotation/foldable/split-screen smoke passes; verify matrix below.

---

## Verification matrix (run before each release)

- Devices: iPhone SE (320pt), large iPhone, Pixel/Samsung (gesture nav), tablet/iPad.
- States: fresh install, kill/relaunch, airplane → online, slow 3G, 401 expired, 429, 500, denied photo/camera, empty ledger, 1000-row ledger, 200% text, landscape, split-screen.
- Flows: register → verify (paste/autofill) → login → add-tx (double-tap) → offline tx + receipt → reconnect → sync → edit (slow net) → delete (confirm) → logout-all → deep-link modal → force-update.
- Commands: `npm run lint`, `npm run typecheck`, `npm test`, `npx expo-doctor`.

## Risks / non-goals

- Deleting a queue system touches all mutation hooks — do Phase 1 on a feature branch with backend contract test (`BatchSyncRequest` fixture) to avoid 422 rollout.
- PIN migration: existing plaintext PINs must be re-hashed on next unlock (hash-on-verify, then replace).
- Persister format change needs `buster` bump + logout wipe, else old `[key]` entries linger.
- SDK upgrade (`expo 52 → current`) is explicitly out of scope until Phases 0-3 are green.

## Done definition (per task)

1. Code changed in listed files only, no drive-by refactor.
2. Unit test added for logic (shape/key/timeout/uuid/currency/env).
3. Manual verify row checked on iOS + Android (note device + OS in PR).
4. `lint + typecheck + test` green; no new `any`, no new magic string/number, no new raw nav string.
