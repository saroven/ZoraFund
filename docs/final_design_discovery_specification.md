# ZORAFUND — FINAL DESIGN DISCOVERY SPECIFICATION
**Version:** 1.0.0-PROD-SPEC  
**Date:** September 18, 2026  
**Status:** Canonical Discovery & Architecture Blueprint  
**System Identity:** Institutional-Grade Personal Wealth Management System (PWMS) for Bangladesh & Global Readiness  

---

## 1. PRODUCT PRINCIPLES

1. **Clarity Before Decoration:** Every pixel, margin, and divider must serve information comprehension. No decorative UI or Dribbble concepts.
2. **A Serious Financial Instrument:** Not an AI-generated dashboard, not a crypto/Web3 wallet, and not a gamified budgeting toy.
3. **Canvas-First Layout:** Primary financial balances (Net Worth) sit unboxed directly on the root background canvas. Banish "everything is a card" nesting.
4. **Semantic Color Exclusivity:** Emerald Green (`#10B981`) is strictly reserved for positive financial inflows and gains. Rose (`#F43F5E`) is strictly reserved for expenses and debt liabilities. No UI controls, tabs, or buttons may use these semantic colors.
5. **Monochromatic Primary Chrome:** Primary action buttons use Slate-50 (`#F8FAFC`) background with Slate-900 (`#0F172A`) typography.
6. **Immutable Financial Numbers:** All monetary amounts, metrics, counters, and dates must use `fontVariant: ['tabular-nums']` to ensure absolute vertical scanability.
7. **No Synthetic Back-Casting or Fake Data:** Never fabricate financial history, fake trends, or simulated metrics. Empty states must be honest and actionable.
8. **Contextual Action Over Global Floating Chrome:** Contextual action buttons (`[+ Record Entry]`, `[+ Account]`) replace universal floating action buttons (FABs).
9. **Progressive Disclosure:** Keep high-frequency interactions (10-second fast entry) uncluttered while keeping deep financial metadata (tags, notes, receipts) accessible.
10. **Explainable Financial Truth:** Every number in the interface must be auditable and traceable back to real ledger transactions or account balances.

---

## 2. USER MODEL & PERSONA

### Primary Persona: "Arif" — Urban Bangladeshi Professional
* **Demographics:** Age 28–42; lives in Dhaka, Chittagong, or Sylhet; working in tech, corporate management, banking, or remote consultancy.
* **Financial Landscape:**
  * **Checking & Salary:** Primary accounts at BRAC Bank, City Bank, or Dutch-Bangla Bank.
  * **Mobile Financial Services (MFS):** Daily micro-transactions and utility payments via bKash and Nagad.
  * **Savings & Fixed Income:** 1–2 Fixed Deposit Receipts (FDR) and monthly Deposit Pension Schemes (DPS).
  * **Liabilities:** Credit card outstanding balance, personal loan, or auto EMI.
  * **Recurring Commitments:** Internet (e.g. Carnival/Link3), Electricity (DESCO/DPDC prepaid or postpaid), house rent, streaming subscriptions.
* **Financial Literacy:** Moderate/mixed. Understands everyday banking, savings, and expense limits; intimidated by obscure accounting terms like "amortization schedules," "weighted APR," or "liquidity ratios."
* **Primary Pain Point:** Financial fragmentation across 4–7 different apps, paper slips, and bank statements. Needs one calm, unified view of total net worth and upcoming cash burn.
* **Core Emotional Goal (The 30-Second Metric):** *"I finally have a clear picture of where my money is and what I owe."*

---

## 3. INFORMATION ARCHITECTURE (IA)

```
ZoraFund (Mobile App)
│
├── 1. Overview (Dashboard)
│   ├── Net Worth Hero (Unboxed Canvas) + Privacy Eye Toggle
│   ├── Integrated Cashflow Shelf (Liquid Cash | Monthly Inflow | Monthly Outflow)
│   ├── Attention & Commitment Strip (Upcoming bills, overdue items, budget limits)
│   ├── Contextual Action Row ([+ Record Entry (66%)] | [Insights (33%)])
│   ├── Recent Activity Ledger (5 most recent transactions + "View all →")
│   └── Reports Hub Entry Point (`Overview → Financial Reports`)
│
├── 2. Accounts (Where is my money?)
│   ├── Metric Summary (Total Liquid Assets vs Total Net Position)
│   ├── Group 1: Liquid & Everyday (Cash, Bank Accounts, bKash, Nagad)
│   ├── Group 2: Savings & Deposits (FDR, DPS, Locked Savings)
│   ├── Group 3: Investments & Securities (Stocks, Mutual Funds, Gold) [Future Scope]
│   └── Group 4: Liabilities & Credit (Credit Cards, Personal Loans - Balance View)
│
├── 3. Ledger (What happened to my money?)
│   ├── Search & Fast-Filter Bar (Search query, Type Tabs, Date Presets)
│   ├── Filter Sheet Trigger ([Filters (N)] for Category, Account, Amount, Tags)
│   └── Grouped Daily Transaction Feed (Day headers with daily net delta)
│
├── 4. Plan (What am I planning or committed to?)
│   ├── Segment Switcher: [Recurring] | [Budgets] | [Debts] | [Goals]
│   ├── Sub-Screen A: Recurring Commitments (Upcoming 14 Days vs Active Rules)
│   ├── Sub-Screen B: Monthly Budgets (Category limits, spend progress, warnings)
│   ├── Sub-Screen C: Debt Pay-Down (Liabilities audit, payments, payoff schedule)
│   └── Sub-Screen D: Savings Goals (Target progress, deposit allocations)
│
└── 5. Settings (How does ZoraFund work for me?)
    ├── Section 1: Identity & Profile (Name, Email, Plan Tier, Default Currency)
    ├── Section 2: Security & Privacy (PIN Code, Biometrics, Password)
    ├── Section 3: Data & Cloud Sync (Sync status, Offline queue, Full Data Export)
    ├── Section 4: Preferences (Appearance/Theme, Notification Rules)
    ├── Section 5: Session Management (Sign Out, Revoke All Devices)
    └── Section 6: About & Legal (Version, Privacy Policy, Terms of Service)
```

