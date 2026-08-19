# Vendor & Contract Renewal Tracker

An enterprise-grade, multi-tenant Vendor & Contract Renewal Tracker built with **Next.js 14 App Router**, **Prisma ORM**, **PostgreSQL**, **Zod**, and **Tailwind CSS**.

---

## 🚀 Key Architecture & Features

### 1. Multi-Tenant Isolation
- **Organization-Level Scoping**: Every database entity (`Vendor`, `Contract`, `NotificationSetting`, `User`) is strictly partitioned by `orgId`.
- **Signed JWT Sessions**: Authenticated requests carry encrypted/signed JWTs with `userId`, `orgId`, and `role`.
- **Edge Middleware (`middleware.ts`)**: Validates tokens on incoming `/api/*` routes and injects tenant headers (`x-org-id`, `x-user-id`, `x-user-role`, `x-user-email`).
- **Query Scoping Guard (`src/lib/tenant.ts`)**: Every Prisma query enforces tenant isolation (`where: { orgId: session.orgId }`) preventing cross-tenant data leakage.

### 2. Relational PostgreSQL Schema (`prisma/schema.prisma`)
- **`Organization`**: Tenant entity with subscription tiers (`FREE`, `STARTER`, `PRO`, `ENTERPRISE`).
- **`User`**: Tenant users with Role-Based Access Control (`ADMIN`, `MEMBER`, `VIEWER`).
- **`Vendor`**: Categorized suppliers (`SAAS`, `INSURANCE`, `LEASE`, `DOMAIN`, `OTHER`), website, and support contacts.
- **`Contract`**: Financial terms, billing cycles (`MONTHLY`, `ANNUAL`, `MULTI_YEAR`), dynamic renewal dates, auto-renewal toggles, cancellation notice lead windows, and contract owners.
- **`NotificationSetting`**: Tenant alert preferences (e.g. `["EMAIL", "SLACK"]`) and customizable lead time thresholds (e.g. `[90, 60, 30, 14, 7]` days).
- **`AlertLog`**: Audit trail of renewal notifications dispatched to stakeholders.

### 3. Zod-Validated API Routes

| Endpoint | Method | Role | Description |
| :--- | :--- | :--- | :--- |
| `/api/auth/register` | `POST` | Public | Register new organization & admin user, issues JWT |
| `/api/auth/login` | `POST` | Public | Tenant login, issues signed JWT session cookie |
| `/api/auth/me` | `GET` | Auth | Authenticated session profile & organization info |
| `/api/vendors` | `GET` | Viewer+ | List & filter vendors with spend aggregates |
| `/api/vendors` | `POST` | Member+ | Create new vendor scoped to tenant org |
| `/api/vendors/[id]` | `GET` | Viewer+ | Fetch single vendor with linked contracts & alerts |
| `/api/vendors/[id]` | `PUT` | Member+ | Update vendor details |
| `/api/vendors/[id]` | `DELETE` | Admin | Cascade delete vendor and associated contracts |
| `/api/contracts` | `GET` | Viewer+ | List contracts with computed renewal deadlines |
| `/api/contracts` | `POST` | Member+ | Create contract with cross-tenant validation |
| `/api/contracts/[id]` | `GET` | Viewer+ | Fetch contract details & calculated notice windows |
| `/api/contracts/[id]` | `PUT` | Member+ | Update terms, renewal dates, or status |
| `/api/contracts/[id]` | `DELETE` | Member+ | Delete contract |
| `/api/notifications` | `GET` | Auth | Retrieve tenant notification settings |
| `/api/notifications` | `PUT` | Admin | Update alert channels and lead time days |
| `/api/seed` | `POST` | Public | Seed database with demo org and 5 sample vendors |

---

## 📦 Getting Started

### 1. Environment Configuration
Copy `.env.example` to `.env` and configure your PostgreSQL database URL:
```bash
cp .env.example .env
```

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/vendor_renewer?schema=public"
JWT_SECRET="vendor_renewer_super_secret_jwt_key_2026_change_in_prod"
```

### 2. Generate Prisma Client & Migrate
```bash
# Generate Prisma Client
npx prisma generate

# Push schema to database
npx prisma db push
```

### 3. Seed Sample Database
Populates **Acme Technologies Inc.**, Admin (`admin@acme.com`), Finance Lead (`finance@acme.com`), and 5 realistic vendors across diverse renewal cycles (AWS, Slack, WeWork, Chubb Insurance, Cloudflare):
```bash
npx tsx prisma/seed.ts
# or
npm run prisma:seed
```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to access the interactive Executive Renewal Dashboard & API Sandbox.
