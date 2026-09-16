# Personal Wealth Management System (ZoraFund / PWMS) — Future Scope Specification

> **Document Status:** Approved Backlog & Technical Specification  
> **Last Updated:** 2026-09-16  
> **Target Platforms:** Mobile (React Native / Expo), Backend (Laravel 13 API / PostgreSQL)

---

## 1. Executive Summary

This document formalizes high-impact architectural and feature expansions identified during our mobile client audit, recurring transaction engine overhaul, and push notification integrations.

These features focus on four core pillars:
1. **Zero-Friction Navigation**: Universal deep-linking from notifications to actionable app views.
2. **Subscription Intelligence**: Automated detection of silent price increases and amount drift.
3. **Streamlined Financial Actions**: One-tap settlement directly from payment reminders.
4. **Resilient Offline Workflows**: Transparent visual tracking and manual control for offline transaction queues.
5. **Mobile Network Efficiency**: Client-side image optimization prior to receipt uploads.

---

## 2. Feature Specifications

```mermaid
graph TD
    A[Notification Drawer] -->|Deep Link Routing| B[Target Screen / Stale Audit / Detail]
    A -->|One-Tap Settle| C[Pre-filled Add Transaction Modal]
    D[Realized Settlement] -->|Price Drift Detection| E[Subscription Amount Variance Alert]
    F[Offline Operations] -->|Queue Visualization| G[Offline Queue Drawer & Replay Engine]
    H[Camera / Gallery Pick] -->|Client Compression| I[Optimized Multipart Upload]
```

---

### Feature 1: Universal In-App Notification Action-URL & Deep Linking

#### Problem Statement
Currently in [`mobile/app/modal/notifications.tsx`](../mobile/app/modal/notifications.tsx), tapping notifications only handles items where `payable_type` is `'recurring'` or `'debt'`. Other notification payloads—such as the **Stale Subscription Audit Digest** (`action_url: '/recurring?tab=stale'`), budget threshold alerts (`action_url: '/analytics'`), and system notifications—carry unhandled `action_url` or `type` strings. Tapping them marks them as read but performs no navigation.

#### Proposed Solution
Implement a universal URL and notification type router inside `notifications.tsx` (and notification push handlers) that parses relative paths, query strings, and entity references into Expo Router destinations.

#### Deep Link Routing Matrix

| Notification Type / Action URL | Payload Fields | Expo Router Target | Behavior / View State |
| :--- | :--- | :--- | :--- |
| `stale_subscription_audit` or `/recurring?tab=stale` | `stale_count`, `annual_burn` | `/(tabs)/recurring` | Focuses the **Dormant / Stale Subscriptions** audit tab. |
| `payable_type: 'recurring'` or `/recurring/{id}` | `payable_id` | `/modal/settlement-history?id={id}` | Opens settlement history & cadence tracking for subscription. |
| `payable_type: 'debt'` or `/debts/{id}` | `payable_id` | `/modal/debt-detail?id={id}` | Opens liability payoff schedule and APR details. |
| `budget_threshold_warning` or `/analytics` | `budget_id`, `category_id` | `/(tabs)/analytics` | Scrolls to the target category budget gauge. |
| `transaction_detail` or `/transactions/{id}` | `transaction_id` | `/modal/transaction-detail?id={id}` | Opens the transaction receipt and metadata sheet. |

#### Implementation Plan
1. **Deep Link Resolver Function** in `mobile/src/utils/deepLink.ts`:
   ```typescript
   export interface ParsedRoute {
     pathname: string;
     params?: Record<string, string>;
   }

   export function resolveNotificationRoute(item: InAppNotification): ParsedRoute | null {
     const data = item.data || {};
     const actionUrl = data.action_url;

     // 1. Explicit action_url mapping
     if (actionUrl) {
       if (actionUrl.includes('/recurring') && actionUrl.includes('tab=stale')) {
         return { pathname: '/(tabs)/recurring', params: { tab: 'stale' } };
       }
       if (actionUrl.startsWith('/recurring')) {
         return { pathname: '/(tabs)/recurring' };
       }
       if (actionUrl.startsWith('/analytics')) {
         return { pathname: '/(tabs)/analytics' };
       }
     }

     // 2. Payable type resolution
     if (data.payable_type === 'recurring' && data.payable_id) {
       return { pathname: '/modal/settlement-history', params: { id: String(data.payable_id) } };
     }
     if (data.payable_type === 'debt' && data.payable_id) {
       return { pathname: '/modal/debt-detail', params: { id: String(data.payable_id) } };
     }

     return null;
   }
   ```
2. Update `handleNotificationPress` in `notifications.tsx` to use the resolver.

---

### Feature 2: Subscription Price-Change & Amount Drift Detection

#### Problem Statement
Streaming platforms, SaaS providers, and gym memberships frequently raise subscription rates without explicit user consent or notice. Users typically don't notice until several billing cycles have elapsed.

#### Proposed Solution
When an expense transaction is matched to a `RecurringTransaction` (via the settlement engine or manual tagging), compare the realized transaction amount against the scheduled recurring commitment. If a variance exists:
1. Calculate the percentage and absolute monetary difference.
2. Flag the subscription rule with a `price_drift` alert status.
3. Notify the user via in-app alert and push notification.
4. Offer a one-click action: **"Update recurring schedule to new amount"** or **"Investigate Overcharge"**.

#### Data Model & Schema Additions
In `RecurringTransaction` model metadata:
```json
{
  "price_drift": {
    "detected_at": "2026-09-16T12:00:00Z",
    "scheduled_amount": 15.99,
    "realized_amount": 17.99,
    "difference": 2.00,
    "percentage_change": 12.51,
    "direction": "increase",
    "transaction_id": "9d023b7e-9844-48f1-a128-09cb69e71b28"
  }
}
```