---

## 4. NAVIGATION ARCHITECTURE

* **Container:** React Native `Tabs` via `expo-router` with typed routes (`src/navigation/routes.ts`).
* **Visible Tabs (5):**
  1. `Overview` (`index.tsx`) — Icon: `LayoutDashboard`
  2. `Accounts` (`accounts.tsx`) — Icon: `Wallet`
  3. `Ledger` (`transactions.tsx`) — Icon: `Receipt`
  4. `Plan` (`plan.tsx`) — Icon: `Target` / `CalendarCheck`
  5. `Settings` (`more.tsx` $\rightarrow$ `settings.tsx`) — Icon: `SlidersHorizontal`
* **Retired Routes:**
  * `(tabs)/budgets.tsx`, `(tabs)/debts.tsx`, `(tabs)/goals.tsx`, and `(tabs)/recurring.tsx` are consolidated under `(tabs)/plan.tsx` via internal state segmentation.
* **Modal Stack:** Managed via root `modal/_layout.tsx` using `presentation: 'modal'` (iOS card stack / Android slide).
* **Creation Navigation:** Screen-contextual buttons replace the floating FAB:
  * Overview: `[+ Record Entry]`
  * Accounts: `[+ Account]` in header
  * Ledger: `[+ Transaction]` in header
  * Plan: Contextual `[+ Add Commitment / Budget / Debt / Goal]` dependent on active segment.

---

## 5. SCREEN ARCHITECTURE & LAYOUT SPECIFICATIONS

### 5.1 Screen 1: Overview (`(tabs)/index.tsx`)
1. **Header Bar:** Subtle brand mark ("ZoraFund"), Offline sync status badge (when applicable), Notification Bell with unread counter pill.
2. **Hero Balance (Unboxed):**
   * Label: `Net Worth` (13px, Slate-400) + Privacy Mask Toggle (`Eye` / `EyeOff` icon, 44pt hitSlop).
   * Amount: `৳ 1,450,230.00` (34px bold tabular sans, Slate-50).
   * Trend: `▲ +4.2% this month` (12px, Emerald-400).
3. **Integrated Cashflow Shelf:**
   * Single horizontal surface shelf (`surface` bg, hairline border, 6px radius).
   * 3 columns separated by 1px hairline dividers:
     * Column 1: `Liquid Cash` (11px muted) $\rightarrow$ `৳ 410,500` (13px bold tabular, white).
     * Column 2: `Inflow (Mo.)` (11px muted) $\rightarrow$ `+৳ 85,000` (13px bold tabular, emerald).
     * Column 3: `Outflow (Mo.)` (11px muted) $\rightarrow$ `-৳ 32,450` (13px bold tabular, rose).
4. **Attention Strip (Conditional):**
   * Calm alert bar (Rose muted bg, hairline border) visible only when commitments require action (e.g. `! 2 bills due in the next 3 days`).
5. **Action Row:**
   * Primary Action (flex: 2): `[+ Record Entry]` (Slate-50 bg, Slate-900 text, 44pt height).
   * Secondary Action (flex: 1): `[Reports]` or `[Insights]` (Slate-900 bg, hairline border, Slate-50 text).
6. **Recent Activity Ledger:**
   * Header: `Recent Activity` (16px bold) + `View all →` (12px textSecondary, links to Ledger).
   * 5 most recent transactions with hairline dividers (no divider on last item).

### 5.2 Screen 2: Accounts (`(tabs)/accounts.tsx`)
1. **Header & Aggregate Banner:**
   * Total Assets vs. Net Position metric shelf.
   * Action: Header `[+ Account]` button.
2. **Grouped Asset Sections:**
   * **Liquid & Everyday:** Bank checking, savings, bKash, Nagad, Cash. Subtotal displayed right-aligned in header.
   * **Savings & Deposits:** FDRs, DPS, fixed tenure savings.
   * **Liabilities & Credit:** Credit card outstanding, loans (balance representation).
3. **Account Row Component (`AccountRow.tsx`):**
   * Left: Subtle 2-letter institution glyph (e.g. `BR`, `DB`, `bK`) or minimal monochrome icon.
   * Center: Account Name (14px bold, truncated) + Masked number/Type subtitle (12px muted).
   * Right: Current Balance (15px bold tabular-nums). If excluded from Net Worth, display a subtle `Excluded` tag.

### 5.3 Screen 3: Ledger (`(tabs)/transactions.tsx`)
1. **Sticky Header Controls:**
   * Search Input (debounced 300ms, searches merchant, description, category, notes).
   * Type Selector Tabs: `[All] | [Inflow] | [Outflow] | [Transfers]`.
   * Date Presets: `[This Month] | [Last Month] | [Last 30 Days] | [Custom...]`.
   * Filter Button: `[Filters (N)]` triggering bottom sheet for Category, Account, Amount bounds, and Tags.
2. **Grouped Virtual List (`FlashList` / `SectionList`):**
   * Section Header: Date label (e.g. `Today, Sep 18` or `Yesterday`) + Net day delta right-aligned (`-৳ 1,420.00`).
   * Row Anatomy:
     * Left: Directional glyph (`↓` Inflow emerald, `↑` Outflow muted rose, `⇆` Transfer sky).
     * Center: Payee/Merchant name (14px bold) + Category name & Account name (12px muted). If receipt attached, show 12px `Paperclip` glyph.
     * Right: Signed Amount (`+৳ 85,000.00` or `-৳ 450.00` tabular-nums) + Time stamp (`10:42 AM`).

### 5.4 Screen 4: Plan Hub (`(tabs)/plan.tsx`)
1. **Sticky Top Segment Switcher:**
   * 4 segments: `[Recurring] | [Budgets] | [Debts] | [Goals]`.
