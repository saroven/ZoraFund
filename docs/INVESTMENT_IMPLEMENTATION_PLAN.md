# Investment Module — Revised Implementation Plan (v2, from zero)

Status: development phase, full independence. Cash-only v1, no margin.
Role: tracking companion, not broker. No brokerage affiliation.

## 1. Locked decisions

- No margin lending in v1. `BrokerageAccount.type = cash` only. Buy requires `total <= liquid_balance`. Margin fields deferred, schema leaves room.
- Client knows only brokerage commission. System auto-applies AIT + laga as config constants.
- Data in: manual ticket + CSV/contract-note import + CDBL e-statement/SMS paste. No broker API, no CDBL API.
- Prices: manual + nightly EOD close (DSE archive) + weekly MF NAV. No real-time feed.
- Ledger-backed: every buy debits liquid, every sell/dividend/maturity credits liquid via LedgerService + Transaction. No virtual money. Reversal by compensating entry.

## 2. Fee model (final)

Per equity execution, turnover = qty * price:

- `brokerage = turnover * brokerage_rate` — input per account, default 0.004 (0.40%, range 0.0025-0.005). Only field client enters.
- `ait = turnover * ait_rate` — default 0.0005 (0.05% NBR turnover tax, FY26 proposal 0.03% pending). Read-only.
- `laga = turnover * laga_rate` — default 0.00025 (0.025% DSE, both sides). Exceptions: block/DVP >=50L 0.000125, bond Tk50 flat — handle via `trade_kind` override.
- `net_buy = turnover + brokerage + ait + laga` → debited, `unit_cost = net_buy / qty`
- `net_sell = turnover - brokerage - ait - laga` → credited
- Breakeven: `buy_price*(1+buy_fee%) / (1-sell_fee%)`

Config table `MarketConfig(ait_rate, laga_rate, laga_block_rate, bond_fee)` so BSEC changes need no code deploy. MF/FDR skip AIT/laga.

## 3. Domain (minimal, event-based)

- `BrokerageAccount`: ONE per user (unique user_id) — label, broker_name, client_code, bo_id nullable 16-digit, fee_rate, cash-only. Setup-once identity, edited in place.
- `Instrument`: symbol+exchange unique (DSE/CSE/NAV/BANK), category A/B/G/N/Z, sector, marginable bool (for future gate only)
- `HoldingLot`: account+instrument, qty(20,8), unit_cost, trade_date, status settled/closed. Immutable qty.
- `TradeExecution`: side buy/sell, qty, price, brokerage/ait/laga/net, executed_at, reference hash unique(user_id,reference). Buy links new lot; sell splits FIFO via `ExecutionAllocation(execution_id, lot_id, qty, cost_sold)`.
- `CorporateAction`: type cash/stock/split/right/bonus, ratio, cash_per_share, record_date, status. Cash → IncomePayout (gross/tds/net to liquid). Stock → new 0-cost lot.
- `IpoApplication`: instrument, amount_blocked (not debited), status applied/allotted/refunded → allotment creates lot.
- `FixedIncome`: bank, principal, rate, start/maturity, payout_freq, accrued (view), status open/matured/broken. Interest at marginal tax, no fee engine.
- `PriceSnapshot`: instrument+date unique, close/nav, source manual/dse-csv/amc.

Invariants: sell_qty <= settled_qty; sell_date <= today;scoped exists(user_id); lock lot+account rows; reference = md5(user+bo+date+symbol+qty+price+side).

## 4. Pages (segregated, flat sidebar + in-module tabs)

- `Overview` (KPIs + identity + allocation + CGT) · `Holdings` (by symbol + category + prices) · `Trades` (executions + ticket + void) · `Income & IPO` · `Fixed Income` · `Import` (CSV + CDBL SMS) · `Settings` (AIT/laga) · `Show` (per-account drill-down)
- Shared `InvestNav` tab row + `types.ts`. Sidebar keeps one `Investments` entry.

## 5. Data acquisition (no affiliation)

1. Manual ticket (P0) — covers 80%.
2. CSV import `date,symbol,qty,price,side,broker` with hash dedup; re-import idempotent.
3. CDBL paste: monthly e-statement email (free) + daily SMS after 7pm (`SYMBOL qty Cr/Dr`) + web inquiry (Tk200/yr) → text parser to prefill ticket, user confirms.
4. Prices: nightly job fetches DSE day-end close only for held symbols; MF NAV weekly from AMC pages/LankaBD; FDR/GSEC rates manual config.

## 5. Build order

P0 skeleton (2d): migrations, models, policies, routes, empty pages, MarketConfig seeder.
P1 equity core (5d): ticket with fee preview, FIFO engine, holdings grouped by symbol, summary invested/current/unrealized/realized, ledger link. Tests: FIFO split, over-sell 422, fee math, balance sync.
P2 income+IPO (3d): actions + payouts + IPO block/refund. Tests: dividend credit, bonus lot, refund unblock.
P3 fixed income+import (4d): FDR accrue/mature/break + CSV/CDBL import. Tests: accrual, premature penalty, dedup.
P4 prices+reports (3d): price job, allocation by type/sector, 50L CGT meter, net-worth include, IT-10B CSV.

## 6. Acceptance

- 100x Tk50 @0.4% → net_buy 5023.75, unit_cost 50.2375, liquid debited same + Transaction row.
- Partial sell FIFO: proceeds net of fees, realized = net - cost_sold, over-sell rejected.
- CSV re-upload creates zero duplicates. Delete = soft-delete + reversal entry.
- Net worth = liquid + settled holdings@close + MF@NAV + FDR principal+accrued - debt.
- Z-category badge shown, block/bond laga override works, margin buy impossible by validation.

## 7. Future scope (deferred)

- Margin lending: `BrokerageAccount.type=margin`, loan principal + daily interest accrual, 1:1 cap, Tk300k minimum, A/B + P/E≤40 gate, 50% margin-call / 25% forced-sale warnings, dedicated margin ledger. Per BSEC Margin Rules 2025 (rev Aug 2026).
- Live prices / broker auto-sync / T+ settlement clearing / CDBL API.
- XIRR/TWRR vs DSEX benchmark, Shariah margin variant.
