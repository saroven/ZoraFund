# ZoraFund Mobile — Coding Standards

Simple, explicit, predictable, testable. No pattern without a problem.

## TypeScript

- `strict` + `noUnusedLocals` stay on. No `any`, no `@ts-ignore`.
- Money is `number` at rest in the UI but only manipulated via
  `currency.ts`. IDs are strings; do not mix `accountId/transactionId`.
- Validate API shapes at boundaries (`useCategories`-style narrowing),
  never `as unknown as X` to silence a mismatch — fix the type.

## Components / screens

- Components render + interact + compose. No API calls, no money math,
  no validation logic inside JSX files — call domain functions.
- Screens coordinate: hooks, navigation, layout. Read top-to-bottom.
- Shared UI lives in `src/components/ui/` (`Button`, `Card`, `Input`,
  `QueryState`, `ModalSheet`). Do not clone a primitive per screen.
- Every pressable: `accessibilityRole/Label`, `hitSlop` toward 44pt,
  visible (non-color-only) state. Minimum text 11px.

## State

- Server → `useQuery`/`useMutation` in `src/api/hooks/*` with explicit
  `queryKey` and documented invalidation in `onSettled`/`onSuccess`.
- `useEffect` only to synchronize with an external system (network
  listener, auth bootstrap). Derived values compute during render.
- No new Zustand store without a reason written in the PR. No
  `appStore`. No server snapshots in stores.

## Async / errors

- Every mutation defines loading/disabled UI + `isPending` early-return
  + error mapping via `getErrorMessage` (never raw backend JSON to users).
- No `catch {}` without a comment stating why ignoring is safe.
- No `setTimeout` to fake async work. Retry/backoff lives in the queue,
  not in screens.

## Validation (three layers)

1. UI (`moneyValidation.ts`) — immediate messages, mirrors backend.
2. API schema (backend FormRequests) — request correctness.
3. Domain/DB (backend services, `decimal(12,2)`, transactions) — truth.

If backend limits change, update `moneyValidation.ts` in the same change.

## Money

- `validateAmountText` before `parseValidatedAmount`. Never bare
  `Number()/parseFloat()` on money input.
- Backend ceilings: amount max 9,999,999,999.99, min 0.01 (goal target
  min 1, rate 0–100). Duplicated in `moneyValidation.ts` — keep in sync.

## Lists / navigation / styling

- Large collections → `FlatList` (`maxToRenderPerBatch=15`,
  `windowSize=7`). Never `ScrollView + map` for data.
- Typed routes only; no raw string pushes to routes missing from
  `src/navigation/routes.ts` — add the route entry instead.
- Tokens (`theme/`) over magic numbers. No new token without removing
  a hardcoded duplicate somewhere.

## No fake implementations

No fabricated IDs/tokens, no hardcoded balances, no simulated success.
Incomplete work is explicit (throw/message), never convincing UI over
nothing. (Push tokens: `notifications.ts` still fabricates
`device-*` IDs — remove when real `expo-notifications` lands.)