2. **Segment Views:**
   * **Recurring View:**
     * Section 1: `Upcoming in Next 14 Days` — Urgent bills with due dates, amounts, and `[Mark Paid]` action.
     * Section 2: `Active Recurring Commitments` — Full subscription and bill rules with frequency and monthly burn calculation.
   * **Budgets View:**
     * Monthly budget summary: Total budgeted vs Total spent vs Remaining limit.
     * Category progress cards with percentage fill bar and status flags (`good`, `warning`, `exceeded`).
   * **Debts View:**
     * Total Liabilities summary card (Total remaining balance, weighted APR, monthly minimum commitment).
     * Active debt items with `[Record Payment]` action.
   * **Goals View:**
     * Total Savings summary card.
     * Goal trajectory cards showing Target, Current saved, target date, and `[Deposit]` action.

### 5.5 Screen 5: Settings (`(tabs)/settings.tsx`)
* Strict administrative sections: Profile Card, Security (Biometrics toggle, PIN, Password), Data & Cloud Sync (Manual sync, Offline queue count, Data export), Preferences (Theme: System/Light/Dark, Notification rules), Session (Sign Out, Sign Out All Devices), About & Legal.

---

## 6. USER FLOWS & DECISION PATHS

```mermaid
flowchart TD
    A["User initiates action"] --> B{"Action Type"}
    B -->|"Record Entry"| C["Add Transaction Sheet"]
    B -->|"Settle Recurring"| D{"Offline?"}
    B -->|"Record Debt Payment"| E{"Offline?"}
    B -->|"Reconcile Balance"| F["Reconcile Account Flow"]

    C --> C1["Fill Type, Amount, Account, Category"]
    C1 --> C2{"Transfer with Fee?"}
    C2 -->|"Yes"| C3["Create Transfer + Companion Fee Expense"]
    C2 -->|"No"| C4["Post Atomic Ledger Transaction"]
    C3 --> C5["Update Balances & Show Inline Toast"]
    C4 --> C5

    D -->|"Yes"| D1["Block with Guard: Connection Required"]
    D -->|"No"| D2["Post Settlement to API & Advance Due Date"]

    E -->|"Yes"| E1["Block with Guard: Connection Required"]
    E -->|"No"| E2["Post Debt Pay-down & Deduct Source Account"]

    F --> F1["Backend API POST /accounts/{id}/reconcile"]
    F1 --> F2["Generate Auditable Balance Adjustment Record"]
```

### Flow 6.1: Record Entry (10-Second Fast Path)
1. User taps `[+ Record Entry]`.
2. Bottom sheet opens immediately with cursor focused on `AmountInput`.
3. User selects Type: `Expense` (default), `Income`, or `Transfer`.
4. User enters Amount (numeric keypad, instant formatting).
5. User selects Account and Category (defaults to last-used account).
6. *Optional:* User taps `Add details...` (progressive disclosure) to attach Payee, Notes, Tags chips, or Camera receipt.
7. User taps `Save Entry`:
   * Mutation is guarded by `Idempotency-Key` (UUID) to prevent double taps.
   * Sheet slides down instantly; originating screen updates balance optimistically.
   * Toast notification displays: `Entry recorded (৳ 450.00)` with a `[Record Another]` action.

### Flow 6.2: Transfer with Companion Fee
1. User selects `Transfer`.
2. Fields presented: `From Account`, `To Account`, `Transfer Amount`, `Fee (Optional)`.
3. If fee is entered (e.g. bKash Cash-Out ৳185 on ৳10,000 transfer):
   * Client posts atomic batch: (1) Transfer of ৳10,000 between accounts + (2) Debit of ৳185 on source account categorized as `Transfer Fee`.
   * UI displays: `Transfer of ৳10,000 complete (Fee: ৳185 recorded)`.

### Flow 6.3: Recurring Bill Settlement
1. User views bill due in `Plan → Recurring` (e.g. *"DESCO Electricity — Due in 2 days"*).
2. Taps `[Mark as Paid]`.
3. If rule is variable, user confirms actual meter amount.
4. User selects paying account.
5. System posts settlement:
   * Ledger records debit transaction.
   * Recurring rule advances `next_due_date` by frequency interval.
   * Matching due-date notification is dismissed.

### Flow 6.4: Account Balance Reconciliation
1. User opens Account Details, notices cash drift (actual cash in wallet is ৳5,000; app shows ৳4,800).
2. Taps `[Reconcile Balance]`.
3. Prompt displays: Enter actual verified balance.
4. Client sends `POST /api/v1/accounts/{id}/reconcile` with `{ actual_balance: 5000 }`.
5. Backend verifies delta (+৳200), creates an auditable adjustment record, and updates account balance.
6. Ledger reflects an immutable `Balance Reconciliation` entry.

---

## 7. FINANCIAL RULES & INVARIANTS

1. **Single Currency Kernel (BDT):** All UI calculations, charts, and summaries operate in Bangladeshi Taka (`BDT`, `৳`). No cross-currency math or simulated FX rates.
2. **Integer Minor-Unit Math:** All money calculations inside client components must use `currency.ts` (`safeAdd`, `safeSub`, `safeMul`, `safeDiv`). Never perform raw JavaScript floating-point math (`0.1 + 0.2`).
3. **Database Ceiling:** Single transaction amount is strictly clamped between `0.01` and `9,999,999,999.99` (enforced by `moneyValidation.ts`).
4. **Idempotent Mutations:** Every money-moving mutation must send a client-generated UUID in the `Idempotency-Key` header.
5. **No Negative Cash Overwrite:** Accounts may hold negative balances (e.g. overdraft, credit cards), but balances must never be manually overwritten—only altered through ledger transactions.
6. **Debt Isolation Invariant:** Debt-linked transactions (`debt_id != null`) cannot be deleted or edited from the transaction ledger; they must be managed strictly through the `Plan → Debts` domain.
7. **Virtual Goals Independence:** Savings goals are virtual planning allocations. Depositing money into a goal debits a bank account and increments the goal's saved counter, but does not alter total net worth. Goal deposits are excluded from "Monthly Expense Burn" metrics.

---

## 8. DATA RULES & EXTREME VALUES

