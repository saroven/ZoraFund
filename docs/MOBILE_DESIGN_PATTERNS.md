# ZoraFund Mobile App — Design Patterns & Architectural Guidelines

> **Target Audience:** Future AI Agents and Engineers working on the ZoraFund mobile application (`mobile/`).  
> **Core Principle:** **"A serious financial instrument with a modern interface — NOT an AI-generated fintech dashboard."**

---

## 1. Core Philosophy & Product Identity

ZoraFund is an institutional-grade Personal Wealth Management and Financial Intelligence platform. Users trust it with real money, investments, debts, and net worth calculations.

### Tone & Character:
- **Trustworthy · Calm · Financial · Mature · High-Utility · Legible**
- **Restraint over decoration.** Prefer removing visual noise over adding new elements.
- **Financial usability over screenshot aesthetics.** Numbers and ledgers are working tools, not decorative graphics.

---

## 2. Explicit Anti-Patterns (What AI Agents MUST NOT Do)

| Anti-Pattern | Why It Fails | What to Do Instead |
| :--- | :--- | :--- |
| **Double Icons / Redundant Symbols** | Rendering `<Plus />` alongside literal text `"+ RECORD ENTRY"` creates `+ + RECORD ENTRY`. | If an icon is rendered, do not include the symbol in the text string. |
| **"Everything is a Card" Trap** | Nesting every balance, metric, and list in a rounded bordered box creates visual fatigue and feels like an AI widget template. | Allow hero positions and primary sections to sit directly on the page background. Use typography, spacing, and hairline dividers for structure. |
| **Code Comment Prefixes (`// TAG`)** | Adding `//` to tags/headers is developer-terminal AI slop. | Use clean, quiet title or sentence case (e.g. `Portfolio Summary`, `Net Worth`). |
| **Vague Sci-Fi / AI Jargon** | Terms like `INTELLIGENCE`, `TRAJECTORY`, `VELOCITY MATRIX` sound pretentious and obscure the actual feature. | Use concrete, standard financial actions: `Insights`, `Net Worth`, `Cash Flow`, `Spending Breakdown`. |
| **Video Game Badges (`SCORE 79`)** | Loud, glowing score pills feel like gaming mechanics rather than financial metrics. | Use quiet, discoverable text links: `Health Score: 79` with a subtle icon linking to diagnostics. |
| **Shouting All-Caps Micro-Labels** | Stacking `PORTFOLIO OVERVIEW`, `TOTAL NET POSITION`, `ACTIVITY RECORD` in 8px tracking-wide caps creates clutter and impairs readability. | Use natural Title Case (`Net Worth`, `Recent Transactions`) in 13–16px weights. |
| **Redundant Status Pills** | Adding pills like `+SURPLUS POSITION` right next to the balance when inflow/outflow are displayed directly below. | Let the numbers speak for themselves. Avoid decorative redundant pills. |
| **Neon / Glowing Charts** | 35% opacity gradients and thick neon glow lines look like generic crypto/gambling apps. | Use crisp 2px line strokes, faint 0.08 gradient opacity fading to 0.0, and quiet hairline gridlines. |
| **Synthetic / Fake Data Back-Casting** | Fabricating synthetic curves when historical data is missing is dishonest financial software practice. | Render an honest data-accumulation milestone state explaining that history is accumulating. |
| **Brand Color Colliding with Income** | Using the same emerald green for CTA buttons and positive cashflow confuses brand identity with financial profit. | Use monochrome high contrast for primary action buttons (`#F8FAFC` on dark), reserving emerald green strictly for money coming in. |

---

## 3. Color Token System (`mobile/src/theme/colors.ts`)

```typescript
import { colors } from '../../theme/colors';
```

### Surfaces & Depth
- `colors.background` (`#090D16`): The deepest root page background. Hero sections and root views rest directly here.
- `colors.surface` (`#0F172A`): Card containers, list item ledgers, metric shelves.
- `colors.surfaceElevated` (`#1E293B`): Active segment pills, modal surfaces, floating controls.

### Borders
- `colors.borderSubtle` (`rgba(255, 255, 255, 0.08)`): **Standard hairline border**. Use this for 95% of dividers, card boundaries, and segment tabs. Never use harsh 1.5px or 2px bright borders.
- `colors.border` (`#1E293B`): Deeper hairline divider for internal list rows.

