# ZoraFund Feature Ideas

> Consolidated backlog of feature ideas. Prioritized by impact vs effort.
> Last updated: 2026-09-07

---

## Killer Features (BD Market Moat)

These differentiate ZoraFund from global apps (Mint, YNAB, Money Lover) that ignore Bangladesh.

### 1. CDBL SMS → Portfolio Import
- **Status:** Parser exists (`ImportService::parseCdblSms`), manual paste only
- **Next:** One-tap import flow, auto-detect symbol/qty/side, price lookup fallback
- **Why:** No global app understands CDBL SMS, BO accounts, or DSE scrips

### 2. Unified Net Worth Dashboard
- **Status:** Partial (accounts + investments + fixed income exist separately)
- **Next:** Single hero number combining bank + bKash/Nagad + DSE + FDR/DPS
- **Why:** Bangladeshis hold money across 5-10 places; nobody shows it together

### 3. NBR Tax Report
- **Status:** CGT calc exists (`exempt_limit`, `realized_ytd`, `taxable`), basic CSV export
- **Next:** Printable wealth statement matching NBR forms, capital gains schedule, dividend income summary
- **Why:** Tax season is when users will pay

### 4. IPO Lottery Tracker
- **Status:** `IpoApplication` model exists (apply/allot/refund)
- **Next:** Lottery result checking, allotment notifications, historical win-rate stats
- **Why:** IPO lottery is a cultural phenomenon in BD

---

## Quick Wins (1-2 days each)

### 5. Transaction Tags UI
- `tags` column exists on Transaction model but is never populated
- Add tag input to transaction modal, tag-based filtering in DataView

### 6. Financial Health Score
- Emergency fund runway (months of expenses covered)
- Debt-to-income ratio, liquidity coverage ratio
- Composite 0-100 score with breakdown
- All source data already exists

### 7. Dark Mode
- Tailwind 4 supports it natively
- Add theme toggle to sidebar, persist preference

### 8. Full Data Export (JSON/ZIP)
- GDPR/data portability compliance
- Dump all user data (accounts, transactions, goals, debts, investments) into downloadable archive

### 9. Financial Calendar View
- Calendar visualization of upcoming bills (recurring), goal deadlines, income dates
- Month/week views, click-through to detail

### 10. Debt Payoff Calculator
- Snowball vs avalanche strategy comparison
- Extra payment simulator, payoff date projections
- Uses existing Debt module data

---

## Medium Features (3-5 days each)

### 11. Cashflow Forecasting
- Use snapshots + recurring transactions to predict future balances
- Flag upcoming cash deficits, future net worth projections
- Time-series chart with confidence bands

### 12. Receipt/Attachment Upload
- File uploads (images, PDFs) attached to transactions
- Local disk or S3 storage, thumbnail previews
- OCR for amount/date extraction (stretch goal)

### 13. Bill Reminders & Notifications
- Email reminders for upcoming recurring transactions
- Browser push for low balances, goal deadlines
- Configurable thresholds per user

### 14. Subscription Audit
- Analyze recurring transactions for unused/costly subscriptions
- Cost optimization recommendations, cancellation workflow
- Annual spend summary per subscription

### 15. Bank Statement Auto-Import (OFX/QFX/MT940)
- Beyond CSV: parse bank-native statement formats
- Deduplication via reference hash (reuse existing logic)

### 16. Savings Challenges & Gamification
- 52-week challenge, no-spend days, round-up savings
- Streaks, badges, progress sharing

---

## Big Features (1-2 weeks each)

### 17. Multi-Currency Engine
- Real-time exchange rate service (Bangladesh Bank rates + open APIs)
- Multi-currency accounts, auto-conversion to BDT base
- FX gain/loss tracking

### 18. REST API Layer
- Token-based auth (Sanctum), versioned endpoints
- Unlocks mobile app + third-party integrations

### 19. Household/Joint Accounts
- Multi-user support, shared budgets
- Role-based access (owner, viewer, contributor)
- Family net worth rollup

### 20. Tax-Loss Harvesting (Investments)
- Identify underwater lots eligible for harvesting
- Wash-sale rule warnings (BD-specific rules)
- Harvested loss tracking for NBR filing

### 21. Dividend Reinvestment (DRIP) Tracking
- Auto-create lots from dividend payouts
- DRIP vs cash payout comparison

### 22. Real Estate Tracking
- Property as asset class (purchase price, current valuation, rental income)
- Mortgage linkage to Debt module

### 23. Credit Score Tracking
- Integration with BD credit bureau (if API available)
- Score history chart, improvement tips

### 24. Two-Factor Authentication (2FA)
- TOTP-based MFA via authenticator apps
- Backup recovery codes

### 25. Audit Log / Activity Trail
- System-wide log of who did what and when
- Filterable by module, user, date range

### 26. PWA / Mobile App
- Progressive Web App manifest, offline support
- Push notifications, home screen install

---

## Prioritization Matrix

| Feature | Impact | Effort | Priority |
|---------|--------|--------|----------|
| CDBL SMS Import (polish) | High | Low | P0 |
| Unified Net Worth | High | Low | P0 |
| NBR Tax Report | High | Medium | P0 |
| Transaction Tags UI | Medium | Low | P1 |
| Health Score | High | Low | P1 |
| Cashflow Forecasting | High | Medium | P1 |
| Bill Reminders | High | Medium | P1 |
| Dark Mode | Low | Low | P2 |
| Full Data Export | Medium | Low | P1 |
| Subscription Audit | Medium | Medium | P2 |
| Receipt Upload | Medium | Medium | P2 |
| Multi-Currency | High | High | P2 |
| REST API | High | High | P2 |
| Household Accounts | High | High | P3 |
| 2FA | Medium | Medium | P2 |