| Field | Minimum | Maximum | Format / Validation | UI Overflow Strategy |
|---|---|---|---|---|
| **Transaction Amount** | `0.01` | `9,999,999,999.99` | `decimal(12,2)` | Tabular numerals, auto-shrink font size from 34px to 26px if > ৳100M |
| **Account Name** | 1 char | 255 chars | Free text | Single line, `ellipsizeMode="tail"`, full name in detail modal |
| **Payee / Merchant** | 0 chars | 255 chars | Optional string | Single line, `ellipsizeMode="tail"`, fallback to Category Name |
| **Category Name** | 1 char | 50 chars | Alpha-numeric | Truncate at 24 chars in selection dropdowns |
| **Reference / Tag** | 0 chars | 50 chars | Alpha-numeric | Pill badge, horizontal scrolling container if multiple tags |
| **Notes** | 0 chars | 1,000 chars | Free text | 3 lines visible in detail view with expandable "Read more" |
| **Zero Balance** | Exactly 0 | Exactly 0 | `৳0.00` | Rendered in Slate-400 muted text (never emerald or rose) |
| **Negative Balance** | `< 0` | `-9,999,999,999.99` | `-৳ 1,250.00` | Signed minus, tabular font, muted rose text |

---

## 9. CONTENT & LANGUAGE STRATEGY

* **Tone:** Institutional, authoritative, calm, precise, respectful.
* **Vocabulary Rules:**
  * Use `Net Worth` (not "Net Position Trajectory" or "Portfolio Matrix").
  * Use `Inflow` and `Outflow` (not "Credits/Debits" in consumer views).
  * Use `Recurring Commitments` (not "Automated Recurring Protocol").
  * Use `Financial Health` (not "FinScore Gamification").
  * Use `Reconcile Balance` (not "Balance Hack / Direct Overwrite").
* **Forbidden Copy:** Never use code comments (`// SECTION`), sci-fi jargon (`VELOCITY`, `MATRIX`), or conversational AI fluff (`"Hey there, let's look at your shiny numbers!"`).
* **Destructive Action Dialogs:** Must explain exact consequences:
  * *Bad:* `"Delete item? Yes/No"`
  * *Good:* `"Delete Account? This will remove BRAC Bank and reverse all associated balance calculations. This action cannot be undone."`

---

## 10. LOCALIZATION ROADMAP

* **Phase 1 (Current):** English-first. All strings must be extracted into centralized i18n dictionaries (`src/locales/en.json`) instead of hardcoded strings in components.
* **Phase 2 (Bangla Localization):**
  * Script: Bengali script (Unicode range `U+0980` to `U+09FF`).
  * Font Requirement: High-legibility Bengali sans-serif (e.g. *Noto Sans Bengali* or *Hind Siliguri*) loaded via `expo-font`.
  * Horizontal Expansion Rule: Bengali text requires 15–25% more horizontal width than English. Button containers and tab labels must use flexible padding rather than fixed pixel widths.
  * Numerals: Option in Settings for Bengali numerals (`০ ১ ২ ৩ ৪ ৫ ৬ ৭ ৮ ৯`) vs Western Arabic numerals (`0 1 2 3 4 5 6 7 8 9`). Default to Western numerals with BDT symbol (`৳`) for financial clarity.

---

## 11. ACCESSIBILITY (A11Y)

1. **Touch Targets:** Absolute minimum touch target size of **44×44pt** across all buttons, icon triggers, tabs, and dropdown rows (enforced via `hitSlop`).
2. **Color Independence:** Color is never the sole indicator of financial state. Inflows feature `↓` glyph + Emerald; Outflows feature `↑` glyph + Rose; Transfers feature `⇆` glyph + Sky.
3. **Typography & Tabular Numerals:** All financial values use `fontVariant: ['tabular-nums']` to ensure vertical column alignment for screen magnifiers and impaired vision.
4. **Contrast Compliance:**
   * Primary Text (`#F8FAFC`) on Canvas (`#090D16`) $\rightarrow$ Ratio 18.2:1 (Exceeds WCAG AAA).
   * Secondary Text (`#94A3B8`) on Surface (`#0F172A`) $\rightarrow$ Ratio 7.4:1 (Exceeds WCAG AAA).
   * Border Hairlines (`rgba(255,255,255,0.08)`) serve structural division without causing visual clutter.
5. **Screen Readers:**
   * Decorative icons explicitly marked `accessible={false}`.
   * Action buttons provide explicit `accessibilityRole="button"` and `accessibilityLabel` (e.g. `accessibilityLabel="Record new transaction"`).
   * Form errors announce via `accessibilityLiveRegion="polite"`.

---

## 12. RESPONSIVE & DEVICE BEHAVIOR

* **Supported Form Factors:** iOS and Android mobile phones (portrait orientation locked).
* **Safe Areas:** Strict enforcement of `useSafeAreaInsets` on all screens and modal sheets.
  * Tab bar height: `Platform.OS === 'ios' ? 68 + insets.bottom : 60 + insets.bottom`.
  * Modal bottom padding: `Math.max(insets.bottom + 16, 32)`.
* **Compact Devices (iPhone SE / Android 320px width):**
  * Metrics shelf wraps gracefully without horizontal scroll truncation.
  * Hero Net Worth text scales down dynamically from 34px to 26px to prevent line breaking.
* **Keyboard Management:** All forms wrapped in `KeyboardAvoidingView` with `behavior={Platform.OS === 'ios' ? 'padding' : 'height'}` and `keyboardShouldPersistTaps="handled"`.

---

## 13. INTERACTION DESIGN & GESTURE RULES

1. **Gesture Safety:** No financial mutation (creation, payment, transfer, deletion) can be triggered by a single swipe or fling.
2. **Swipe Actions:** Swiping a transaction row in Ledger reveals an action shelf (`[Edit]` | `[Delete]`), but tapping `[Delete]` triggers an explicit confirmation modal.
3. **Pull-to-Refresh:** Standard `RefreshControl` present on Overview, Accounts, Ledger, and Plan, invalidating active TanStack queries.
4. **Modal Drag Handle (`ModalDragHandle.tsx`):**
   * Dragging downward by > 100px or flicking down past velocity threshold (0.9) dismisses the sheet.
   * If form is dirty, intercept dismiss gesture and prompt: `"Discard unrecorded entry?"`.

