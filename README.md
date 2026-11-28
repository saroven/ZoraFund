# ZoraFund

**ZoraFund** is a personal wealth management platform with a **Laravel 12 + Inertia.js (React 19)** web application and an **offline-first Expo / React Native** mobile app.

---

## Key Features

- **Accounts & Net Worth**: Track bank accounts, digital wallets, cash reserves, credit cards, and account reconciliations.
- **Transactions**: Income, expenses, and transfers with category breakdown, receipt attachments, CSV import/export, and a slide-over detail drawer.
- **Planning**: Monthly category budgets, savings goals (with deposit/withdraw tracking), and recurring commitments with settlement & subscription audit.
- **Loans & People**: Track money borrowed (**Money I Owe**), money lent (**Money I Lent**), and person-by-person balances (**People**), with optional account linking (`No account` supported).
- **Intelligence & Reports**: Financial health score diagnostics, automated spending insights, printable statements, and shareable monthly summaries.
- **Offline-First Mobile Sync**: Local SQLite (`op-sqlite` + `drizzle-orm`) persistence on Android with automatic background sync to the Laravel REST API (`/api/v1/sync`).

---

## Tech Stack

- **Backend**: Laravel 12, PHP 8.3, PostgreSQL 16, Redis 7, Laravel Sanctum
- **Web Frontend**: Inertia.js v2, React 19, TypeScript, Tailwind CSS v4, `motion/react`, Recharts, Lucide Icons
- **Mobile App (`mobile/`)**: Expo SDK 52, React Native, Expo Router, TanStack Query, Zustand, Drizzle ORM + SQLite
- **Infrastructure**: Docker Compose (`zorafund_app`, `zorafund_nginx`, `zorafund_postgres`, `zorafund_redis`, `zorafund_queue`, `zorafund_scheduler`)

---

## Quick Start (Docker)

### 1. Configure Environment
```bash
cp .env.example .env
```

### 2. Build Web Assets
```bash
npm install
npm run build
```

### 3. Start Docker Services & Seed Demo Data
```bash
docker compose up -d --build
docker compose exec app php artisan key:generate --force
docker compose exec app php artisan migrate:fresh --seed --force
```

The web app will be available at **`http://localhost:8080`**.

### Demo Credentials
| Role / Plan | Email | Password |
| :--- | :--- | :--- |
| **Demo User (Superadmin / Premium)** | `demo@zorafund.test` | `password` |
| **Test User (Free)** | `test@example.com` | `password` |

---

## Mobile App (`mobile/`)

### Development & Testing
```bash
cd mobile
npm install
npm run typecheck
npm test
```

### Build Android Release APK & Install via ADB
```bash
cd mobile
npm run build:apk
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

---

## License

This project is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).