### Action System (Monochrome)
- `colors.brandPrimary` (`#F8FAFC` — Slate-50): Primary action button background (e.g. `Record Entry`).
- `colors.brandPrimaryText` (`#0F172A` — Slate-900): Primary action button text.
- `colors.surface` + `colors.borderSubtle`: Secondary action buttons (e.g. `Insights`).

### Semantic Financial Status (STRICT SEMANTIC USAGE ONLY)
- `colors.income` (`#10B981` — Emerald): Strictly for positive monetary inflows, gains, profits.
- `colors.incomeMuted` (`rgba(16, 185, 129, 0.08)`): Very subtle background tint for income badges.
- `colors.expense` (`#F43F5E` — Rose): Strictly for monetary outflows, bills, debts, deficits.
- `colors.expenseMuted` (`rgba(244, 63, 94, 0.08)`): Very subtle background tint for expense/warning alerts.
- `colors.secondary` (`#38BDF8` — Sky): Account transfers, category accents.

---

## 4. Typography Rules (`mobile/src/theme/typography.ts`)

### 1. Tabular Numerals for All Financial Values
Whenever rendering balances, currency, percentages, or metrics, always ensure tabular numbers so columns align and numbers don't jump:
```typescript
style: {
  ...typography.tabular.lg, // includes fontVariant: ['tabular-nums']
  fontSize: 22,
  fontWeight: '700',
  color: colors.textPrimary,
}
```

### 2. Balance Hierarchy
- **Hero Balance:** `fontSize: 34-36`, `fontWeight: '700'`, tabular numbers, sits directly on the page without heavy bounding boxes.
- **Section Headers:** `fontSize: 16-18`, `fontWeight: '600'`, title case (e.g., `Recent Transactions`, `Upcoming & Due Soon`).
- **Secondary Links:** `fontSize: 12`, `fontWeight: '500'`, `color: colors.textSecondary` (e.g., `View all →`).
- **Metric Labels:** `fontSize: 11-12`, `fontWeight: '500'`, `color: colors.textMuted` (e.g., `Inflow`, `Outflow`, `Liquid Assets`).

---

## 5. UI Component Recipes & Standard Patterns

### Recipe A: Primary & Secondary Action Button Row
```tsx
<View style={styles.actionRow}>
  {/* High contrast monochrome primary CTA */}
  <TouchableOpacity
    style={styles.actionBtnPrimary}
    onPress={() => router.push('/modal/add-transaction')}
    activeOpacity={0.8}
  >
    <Plus size={15} color={colors.brandPrimaryText} strokeWidth={2.5} />
    <Text style={styles.actionBtnPrimaryText}>RECORD ENTRY</Text>
  </TouchableOpacity>

  {/* Quiet secondary CTA with concrete action name */}
  <TouchableOpacity
    style={styles.actionBtnSecondary}
    onPress={() => router.push('/modal/insights')}
    activeOpacity={0.8}
  >
    <TrendingUp size={14} color={colors.textSecondary} />
    <Text style={styles.actionBtnSecondaryText}>Insights</Text>
  </TouchableOpacity>
</View>
```
*Styles:*
```typescript
actionRow: {
  flexDirection: 'row',
  gap: 10,
},
actionBtnPrimary: {
  flex: 2,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  backgroundColor: colors.brandPrimary,
  paddingVertical: 12,
  borderRadius: 4,
},
actionBtnPrimaryText: {
  ...typography.monoPrimary.label,
  fontSize: 11,
  color: colors.brandPrimaryText,
  fontWeight: '700',
  letterSpacing: 0.5,
},
actionBtnSecondary: {
  flex: 1,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  backgroundColor: colors.surface,
  borderWidth: 1,
  borderColor: colors.borderSubtle,
  paddingVertical: 12,
  borderRadius: 4,
},
actionBtnSecondaryText: {
  ...typography.body.sm,
  fontSize: 12,
  color: colors.textSecondary,
  fontWeight: '600',
},
```

---

