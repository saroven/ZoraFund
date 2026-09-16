# Personal Wealth Management System (PWMS) — Architecture & Future Roadmap

## System Architecture

PWMS is built using a **Modular Domain-Driven Design (DDD)** pattern on Laravel 13 with Inertia.js (React) and Vanilla CSS/Tailwind typography. Each module is self-contained under `app/Modules/`.

```
app/Modules/
├── Account/      # Bank, Cash, and E-Wallet Liquid Capital Holdings
├── Budget/       # Monthly Category Spending Budget Rules & Variance Analysis
├── Debt/         # Liabilities, Credit Obligations, Interest (APR) Tracking
├── Goal/         # Financial Savings Goals, Target Dates & Progress Trajectory
├── Insight/      # Automated Financial Health Insights & Recommendations
├── Report/       # Analytics Hub, Printable Views & CSV Export Engine
├── Snapshot/     # Historical Net Worth Snapshot Time-Series
├── Transaction/  # Income & Expense Ledger Activity & Categories
└── User/         # User Authentication, Security & Preferences
```

---

## Completed Features & Report Hub

### 1. Core Modules
- **Account Management**: Liquid accounts (Bank, E-Wallet, Cash) with real-time balance aggregation.
- **Transaction Ledger**: Complete income/expense tracking with category classification.
- **Debt & Liabilities**: Principal, APR %, minimum payment, and payoff tracking.
- **Budgeting Engine**: Monthly category budgets with `good`, `warning`, `exceeded`, and `unbudgeted` status alerts.
- **Goals Trajectory**: Savings target progress tracking with `on_track`, `lagging`, `overdue`, and `completed` flags.
- **Historical Snapshots**: Automated net worth snapshots for trend chart visualisations.

### 2. Export & Reporting Engine (Browser Print & CSV)
All reports feature browser-native printing (`window.print() / Save as PDF`) with compact print typography and direct CSV dataset downloads:

| Report Name | Print View | CSV Export | Description |
| :--- | :---: | :---: | :--- |
| **Financial Position** | ✅ | ✅ | Audited Balance Sheet (Liquid Assets vs. Liabilities) |
| **Income Tax Valuation** | ✅ | ✅ | Official Tax & Net Wealth Certificate (IT-10B format) |
| **Budget Performance** | ✅ | ✅ | Target vs. Actual Category Spending Variance Analysis |
| **Goals Trajectory** | ✅ | ✅ | Savings target progress and completion estimates |
| **Liabilities Audit** | ✅ | ✅ | Detailed debt obligations, APR rates, and lender breakdown |
| **Full Ledger** | ✅ | ✅ | Complete transaction activity history with filters |

---

## Future Feature Roadmap

```mermaid
timeline
    title PWMS Future Feature Development Roadmap
    Phase 1 (Completed) : Liquid Assets & Debts : Budget & Variance Engine : Goals Progress Tracker : Browser Print & CSV Hub
    Phase 2 (Upcoming) : Recurring Bills Tracker : Investment Portfolio : Emergency Fund Calculator
    Phase 3 (Future) : Multi-Currency Engine : Predictive Cashflow Forecasting : Tax Optimization Rules
```

### Phase 2: Wealth Automation & Asset Expansion

#### 1. Recurring Subscriptions & Scheduled Bills Tracker Module (`app/Modules/Recurring`)
- **Objective**: Prevent recurring subscription leakage and automate bill tracking.
- **Key Features**:
  - Subscription registry (Netflix, Cloud Hosting, Utility Bills, Rent, Insurance).
  - Due-date reminders and automated transaction creation upon confirmation.
  - Monthly & annual subscription cost audit breakdown.

#### 2. Investment Portfolio & Asset Allocation Module (`app/Modules/Investment`)
- **Objective**: Comprehensive tracking of non-liquid wealth and investment yields.
- **Key Features**:
  - Asset classes support: Fixed Deposits (FDR), Stocks/Equities, Mutual Funds, Gold, Real Estate, Crypto.
  - Target vs. Actual Asset Allocation rebalancing dashboard.
  - Capital gain & annual yield ROI analytics.

#### 3. Emergency Fund Runway & Financial Health Score Engine (`app/Modules/HealthScore`)
- **Objective**: Measure financial resilience and risk coverage.
- **Key Features**:
  - Emergency Fund Runway Calculator (Months of living expenses covered by liquid cash).
  - Debt-to-Income (DTI) Ratio and Liquidity Coverage Ratio.
  - Composite Financial Health Score (0-100 Rating).

---

### Phase 3: Intelligence & Global Expansion

#### 1. Multi-Currency Engine (`app/Modules/Currency`)
- Multi-currency support (BDT, USD, EUR, GBP) with real-time exchange rate updates via FX API.
- Automatic conversion to base currency for Net Worth aggregation.

#### 2. Predictive Cashflow Forecasting (`app/Modules/Forecast`)
- Time-series machine learning forecasting for future net worth and cash balances.
- Early warning alerts for predicted cash deficits.

---

## Technical Specifications & Deep Dives

For detailed implementation specifications of upcoming mobile and subscription intelligence features, refer to:
- [FUTURE_SCOPE.md](file:///home/saroven/projects/personal-wealth/docs/FUTURE_SCOPE.md): Technical specs for Universal Deep Linking, Subscription Price Drift Detection, One-Tap Settle, Offline Queue Sync, and Pre-Upload Image Optimization.