#### User Interface Mockup (Mobile)
```
┌────────────────────────────────────────────────────────┐
│ Netflix Premium (4K)                   PAID YESTERDAY  │
│ BDT 1,950 / month                                      │
│                                                        │
│ ⚠️ PRICE DRIFT DETECTED: +BDT 250 (+14.7%)             │
│ Last settled at BDT 1,950 (scheduled: BDT 1,700)       │
│                                                        │
│ [ UPDATE SCHEDULE TO 1,950 ]   [ VIEW TRANSACTION ]   │
└────────────────────────────────────────────────────────┘
```

---

### Feature 3: One-Tap "Settle Now" on Upcoming Due Date Reminders

#### Problem Statement
When receiving an upcoming due date reminder (e.g. *"Rent due in 2 days: BDT 25,000"*), the user currently has to:
1. Close the notification drawer.
2. Open the floating action button (`+`).
3. Manually select Expense type, Account, Category, Type amount, and enter Payee.
This friction causes delay and leads to unrecorded cash or bank outflows.

#### Proposed Solution
Add a direct **"SETTLE NOW"** button to due date alert cards in the notification drawer:
1. Clicking **"SETTLE NOW"** marks the notification as read.
2. Directs to `/modal/add-transaction` pre-populated with:
   - `amount`: Scheduled amount from the recurring rule.
   - `category_id`: Preset category from the recurring rule.
   - `account_id`: Default liquid payment account.
   - `payee` / `description`: Pre-filled name (e.g., "Electricity Bill — Settlement").
   - `reference`: Generated recurring tag `REC-{rule_id}-{YYYY-MM-DD}`.
3. The user only needs to verify the balance account and tap **"SAVE TRANSACTION"**.

---

### Feature 4: Offline Transaction Queue Sync Status & Manual Retry Drawer

#### Problem Statement
`offlineQueueStore.ts` persists transactions in local storage when disconnected and replays them when `isConnected` changes to `true`. However:
- Users have no visual awareness that transactions are pending upload.
- If a background replay fails (e.g. 422 Unprocessable Entity due to validation error), the transaction remains stuck without feedback.

#### Proposed Architecture
1. **Floating Offline Status Bar**:
   - Displays in the main layout header whenever `pendingQueue.length > 0`.
   - Neo-brutalist pill: `[ ⚡ 2 TRANSFERS PENDING SYNC ]`.
2. **Offline Sync Queue Modal** (`/modal/offline-queue.tsx`):
   - Displays all queued mutations.
   - Shows payload, timestamp, and retry error message (if failed).
   - Options:
     - **Replay All Now** (forces retry).
     - **Edit Mutation** (fix invalid amounts/categories).
     - **Discard Mutation** (delete orphaned offline change).

---

### Feature 5: Client-Side Pre-Upload Image Compression & WebP Optimization

#### Problem Statement
Modern smartphone cameras capture high-resolution photos ranging from 5MB to 18MB. While our recent refactor enforces a 10MB maximum limit on the client side, uploading large files over mobile data (3G/4G/cellular) creates noticeable latency (5-15s) and consumes bandwidth.

#### Proposed Solution
Integrate `expo-image-manipulator` into [`receiptPicker.ts`](../mobile/src/utils/receiptPicker.ts):
1. Upon photo capture or library selection, process the image before staging:
   - Resize to a maximum bounding box of `1600x1600` (retains full OCR/invoice readability).
   - Compress with `quality: 0.75` using modern `WebP` or optimized `JPEG`.
2. Results:
   - Average file size drops from **7.5 MB to ~350 KB** (95% size reduction).
   - Upload latency drops from **~8 seconds to < 500ms**.
   - Zero visual fidelity loss for receipt audit and tax documentation.

---

## 3. Prioritization & Implementation Matrix

| Phase | Feature | Complexity | Impact | Primary Files Involved |
| :---: | :--- | :---: | :---: | :--- |
| **P1** | **Universal In-App Notification Deep Linking** | Low | High | `mobile/app/modal/notifications.tsx`, `mobile/src/utils/deepLink.ts` |
| **P1** | **Client-Side Image Compression** | Low | High | `mobile/src/utils/receiptPicker.ts`, `expo-image-manipulator` |
| **P2** | **One-Tap Settle from Due Reminders** | Medium | High | `mobile/app/modal/notifications.tsx`, `mobile/app/modal/add-transaction.tsx` |
| **P2** | **Subscription Price Drift Detection** | Medium | High | `app/Modules/Recurring/Services/RecurringService.php`, `mobile/app/(tabs)/recurring.tsx` |
| **P3** | **Offline Queue Drawer & Visual Sync Replay** | Medium | Medium | `mobile/src/store/offlineQueueStore.ts`, `mobile/app/modal/offline-queue.tsx` |

---

## 4. Technical Dependencies & Considerations

1. **Backwards Compatibility**:
   - Any new fields added to notification payloads (such as `price_drift` or `quick_actions`) must have optional fallbacks so older web and mobile client builds continue operating smoothly.
2. **Idempotency**:
   - The "One-Tap Settle" flow must pass an `Idempotency-Key` based on `REC-{id}-{date}` to ensure network reconnects never create duplicate debit entries.
3. **Storage Quotas**:
   - Client-side image compression guarantees that user uploads consume substantially less storage on S3 / local public disks, keeping multi-tenant storage costs low.