---

## 14. MOTION & ANIMATION SYSTEM

* **Library:** Built-in React Native `Animated` and `LayoutAnimation`. No heavy third-party animation runtimes.
* **Timing & Easing:**
  * Modal sheet transitions: 200ms ease-out.
  * Micro-interactions (toggle switch, segment tab indicator): 150ms ease-in-out.
  * Skeleton shimmer: 1000ms loop with subtle opacity oscillation (0.3 to 0.6).
* **Reduced Motion:** When device accessibility "Reduce Motion" is active, disable all sliding transforms and replace with immediate opacity cuts.

---

## 15. FORM ARCHITECTURE & VALIDATION

### Standard Form Layout Matrix
| Form | Presentation | Primary Validation | Dirty Check |
|---|---|---|---|
| **Add / Edit Transaction** | Bottom Sheet (`ModalSheet`) | Amount > 0, Account selected, Date $\le$ today | Yes |
| **Account Transfer** | Bottom Sheet (`ModalSheet`) | Amount > 0, From $\ne$ To account, Valid fee | Yes |
| **Account Form** | Full Screen Modal | Name required, Type valid, Initial balance valid | Yes |
| **Recurring Rule** | Full Screen Modal | Name, Frequency, Next due date, Valid account | Yes |
| **Budget Limit** | Bottom Sheet (`ModalSheet`) | Category selected, Limit > 0 | Yes |
| **Debt Payment** | Bottom Sheet (`ModalSheet`) | Amount $\le$ Current balance, Account selected | Yes |
| **Goal Deposit** | Bottom Sheet (`ModalSheet`) | Amount $\le$ Remaining target, Funding account | Yes |

* **Validation Feedback:** Instant inline error messages beneath inputs. No generic `Alert.alert` validation popups. Submit button disabled and shows spinner while mutation `isPending`.

---

## 16. SEARCH, FILTER & SORT SYSTEM

* **Ledger Search:** Client input debounced by 300ms, triggering backend `GET /api/v1/transactions?search={query}`.
* **Search Scope:** Server searches `description`, `payee`, `reference`, `notes`, and `category.name` via case-insensitive SQL `ILIKE`.
* **Visible Header Filters:**
  * Type: `All`, `Inflow`, `Outflow`, `Transfer`.
  * Date Presets: `This Month`, `Last Month`, `Last 30 Days`, `Custom...`.
* **Advanced Filter Sheet:** Account picker, Category multi-select, Min/Max amount sliders, and Tag chips. Active filter count indicated by header badge (e.g. `[Filters (3)]`).
* **Pagination:** Infinite scrolling via TanStack `useInfiniteQuery` fetching pages of 20 items.

---

## 17. COMPLETE STATE SYSTEM

Every data screen must strictly implement the standard 4-state contract via `QueryState.tsx`:

```mermaid
stateDiagram-v2
    [*] --> Loading
    Loading --> Error: Query Fails
    Loading --> Empty: Zero Records
    Loading --> Success: Records Exist
    Error --> Loading: Tap Retry
    Empty --> Success: First Record Added
    Success --> Refreshing: Pull to Refresh
    Refreshing --> Success: Refetch OK
```

1. **Loading State:** Shimmer skeleton placeholders matching the exact card/row geometry of the final content. Never display a lone centering spinner.
2. **Error State:** Descriptive error message explaining the cause + large `[Retry Connection]` button.
3. **Empty State:** Distinct graphic + clear heading + actionable button (e.g. `"No accounts found. Add your primary bank or wallet to start tracking."` $\rightarrow$ `[+ Add Account]`).
4. **Filtered Empty State:** Different from first-run empty state (`"No transactions match your active filters."` $\rightarrow$ `[Clear All Filters]`).
5. **Success State:** Virtualized data list with fast-scrolling and pull-to-refresh.

---

## 18. NOTIFICATION & ALERT SYSTEM

* **Architecture:** Database notifications fetched via `GET /api/v1/notifications` with unread badge counter in the Overview header.
* **Notification Types:**
  1. `Bill Due Reminder:` Triggered 3 days and 1 day prior to a recurring commitment due date.
  2. `Budget Threshold Alert:` Triggered when category spend hits 85% and 100% of limit.
  3. `Debt EMI Alert:` Triggered for upcoming loan payments.
  4. `Security Warning:` Triggered upon new login or PIN reset.
* **In-App Notification Inbox:** Bottom sheet showing chronological list with `[Mark all as read]` action. Tapping an alert deep-links directly to the relevant entity (e.g. tapping bill reminder opens Recurring settlement sheet).

---

## 19. SECURITY & PRIVACY UX

1. **Global Privacy Masking (The "Eye" Toggle):**
   * Placed prominently next to Net Worth hero on Overview.
   * State stored globally in `securityStore.ts` and persisted to `AsyncStorage`.
   * When enabled, all financial figures across Overview, Accounts, Ledger, Plan, and Reports are masked as `৳ ••••••`.
2. **App Lock & Authentication:**
   * PIN Code: 4-digit PBKDF2 salted hash stored in `SecureStore`.
   * Biometric Authentication: FaceID / Fingerprint via `expo-local-authentication`.
   * Resume Lock: When the app is sent to background for $> 60$ seconds, `AppLockScreen` overlays the viewport upon foregrounding until authenticated.
   * Brute-Force Lockout: 10 failed attempts triggers a 5-minute lockout and offers session termination.
3. **App Switcher Privacy:** iOS and Android app switcher preview masked with a solid brand splash screen to prevent shoulder-surfing when switching apps.

---

## 20. PERFORMANCE UX & VIRTUALIZATION

