# Project Handover: Personal Wealth System (PWMS) SaaS

This document provides a technical summary of the PWMS SaaS for the next agent picking up this task.

## 🧱 Tech Stack
- **Backend**: Laravel 13 (PHP 8.3+)
- **Frontend**: Inertia.js + React 19 (TypeScript) + Tailwind 4
- **Database**: PostgreSQL 16 (UUID primary keys)
- **Cache/Queue**: Redis 7
- **DevOps**: Docker Compose (6 services: app, nginx, postgres, redis, queue, scheduler)
- **Auth**: Laravel Breeze (Inertia React TS)
- **Charts**: Recharts

## 🎯 Architecture
The system uses a **Modular DDD-style** structure. All domain logic is located in `app/Modules/`.

### Directory Layout
```
app/Modules/{Module}/
├── Controllers/
├── Models/
├── Services/          # Primary business logic
├── Actions/           # Single-responsibility tasks
├── Requests/          # Validation
├── Routes/            # web.php & api.php (Auto-registered)
├── Database/Migrations/ (Auto-registered)
├── Policies/          # Authorization
└── Events/ & Listeners/
```

### Core Traits
- `HasUuid`: Disables auto-increment; generates UUIDs on creation.
- `BelongsToUser`: Implements global scope for user isolation (multi-tenancy) and auto-sets `user_id`.

## 🧩 Module Status

| Module | Status | Highlights |
| :--- | :--- | :--- |
| **User** | ✅ Done | Profile extensions (currency: BDT, timezone, locale). |
| **Account** | ✅ Done | Service-layer CRUD, balance sync, type support (Bank, Wallet, Cash). |
| **Transaction** | ✅ Done | Full CRUD, advanced filtering, event-driven balance updates. |
| **Goal** | 🚧 Partial | Model/Service/Controller done; Frontend needs full forms. |
| **Snapshot** | ✅ Done | Daily scheduled job to track net worth, income, and expense history. |
| **Insight** | ✅ Done | Rule-based engine (High spending, Goal at risk, Income drop, etc.). |
| **Report** | ✅ Done | Aggregated data for Dashboard and Reports pages. |

## 🌐 Frontend Status
- **Layout**: `AppLayout.tsx` with sidebar and sticky header.
- **Pages**:
    - `Dashboard`: High-fidelity charts (Growth, Breakdown), Stat cards, Recent activities.
    - `Accounts/Index`: Card grid with balance summaries.
    - `Transactions/Index`: Filterable table with pagination.
    - `Reports/Index`: 4 deep-dive analytical charts.

## ⚙️ Key Logic
- **Balance Sync**: `TransactionService` handles balance updates via database transactions. It reverses old effects on update/delete to maintain integrity.
- **Scheduled Jobs**: Defined in `routes/console.php`. Snapshots run at midnight; Insights run at 1 AM.
- **Seeding**: `DemoDataSeeder` generates 6 months of realistic BDT-based history.

## 🚀 How to Run
```bash
docker compose up -d
docker compose exec app php artisan migrate:fresh --seed
npm run dev
```

## 📝 Next Steps
1.  **Goal Forms**: Build the UI to create/update financial goals.
2.  **Insight UI**: Create a notification center or page to view and dismiss insights.
3.  **Account Detail**: Implement `Accounts/Show.tsx` with account-specific charts.
4.  **Transaction Forms**: Build the Modals/Pages for creating transactions.
5.  **Multi-currency**: Expand the user setting to support live exchange rates if needed.
