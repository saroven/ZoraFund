# ZoraFund — Domain Rules (money, currency, dates)

Authoritative for both mobile and backend contributors. Backend database
types are the ground truth; mobile mirrors them.

## Money representation

| Layer    | Representation                              |
|----------|---------------------------------------------|
| Database | `decimal(12,2)` for ALL money columns       |
| Backend  | `decimal:2` casts, `(float)` only at edges  |
| API      | Decimal strings (never float math as truth) |
| Mobile   | Integer minor units inside `currency.ts`    |

- Precision: per-currency scale — 0 (JPY/KRW/VND/…), 2 (default),
  3 (BHD/KWD/OMR/…). See `decimalsForCurrency`.
- Rounding: half-up at minor-unit conversion (`toMinorUnits`).
- Ceilings: single amount ≤ 9,999,999,999.99; `toMinorUnits` throws past
  `MAX_SAFE_INTEGER`.
- Forbidden: `0.1 + 0.2`-style float accumulation for balances, totals,
  percentages, chart nets. Use `safeAdd/safeSub/safeMul/safeDiv/
  safePercentOf`.

## Operations (backend = truth)

- Transfer/deposit/payment: single `DB::transaction` + `lockForUpdate`
  via `LedgerService`. Mobile must never compose atomicity from
  multiple API calls.
- Deposit caps at goal target; debt payment clamps overpay; recurring
  settlement dedups on `reference = REC-{id}-{date}`.
- Every money mutation is idempotent (`Idempotency-Key`, per-user cache
  key, 24h replay). UI `isPending` guards are NOT idempotency.

## Currency

- Display via `formatCurrency` with per-currency fraction digits.
- Parse via `parseCurrencyString` (strict: rejects `--12`, `12.34.56`,
  `Infinity`; accounting `(…) ` is negative). Never trust its `0`
  for empty-vs-invalid — validate first (`moneyValidation.ts`).
- Compact display: `k` keeps 1 decimal (`1.5k`); `<1000` rounds.

## Dates

- `YYYY-MM-DD` = date-only (local calendar day, never `new Date(str)`
  UTC-midnight conversion). Timestamps = ISO-8601 with timezone.
- Backend: `transaction_date before_or_equal:today`;
  recurring `end_date after_or_equal next_due_date` (mirrored in
  `validateDateOrder`).
- Missing dates must render as empty/—, never "now".
- Test Asia/Dhaka plus one western timezone for any date change.