1. **Virtualized Lists:** Ledger transactions rendered using `FlashList` or optimized `SectionList` with `initialNumToRender={15}`, `maxToRenderPerBatch={10}`, and `windowSize={5}`.
2. **Chart Optimization:** SVG charts (`NetWorthChart.tsx`, `CashflowComparisonChart.tsx`) rendered with reactive `useWindowDimensions`, simplified coordinate paths, and zero heavy gradient filters.
3. **Query Caching:** TanStack Query configured with `staleTime: 60 * 1000` (1 minute) and `gcTime: 10 * 60 * 1000` (10 minutes) with persister support in `AsyncStorage`.
4. **Zero Layout Shifts:** All image containers and avatar placeholders specify explicit aspect ratios and bounding boxes.

---

## 21. DESIGN SYSTEM & TOKENS

### Color Tokens (`mobile/src/theme/colors.ts`)
```typescript
export const colors = {
  // Surfaces
  background: '#090D16',       // Deep Slate-950 (Canvas)
  surface: '#0F172A',          // Slate-900 (Cards & Shelves)
  surfaceElevated: '#1E293B',  // Slate-800 (Modals, Pills)
  surfaceDeep: '#060910',      // Recessed Inputs
  surfaceInverse: '#F8FAFC',   // Slate-50 (Primary Button BG)

  // Borders
  borderSubtle: 'rgba(255, 255, 255, 0.08)', // Standard 95% Hairline
  border: '#1E293B',                         // Structural Card Border
  borderStrong: '#334155',                   // Focused Input Border

  // Monochromatic Primary Action
  brandPrimary: '#F8FAFC',     // Slate-50 CTA
  brandPrimaryText: '#0F172A', // Slate-900 Button Text

  // Semantic Financial (STRICTLY RESERVED)
  income: '#10B981',           // Emerald-500 (Inflows, Gains ONLY)
  incomeMuted: 'rgba(16, 185, 129, 0.12)',
  expense: '#F43F5E',          // Rose-500 (Outflows, Debts ONLY)
  expenseMuted: 'rgba(244, 63, 94, 0.12)',
  transfer: '#38BDF8',         // Sky-400 (Transfers, Allocations)
  transferMuted: 'rgba(56, 189, 248, 0.12)',
  warning: '#F59E0B',          // Amber-500 (Budget Overruns, Overdue)
  danger: '#EF4444',           // Red-500 (Destructive, Errors)

  // Typography
  textPrimary: '#F8FAFC',      // Slate-50 (High contrast)
  textSecondary: '#94A3B8',    // Slate-400 (Labels, Subtext)
  textMuted: '#64748B',        // Slate-500 (Timestamps, Footers)
  textInverse: '#0F172A',      // Slate-900 (On White Buttons)
};
```

### Typography Tokens (`mobile/src/theme/typography.ts`)
```typescript
export const typography = {
  hero: { fontSize: 34, fontWeight: '700', letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  titleLg: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  titleMd: { fontSize: 17, fontWeight: '600', letterSpacing: -0.2 },
  tabularLg: { fontSize: 18, fontWeight: '600', fontVariant: ['tabular-nums'] },
  tabularMd: { fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  tabularSm: { fontSize: 13, fontWeight: '500', fontVariant: ['tabular-nums'] },
  bodyLg: { fontSize: 15, fontWeight: '400', lineHeight: 22 },
  bodyMd: { fontSize: 13, fontWeight: '400', lineHeight: 19 },
  bodySm: { fontSize: 11, fontWeight: '400', lineHeight: 16 },
  tag: { fontSize: 10, fontWeight: '600', letterSpacing: 0.6 },
};
```

### Radii & Geometry
* Sharp UI Invariant: `radii.sharp = 4` (Cards, inputs, buttons, banners).
* Pill / Circle: `radii.circle = 999` (PIN indicators, avatar circles, filter pills).
* Border Width: 1px hairline standard.

---

## 22. COMPONENT ARCHITECTURE & INVENTORY

```
src/components/
│
├── ui/ (Design Primitives - Pure UI)
│   ├── Button.tsx (Primary Slate-50, Secondary Outline, Destructive Red)
│   ├── Card.tsx (Standard hairline surface container)
│   ├── Input.tsx (Text input with inline error & accessibility)
│   ├── AmountInput.tsx (Large formatted numeric currency entry)
│   ├── Dropdown.tsx (Select picker with 44pt touch targets)
│   ├── DatePicker.tsx (Native iOS/Android date picker)
│   ├── SegmentedControl.tsx (Tab/pill segment switcher)
│   ├── MoneyText.tsx (Standardized tabular-nums currency renderer)
│   ├── Skeleton.tsx (Shimmer loading placeholder)
│   ├── ModalDragHandle.tsx (PanResponder bottom-sheet wrapper)
│   └── ToastContainer.tsx (Global notification & confirmation alert)
│
├── shared/ (Domain-Agnostic Composite Components)
│   ├── QueryState.tsx (Loading / Error / Empty / Success state machine)
│   ├── OfflineBanner.tsx (Sticky offline status bar + queue counter)
│   ├── AppLockScreen.tsx (PIN & Biometric lock overlay)
│   └── MetricShelf.tsx (3-column integrated financial summary bar)
│
└── domain/ (Domain-Specific Feature Components)
    ├── accounts/
    │   ├── AccountRow.tsx (Account list item with balance)
    │   └── AccountGroupSection.tsx (Collapsible asset class container)
    ├── transactions/
    │   ├── TransactionRow.tsx (Ledger item with directional glyph)
    │   ├── ReceiptAttachmentField.tsx (Camera capture & preview)
    │   └── LedgerFilterSheet.tsx (Advanced filtering sheet)
    ├── plan/
    │   ├── RecurringItem.tsx (Bill commitment row + Mark Paid)
    │   ├── BudgetCard.tsx (Category limit progress bar)
    │   ├── DebtCard.tsx (Liability balance & payoff card)
    │   └── GoalCard.tsx (Savings target trajectory card)
    └── dashboard/
        ├── HeroBalanceCard.tsx (Unboxed Net Worth + Eye toggle)
        └── CashflowVelocityBar.tsx (Dual-segment horizontal inflow/outflow bar)
```

---

## 23. STATE MANAGEMENT & DATA FLOW

