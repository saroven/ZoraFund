# Debt Payoff Simulator ("Debt Strategy Lab")

A what-if planner on the Liabilities page (`debts.index`) that compares the
snowball and avalanche payoff strategies side-by-side using the user's real,
active debts. Opened via the **Simulator** button next to "Add Liability".

## How it works

The user enters an **extra monthly payment** (on top of all minimums). The
backend simulates month-by-month amortisation for both strategies and returns
the full projection. The simulation is pure math — no database writes.

- **Snowball** — attacks the lowest balance first (quick wins, momentum).
- **Avalanche** — attacks the highest APR first (mathematically cheapest).

Each simulated month:

1. Interest accrues on every unpaid balance (`balance × APR ÷ 12`, rounded to 2dp).
2. Minimums are paid on all unpaid debts.
3. The remainder (extra + freed minimums from cleared debts) goes to the
   target debt — so the total monthly payment stays constant and the payoff
   accelerates as debts fall.

## What the user sees

- **Two verdict cards**: months to debt-free, debt-free date, total interest —
  with **Faster** / **Less interest** badges on the winner (hidden on ties).
- **Balance-over-time chart**: slate line = snowball, emerald line = avalanche,
  with a hover tooltip. Hidden when there is nothing meaningful to plot.
- **Payoff order per strategy**: ranked kill-list showing which debt clears in
  which month (plus calendar date) and how much interest each debt costs.
- **Warning state**: amber box when minimums don't cover monthly interest,
  asking the user to raise the extra payment.
- **Empty state**: dashed-box message when no active liabilities exist.

The layout is scroll-free on desktop: strategy cards on top, chart and payoff
orders side-by-side below (stacked on mobile, where the modal scrolls).

## API

`GET debts/payoff-simulation?extra=5000` → JSON (policy-gated via
`DebtPolicy@viewAny`; `extra` validated `numeric|min:0|max:100000000`):

```json
{
  "snowball": {
    "strategy": "snowball",
    "feasible": true,
    "months": 9,
    "debt_free_date": "Jun 2027",
    "total_interest": 7141.0,
    "total_paid": 167141.0,
    "starting_total": 160000.0,
    "payoff_order": [
      { "id": "...", "name": "Car Loan", "payoff_month": 8, "interest_paid": 4086.0 }
    ],
    "series": [{ "month": 0, "balance": 160000.0 }]
  },
  "avalanche": {}
}
```

## Engineering

- `app/Modules/Debt/Services/PayoffSimulatorService.php` — pure
  `simulate(array $debts, float $extraMonthly, string $strategy)` function.
  Capped at 600 months; detects negative amortisation (closing balance ≥
  opening balance) and returns `feasible: false` instead of looping forever.
  Zero balances return a zero-month plan; zero budget is immediately infeasible.
- `app/Modules/Debt/Requests/SimulatePayoffRequest.php` — validates `extra`.
- `DebtController::simulation()` + `debts.simulation` route (registered before
  the resource route).
- `resources/js/Pages/Debts/Components/PayoffSimulator.tsx` — self-contained
  modal (5xl) following the `SettleRecurringModal` pattern; fetches JSON with
  350ms debounce and request cancellation (same pattern as `QuickSearch`).
- UI follows module conventions: `form-select`/currency input styling matches
  the Debt forms, severity tones match `PriorityInsightsWidget`, chart tooltip
  matches the category breakdown tooltip.

## Tests

- `tests/Unit/PayoffSimulatorTest.php` (7 tests, no DB): strategy ordering,
  avalanche costs no more interest than snowball, extra shortens payoff,
  zero-budget and negative-amortisation infeasibility, exact 10-month payoff
  for an interest-free loan, empty-input plan.
- `tests/Feature/DebtTest.php` (+3 tests): endpoint returns both strategies
  with correct order, guest gets 401, negative `extra` gets 422.

## Limitations

- Assumes minimums, extra, and APRs stay constant for the whole projection.
- Variable-rate loans, missed payments, fees, and new borrowing will drift
  from the projection. This is stated in the modal itself.