### Recipe B: Inflow / Outflow / Liquid Shelf
Three balanced financial metrics separated by subtle hairlines:
```tsx
<View style={styles.cashflowBar}>
  <View style={styles.cashflowItem}>
    <Text style={styles.cashflowLabel}>Inflow</Text>
    <Text style={[styles.cashflowValue, { color: colors.income }]}>
      +{formatCurrency(monthlyIncome, currency)}
    </Text>
  </View>

  <View style={styles.verticalDivider} />

  <View style={styles.cashflowItem}>
    <Text style={styles.cashflowLabel}>Outflow</Text>
    <Text style={[styles.cashflowValue, { color: colors.expense }]}>
      -{formatCurrency(monthlyExpenses, currency)}
    </Text>
  </View>

  <View style={styles.verticalDivider} />

  <View style={styles.cashflowItem}>
    <Text style={styles.cashflowLabel}>Liquid Assets</Text>
    <Text style={styles.cashflowValue}>
      {formatCurrency(liquidAssets, currency)}
    </Text>
  </View>
</View>
```
*Styles:*
```typescript
cashflowBar: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  backgroundColor: colors.surface,
  borderWidth: 1,
  borderColor: colors.borderSubtle,
  paddingVertical: 12,
  paddingHorizontal: 10,
  borderRadius: 6,
  marginBottom: 16,
},
cashflowItem: {
  flex: 1,
  alignItems: 'center',
},
verticalDivider: {
  width: 1,
  height: 24,
  backgroundColor: colors.borderSubtle,
},
cashflowLabel: {
  ...typography.body.sm,
  fontSize: 11,
  color: colors.textMuted,
  marginBottom: 3,
  fontWeight: '500',
},
cashflowValue: {
  ...typography.tabular.sm,
  fontSize: 13,
  color: colors.textPrimary,
  fontWeight: '600',
},
```

---

### Recipe C: Standard Ledger List Container
For listing transactions, obligations, or accounts without heavy nested cards:
```tsx
<View style={styles.sectionHeader}>
  <Text style={styles.sectionTitle}>Recent Transactions</Text>
  <TouchableOpacity onPress={() => router.push('/(tabs)/transactions')}>
    <Text style={styles.seeAllText}>View all →</Text>
  </TouchableOpacity>
</View>

<View style={styles.ledgerContainer}>
  {items.map((item, index) => (
    <ItemRow key={item.id} isLast={index === items.length - 1} {...item} />
  ))}
</View>
```
*Styles:*
```typescript
sectionHeader: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginTop: 22,
  marginBottom: 10,
},
sectionTitle: {
  ...typography.display.md,
  fontSize: 16,
  color: colors.textPrimary,
  fontWeight: '600',
},
seeAllText: {
  ...typography.body.sm,
  fontSize: 12,
  color: colors.textSecondary,
  fontWeight: '500',
},
ledgerContainer: {
  backgroundColor: colors.surface,
  borderWidth: 1,
  borderColor: colors.borderSubtle,
  borderRadius: 6,
  paddingHorizontal: 12,
  overflow: 'hidden',
},
```

---

### Recipe D: Calm Financial Alert Banner
For payment warnings or debt alerts:
```tsx
<View style={styles.overdueBanner}>
  <AlertTriangle size={14} color={colors.danger} />
  <Text style={styles.overdueBannerText}>
    {count} payment{count > 1 ? 's' : ''} require attention
  </Text>
</View>
```
*Styles:*
```typescript
overdueBanner: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 6,
  backgroundColor: 'rgba(244, 63, 94, 0.08)',
  borderWidth: 1,
  borderColor: 'rgba(244, 63, 94, 0.25)',
  borderRadius: 4,
  paddingHorizontal: 10,
  paddingVertical: 6,
  marginBottom: 10,
},
overdueBannerText: {
  ...typography.body.sm,
  color: colors.danger,
  fontWeight: '600',
  fontSize: 11,
},
```

---

## 6. Verification Checklist Before Committing Any UI Code

Any AI agent modifying mobile screens should run through this quick checklist:
1. [ ] **No Double Icons:** Did you check that buttons don't have `<Icon />` plus literal characters like `+` in text?
2. [ ] **Tabular Numerals:** Are all money values, amounts, and dates using `tabular-nums`?
3. [ ] **Restrained Colors:** Are emerald and rose strictly reserved for financial values and not general UI chrome?
4. [ ] **No Sci-Fi Shouting:** Did you avoid code syntax (`//`), all-caps micro-labels, and vague buzzwords (`INTELLIGENCE`, `TRAJECTORY`)?
5. [ ] **Subtle Hairlines:** Are all borders `borderSubtle` (`rgba(255, 255, 255, 0.08)`) with `4px` or `6px` radii?
6. [ ] **TypeScript Clean:** Run `node ./node_modules/typescript/bin/tsc --noEmit` in `mobile/` and ensure 0 errors.
7. [ ] **Tests Green:** Run `npm test` in `mobile/` and ensure all test suites pass.