1. **Server State (TanStack Query):** Ground truth for all backend records. Queries cache data in `AsyncStorage`. Cache invalidations are surgical (e.g. `['transactions']`, `['accounts']`), never thundering global invalidations.
2. **Client Session State (Zustand):**
   * `authStore.ts`: Authentication tokens, user profile, subscription tier.
   * `securityStore.ts`: PIN hash, biometrics status, lock screen state, global privacy mask boolean.
   * `networkStore.ts`: NetInfo connection status.
   * `offlineQueueStore.ts`: Array of pending offline mutations.
   * `toastStore.ts`: Global toast notifications and confirmation modal state.
3. **Session Reset (`sessionReset.ts`):** Upon logout, clear all stores, SecureStore credentials, query cache, and temporary receipt files cleanly.

---

## 24. OFFLINE & SYNCHRONIZATION UX

1. **Supported Offline Scope:** Creating transactions, creating accounts, modifying categories, updating budget limits, and creating goals.
2. **Explicit Offline Guard:** Debt payments and recurring settlements are **disabled offline** with an honest message: `"Requires an internet connection to update this liability obligation."`
3. **Offline Banner:** Fixed unobtrusive banner below header: `Offline Mode • 3 mutations queued [Sync Now]`.
4. **Conflict Resolution:** Last-write-wins on metadata edits; ledger balance additions are queued and processed sequentially with per-user idempotency keys upon reconnection.

---

## 25. REPORTING & EXPORT SPECIFICATION

* **Access Point:** `Overview → Financial Reports`.
* **Mobile-Native Reports:**
  1. **Balance Sheet & Net Wealth:** Total liquid assets, fixed deposits, liabilities, and resulting net position.
  2. **Monthly Income & Expense Audit:** Inflows vs Outflows breakdown by category.
  3. **NBR Tax IT-10B Statement:** Format adhering to National Board of Revenue Bangladesh wealth statement guidelines.
* **Export Action:** Direct native CSV download via `expo-file-system` with sharing trigger (`expo-sharing`).

---

## 26. ONBOARDING & FIRST-RUN EXPERIENCE

* **Philosophy:** Zero forced friction. No 8-step tutorial carousel.
* **2-Step Progressive Checklist (Dismissible):**
  * Step 1: `[+ Add your primary bank or wallet]` (links to Account Form).
  * Step 2: `[+ Record your first transaction]` (links to Record Entry).
* **Automatic Dismissal:** Once an account and a transaction exist, the checklist vanishes permanently.

---

## 27. ERROR PREVENTION MECHANISMS

1. **Idempotency Guard:** `isPending` state blocks button re-taps; client mints a unique `Idempotency-Key` UUID cached for 24h.
2. **Transfer Account Disallowance:** The `To Account` dropdown automatically filters out the currently selected `From Account` to prevent transferring money to the same account.
3. **Amount Sanitization:** Rejects double decimal points (`12.34.56`), negative signs in positive fields, and values exceeding 9,999,999,999.99.
4. **Date Forward Guard:** Blocks future transaction dates on standard transactions (`transaction_date <= today`).

---

## 28. DESTRUCTIVE ACTIONS & CONFIRMATION RULES

* **Light Destructive (Deleting an ordinary transaction):**
  * Modal confirmation: `"Delete Transaction? This will deduct/add ৳450 from your account balance."`
  * Action: `[Cancel]` | `[Delete Entry (Red)]`.
* **High Destructive (Deleting an Account):**
  * Warning alert explaining that deleting the account purges associated transactions and alters net worth historical curves. Requires typing the account name or tapping an explicit second confirmation.
* **Debt Invariant:** Deleting debt-linked transactions from the general Ledger is rejected by the backend (HTTP 422). The UI hides the delete action on debt-linked transactions and directs the user to `Plan → Debts`.

---

## 29. EDGE CASES & BOUNDARY CONDITIONS

1. **Zero Balance (`৳0.00`):** Rendered in neutral muted text. Never apply income green or expense rose to zero.
2. **Negative Net Worth:** If liabilities exceed assets, render Net Worth cleanly as `-৳ 145,000.00` in Rose-500. Do not break layout or show error states.
3. **Long Account / Payee Names:** Text strings $\ge 30$ characters gracefully ellipsize with `...` without pushing amounts or icons off-screen.
4. **Stale Cloud Data:** Pull-to-refresh displays an active indicator and silently updates background cache without blanking the screen.
5. **Partial Form Abandonment:** If user inputs an amount and swipes down to close, display: `"Discard unrecorded entry? [Continue Editing] [Discard]"`.

---

## 30. DESIGN QA CHECKLIST (PRODUCTION ACCEPTANCE)

Every screen in ZoraFund must pass the following 12 quality checks before production release:
1. ☐ **No Double Icons:** No literal `+` character inside button text next to a `<Plus />` icon.
2. ☐ **Tabular Numerals:** Every currency, metric, date, and percentage uses `fontVariant: ['tabular-nums']`.
3. ☐ **Color Restraint:** Emerald Green and Rose Red are used solely for financial status (never for UI buttons, tabs, or decorative borders).
4. ☐ **Canvas-First Layout:** Hero Net Worth sits unboxed directly on the page canvas.
5. ☐ **Touch Ergonomics:** All pressable controls have at least 44×44pt hitSlop.
6. ☐ **Subtle Hairlines:** Borders use `borderSubtle` (`rgba(255,255,255,0.08)`), radius is 4px sharp.
7. ☐ **No Sci-Fi / Terminal Jargon:** No `//` comment syntax, no all-caps micro-labels, no futuristic buzzwords.
8. ☐ **Complete State Machine:** Loading skeleton, error retry, empty state, and success list all implemented.
9. ☐ **Privacy Masking:** Toggling the eye masks all financial figures globally.
10. ☐ **Offline Honesty:** Debts and recurring settlements are disabled offline with explanatory notices.
11. ☐ **Real Data Resiliency:** Screen layout remains unbroken with ৳100M+ amounts and 40-character merchant names.
12. ☐ **Zero TypeScript Errors:** `tsc --noEmit` produces 0 errors; all test suites green.

---

## 31. TECHNICAL REQUIREMENTS & REFACTORING BOUNDARIES

* **React Native / Expo:** Target Expo SDK ~52.0.28, React Native 0.76.9.
* **Navigation Refactoring:**
  * Update `mobile/app/(tabs)/_layout.tsx` to render the 5 canonical tabs (`Overview`, `Accounts`, `Ledger`, `Plan`, `Settings`).
  * Create `mobile/app/(tabs)/plan.tsx` with internal segmented switcher for Recurring, Budgets, Debts, and Goals.
  * Move administrative settings cleanly to `mobile/app/(tabs)/settings.tsx`.
* **Backend API Additions (Requires Engineering):**
  * Implement `POST /api/v1/accounts/{id}/reconcile` for auditable balance reconciliations.
  * Expose mobile REST endpoints for Financial Reports & NBR IT-10B CSV exports.

---

## 32. REDESIGN & IMPLEMENTATION SEQUENCE

```mermaid
flowchart LR
    S1["1. Design Tokens & Primitives"] --> S2["2. Global 5-Tab Navigation"]
    S2 --> S3["3. Screen 1: Overview"]
    S3 --> S4["4. Screen 2: Accounts"]
    S4 --> S5["5. Screen 3: Ledger"]
    S5 --> S6["6. Screen 4: Plan Hub"]
    S6 --> S7["7. Screen 5: Settings"]
    S7 --> S8["8. Reports & Polish"]
```

1. **Step 1: Tokens & UI Primitives** (`colors.ts`, `typography.ts`, `Button.tsx`, `Input.tsx`, `AmountInput.tsx`, `Card.tsx`).
2. **Step 2: Navigation & Shell** (`(tabs)/_layout.tsx`, 5 visible tabs, retire FAB, establish global privacy masking store).
3. **Step 3: Overview Screen** (`HeroBalanceCard`, Integrated Cashflow Shelf, Action Row, Recent Ledger).
4. **Step 4: Accounts Screen** (Asset class groupings: Liquid vs Savings vs Liabilities, `AccountRow.tsx`).
5. **Step 5: Ledger Screen** (Fast filters, SectionList daily grouping, directional glyph rows, `ModalSheet` fast entry).
6. **Step 6: Plan Hub Screen** (`(tabs)/plan.tsx`, Segment switcher for Recurring, Budgets, Debts, Goals).
7. **Step 7: Settings Screen** (Pure administrative organization, security setup, data export).
8. **Step 8: Native Reporting & Verification** (Balance sheet summary, NBR IT-10B export, QA checklist audit).

---

## 33. REMAINING RISKS & MITIGATIONS

| Risk | Impact | Mitigation Strategy |
|---|---|---|
| **Float Drift on Large BDT Sums** | Balance corruption | Enforce integer minor-unit math (`currency.ts`) across all calculations. |
| **Offline Synchronization Conflicts** | Duplicate ledger entries | Enforce unique client UUIDs in `Idempotency-Key` headers on all mutations. |
| **Cognitive Overload in Plan Tab** | Feature clutter | Keep Plan segmented into 4 clean independent workspaces via top switcher. |
| **Slow Ledger Rendering with 5,000+ Txns** | Scroll stutter | Virtualize via `FlashList` with fixed item heights and memoized row components. |

---

## 34. EXPLICIT ASSUMPTIONS

1. **Single-User Mobile Model:** The initial mobile client operates for a single authenticated user account (multi-user household sharing is reserved for future scope).
2. **Currency:** Primary currency is Bangladeshi Taka (`BDT`); all users operate in BDT.
3. **Pre-Production Architecture:** Substantial refactoring of existing screens, tab layouts, and state stores is fully authorized to achieve production-grade quality.

---

# 🏷️ CANONICAL CLASSIFICATION MATRIX

### 🔒 LOCKED (Decided & Immutable)
* 5-Tab Navigation Model: `Overview`, `Accounts`, `Ledger`, `Plan`, `Settings`.
* Retirement of global floating FAB in favor of contextual action buttons.
* Canvas-first Net Worth hero (unboxed, directly on `#090D16` canvas).
* Monochromatic primary CTA buttons (Slate-50 `#F8FAFC`).
* Semantic color isolation: Emerald `#10B981` (Inflow only), Rose `#F43F5E` (Outflow/Debt only).
* Tabular numerals (`fontVariant: ['tabular-nums']`) on all numbers and dates.
* Plan Hub segmented switcher: `Recurring | Budgets | Debts | Goals`.
* Global and persistent privacy masking (`৳ ••••••`) across all tabs.
* Debt payments presented as pure principal balance reduction.
* Goal deposits classified as internal savings allocations (excluded from monthly expense burn).
* Zero third-party behavioral telemetry for pre-production.
* Explicit offline guard disabling debt payments and recurring settlements when disconnected.

### 💡 RECOMMENDED (Best-Practice Architecture)
* 2-Step progressive, dismissible checklist on first-run Overview.
* Companion transaction creation for transfer fees (Transfer + Transfer Fee expense).
* Subtle receipt paperclip glyph in ledger rows; full preview reserved for detail modal.
* Extract all UI strings into structured i18n dictionaries (`src/locales/en.json`) immediately.

### ⚙️ REQUIRES ENGINEERING (Backend Additions)
* Implementation of dedicated `POST /api/v1/accounts/{id}/reconcile` endpoint.
* Implementation of mobile REST endpoints for Financial Reports & NBR IT-10B CSV download.
* Migration of notification endpoints to standard API envelope format.

### 👤 REQUIRES PRODUCT OWNER (Business Decisions)
* Final approval of NBR IT-10B form field mapping for upcoming Bangladesh tax seasons.
* Subscription pricing tiers and feature gating rules for Pro reports.

### 🚀 FUTURE SCOPE (Phase 2 & 3 Roadmap)
* Full Bangla (`বাংলা`) localization toggle with Bengali Unicode typography.
* Investment & Securities module (CDBL BO account sync, DSE stock valuation, Gold, FDR/DPS calculators).
* Multi-currency conversion engine (USD, EUR, GBP to BDT).
* Automated bank statement parser (PDF/OFX import).
