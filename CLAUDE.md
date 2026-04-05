# Banking Platform — Architecture & Context

## Overview

A full-stack banking application built with a **NestJS** backend and **Angular** frontend inside an **Nx monorepo**. It includes a customer-facing portal with a responsive navy sidebar and a super-admin panel. The UI follows a **TBC Bank** institutional aesthetic: no emojis, teal-blue primary, professional typography.

---

## Stack

| Layer    | Technology                                     |
|----------|------------------------------------------------|
| Monorepo | Nx 21                                          |
| Backend  | NestJS 11 + TypeORM + PostgreSQL               |
| Frontend | Angular 20 (standalone components + Signals)   |
| Auth     | JWT (24h) + bcrypt password + bcrypt passkey   |
| Mail     | Nodemailer (SMTP)                              |
| UI       | PrimeNG + Tailwind JIT + CSS custom properties |
| i18n     | @ngx-translate (en + es)                       |

---

## Running

```bash
npx nx serve api      # port 3000
npx nx serve platform # port 4200
```

Seed admin user:
```bash
npx ts-node apps/api/src/seeds/admin.seed.ts
```

---

## Backend Structure

```
apps/api/src/app/
├── auth/             # JWT auth, register, login, guards, strategies, decorators
├── users/            # User entity (TypeORM), UsersService
├── accounts/         # Account + Transaction + TopUpRequest entities, AccountsService, AccountsController
│   ├── entities/     # account.entity.ts, transaction.entity.ts, top-up-request.entity.ts, transfer-request.entity.ts
│   ├── dto/          # create-account, update-account, create-transaction, account-response,
│   │                 #   transaction-response, account-summary, set-balance,
│   │                 #   create-top-up-request, top-up-request-response,
│   │                 #   create-transfer-request, transfer-request-response
│   └── accounts.constants.ts  # ACCOUNT_TYPES, CURRENCIES, TRANSACTION_TYPES (editable consts)
├── mail/             # Nodemailer MailService
├── admin/            # Admin CRUD (users + accounts + topup + transfers) — delegates to UsersService & AccountsService
└── app.module.ts     # Root module
```

### Key Entities

**Account** (`@Entity('account')`)
- UUID PK, name (varchar 100), type (AccountType), currency (Currency)
- balance (decimal 15,2, stored as string), isActive (bool), isPriority (bool)
- `@ManyToOne(() => User, { onDelete: 'CASCADE' })` + ownerId FK
- `@OneToMany(() => Transaction, t => t.account)`

**Transaction** (`@Entity('transaction')`)
- UUID PK, type (TransactionType), amount (decimal 15,2), description (nullable), balanceAfter (decimal 15,2)
- date via `@CreateDateColumn()`
- `@ManyToOne(() => Account, { onDelete: 'CASCADE' })` + accountId FK

**TopUpRequest** (`@Entity('top_up_request')`)
- UUID PK, accountId FK → Account, userId FK → User
- amount (decimal 15,2, stored as string), note (varchar 500, nullable)
- status: enum `'PENDING' | 'APPROVED' | 'REJECTED'`
- requestedAt (CreateDateColumn), reviewedAt (nullable), reviewedById (nullable FK → User)

**TransferRequest** (`@Entity('transfer_request')`)
- UUID PK, type (`EXTERNAL_BANK | EXTERNAL_CRYPTO | INTERNAL`)
- accountId FK → Account (source), userId FK → User
- amount (decimal 15,2), description (varchar 500)
- Bank fields: beneficiaryName, iban, bic, bankName (all nullable)
- Crypto fields: walletAddress (nullable)
- Internal fields: toAccountId FK → Account (nullable)
- status: `'PENDING' | 'APPROVED' | 'REJECTED'`
- requestedAt (CreateDateColumn), reviewedAt (nullable), reviewedById (nullable FK → User)
- On approve: source account deducted (TRANSFER tx); internal transfers also deposit to target account

**Investment** (`@Entity('investment')`)
- UUID PK, userId FK → User, sourceAccountId FK → Account (nullable, set on accept)
- amount (decimal 15,2), periodDays (int), roiPercentage (decimal 5,2), expectedReturn (decimal 15,2)
- title (varchar 500, nullable), description (varchar 1000, nullable)
- status: `'OFFERED' | 'ACTIVE' | 'COMPLETED' | 'DECLINED' | 'CANCELLED'`
- offeredAt (CreateDateColumn), acceptedAt (nullable), maturityDate (nullable), completedAt (nullable)
- createdById FK → User (admin who created the offer)
- Flow: Admin creates OFFERED → User accepts (WITHDRAWAL tx, money frozen) → ACTIVE → Admin completes at maturity (DEPOSIT tx, principal + return) → COMPLETED
- User can DECLINE offered investments; Admin can CANCEL offered investments

### Editable Constants (`accounts.constants.ts`)

```typescript
ACCOUNT_TYPES = { CHECKING, SAVINGS, ESCROW, CRYPTO } as const
CURRENCIES    = { USD, EUR, AUD } as const
TRANSACTION_TYPES = { DEPOSIT, WITHDRAWAL, TRANSFER } as const
```

### Backend API Routes

#### Auth (public)
```
POST /api/auth/register
POST /api/auth/login
```

#### Accounts (JWT required)
```
GET    /api/accounts                        # list user's accounts
GET    /api/accounts/summary                # totalBalance, activeCount, priorityAccount (BEFORE /:id)
GET    /api/accounts/my-topup-requests      # list user's top-up requests (BEFORE /:id)
GET    /api/accounts/my-transfer-requests   # list user's transfer requests (BEFORE /:id)
POST   /api/accounts                        # create account
GET    /api/accounts/:id                    # get by id (ownership checked)
PATCH  /api/accounts/:id                    # update
DELETE /api/accounts/:id                    # delete
PATCH  /api/accounts/:id/priority           # set as priority (atomic)
PATCH  /api/accounts/:id/toggle             # toggle isActive
GET    /api/accounts/:id/transactions       # list transactions
POST   /api/accounts/:id/transactions       # add transaction (atomic balance update)
POST   /api/accounts/:id/topup-requests     # submit top-up request (PENDING)
POST   /api/accounts/:id/transfer-requests  # submit transfer request (PENDING, validates balance)
GET    /api/accounts/my-investments          # list user's investments (BEFORE /:id)
PATCH  /api/accounts/investments/:id/accept  # accept investment (body: { accountId }), freezes funds
PATCH  /api/accounts/investments/:id/decline # decline investment offer
```

#### Admin (JWT + ADMIN role)
```
GET    /api/admin/users                           # all users (excl. self)
GET    /api/admin/users/pending                   # pending registrations
POST   /api/admin/users                           # create active user
GET    /api/admin/users/:id                       # get user by id
PATCH  /api/admin/users/:id/approve               # approve + send passkey email
PATCH  /api/admin/users/:id/reject                # reject registration
PATCH  /api/admin/users/:id                       # update user fields
DELETE /api/admin/users/:id                       # delete user
PATCH  /api/admin/users/:id/regenerate-passkey    # regenerate passkey + email

GET    /api/admin/users/:userId/accounts          # list user's accounts
GET    /api/admin/users/:userId/accounts/summary  # account summary for user
POST   /api/admin/users/:userId/accounts          # create account for user
PATCH  /api/admin/accounts/:id                    # update account
DELETE /api/admin/accounts/:id                    # delete account
PATCH  /api/admin/accounts/:id/priority           # set priority
PATCH  /api/admin/accounts/:id/toggle             # toggle active
GET    /api/admin/accounts/:id/transactions       # list transactions
POST   /api/admin/accounts/:id/transactions       # add transaction
PATCH  /api/admin/accounts/:id/balance            # directly set balance (admin only)

GET    /api/admin/topup-requests                  # all top-up requests (?status=PENDING|APPROVED|REJECTED)
PATCH  /api/admin/topup-requests/:id/approve      # approve: add DEPOSIT tx + set APPROVED
PATCH  /api/admin/topup-requests/:id/reject       # set REJECTED

GET    /api/admin/transfer-requests                  # all transfer requests (?status=PENDING|APPROVED|REJECTED)
PATCH  /api/admin/transfer-requests/:id/approve      # approve: deduct from source (TRANSFER tx), credit target for INTERNAL
PATCH  /api/admin/transfer-requests/:id/reject       # set REJECTED

GET    /api/admin/users/:userId/investments          # list user's investments
POST   /api/admin/users/:userId/investments          # create investment offer for user
GET    /api/admin/investments                        # all investments (?status=OFFERED|ACTIVE|COMPLETED|DECLINED|CANCELLED)
PATCH  /api/admin/investments/:id/cancel             # cancel offered investment
PATCH  /api/admin/investments/:id/complete           # complete active investment (returns funds + profit)
DELETE /api/admin/investments/:id                    # delete non-active investment
```

### Auth Flow

1. User registers → status `PENDING` → admin notified by email
2. Admin approves → 8-char alphanumeric passkey generated (bcrypt hashed) → emailed to user
3. Login: username/email + password + passkey → JWT issued (24h)
4. Admin role → redirects to `/admin/pending`; user role → `/dashboard`

### TypeORM Notes

- `synchronize: true` in dev (auto-migration)
- DECIMAL columns returned as strings from PostgreSQL; parsed with `parseFloat()` in DTOs
- Atomic operations use `DataSource.createQueryRunner()`:
  - `setPriority`: zero all owner's isPriority → set target to true
  - `addTransaction`: validate funds, update balance + create transaction row
  - `adminApproveTopUp`: update status to APPROVED + create DEPOSIT transaction in one transaction

---

## Frontend Structure

```
apps/platform/src/app/
├── core/
│   ├── models/
│   │   ├── user.model.ts
│   │   └── account.model.ts      # Account, Transaction, AccountSummary, TopUpRequest, TransferRequest interfaces
│   │                             # ACCOUNT_TYPE_OPTIONS, CURRENCY_OPTIONS, TRANSACTION_TYPE_OPTIONS
│   │                             # TopUpRequestStatus, CreateTopUpRequestPayload
│   │                             # TransferType, TransferRequestStatus, CreateTransferRequestPayload
│   ├── services/
│   │   ├── auth.service.ts       # signals-based; JWT stored in localStorage
│   │   ├── accounts.service.ts   # user + admin account/transaction/topup/transfer HTTP methods
│   │   ├── admin.service.ts      # user CRUD + topup/transfer management (admin panel)
│   │   └── language.service.ts
│   ├── interceptors/
│   │   └── auth.interceptor.ts   # attaches Bearer token to every request
│   ├── guards/
│   │   ├── auth.guard.ts
│   │   └── admin.guard.ts
│   └── components/
│       └── lang-switcher/
├── shared/
│   └── components/
│       ├── account-form/         # create + edit account dialog (mode driven by account input)
│       ├── transaction-form/     # add transaction dialog (open() resets + shows)
│       └── set-balance-form/     # admin direct balance override dialog
└── features/
    ├── auth/
    │   ├── login/                # Solid #001e2d bg, pi-building-columns icon
    │   └── register/             # Same treatment; pi-check-circle on success
    ├── user-layout/              # Responsive navy sidebar shell for user-facing pages
    │   └── user-layout.component # collapsed + mobileOpen signals; NavigationEnd auto-close
    ├── dashboard/                # Hero balance bar + stat cards + investment sections (offers, active progress, completed)
    ├── accounts/
    │   ├── account-list/         # Account cards with priority border-top, status-dot badges
    │   └── account-detail/       # Navy hero panel, pi-inbox empty state, styled tx types
    ├── top-up/                   # User top-up request form + my requests table
    │   └── top-up.component
    ├── transfers/                # External (bank/crypto) + internal transfer forms with visual summary
    │   └── transfers.component   # Tab-based: Transfer / Internal Transfer; my requests table
    └── admin/
        ├── admin.component       # Responsive navy sidebar + router-outlet
        └── pages/
            ├── pending/
            ├── user-list/        # Search in page-header, icon-only action buttons with tooltips
            ├── user-detail/      # Full account mgmt per user; pi-star for priority
            ├── add-user/
            ├── topup-requests/   # Filter tabs (All/Pending/Approved/Rejected), approve/reject actions
            └── transfer-requests/ # Same pattern as topup-requests for transfer approve/reject
```

### Routing

```typescript
''                → redirect to auth/login

auth/login        → LoginComponent (public)
auth/register     → RegisterComponent (public)

admin/            → AdminComponent [authGuard, adminGuard] (sidebar shell)
  pending         → PendingComponent
  users           → UserListComponent
  users/:id       → UserDetailComponent
  add-user           → AddUserComponent
  topup-requests     → TopupRequestsComponent
  transfer-requests  → TransferRequestsComponent

''                → UserLayoutComponent [authGuard] (sidebar shell, prefix match)
  dashboard       → DashboardComponent
  accounts        → AccountListComponent
  accounts/:id    → AccountDetailComponent
  top-up          → TopUpComponent
  transfers       → TransfersComponent
```

The user layout uses a `path: ''` parent route (prefix match) with `canActivate: [authGuard]`. Admin routes are declared first to take precedence. The root `redirectTo: 'auth/login'` uses `pathMatch: 'full'` to only match the exact empty URL.

### Responsive Sidebar

Both `UserLayoutComponent` and `AdminComponent` share the same sidebar pattern:
- `collapsed = signal(false)` — desktop: 260px expanded ↔ 64px icon-only
- `mobileOpen = signal(false)` — mobile: hidden by default; opens as fixed overlay with backdrop
- `Router.events` subscription to `NavigationEnd` → auto-closes mobile sidebar on route change
- Collapse toggle button: `hidden lg:flex` (desktop only)
- Hamburger button in `.mobile-topbar` (visible only on mobile via CSS)

### Design System (TBC Bank Palette)

**Colors** (CSS custom properties in `styles.scss`):
```css
--color-navy:         #001e2d   /* sidebar background */
--color-navy-mid:     #001357   /* hover states */
--color-navy-light:   #e8f4fb

--color-brand:        #0094cc   /* primary teal-blue — buttons, active states */
--color-brand-dark:   #007aab
--color-brand-light:  #e0f4fd

--color-accent:       #00adee
--color-accent-mid:   #8dcbf8

--color-bg:           #f9fafa   /* page background */
--color-surface:      #ffffff
--color-border:       #e2e8ed

--color-success:      #15803D
--color-danger:       #B91C1C
--color-warning:      #B45309
--color-warning-light: #fefce8
--color-muted:        #6B7280
--color-text:         #0f1215   /* near-black */
```

**Tailwind extensions**: `bg-navy`, `bg-brand`, `text-muted`, `border-border`, `bg-bg`, `text-text`, `text-accent` (all reference CSS vars)

**Global utility classes** (`styles.scss`):
- `.app-layout` — flex row, full height
- `.app-sidebar` — 260px navy sidebar; `.collapsed` = 64px icon-only; `.mobile-open` = fixed overlay
- `.sidebar-overlay-backdrop` — dark translucent backdrop for mobile sidebar
- `.sidebar-brand-label`, `.link-label` — hidden when collapsed
- `.app-main` — flex 1, padded content area
- `.mobile-topbar` — hamburger + title bar, hidden on lg+, flex on mobile
- `.sidebar-link` / `.sidebar-link.active` — nav item styling
- `.card` — white surface card with border/shadow
- `.stat-card` / `.stat-label` / `.stat-value` / `.stat-sub` — metric card
- `.data-table` / `th` / `td` — table styles
- `.page-header` — flex row: title left, actions right
- `.page-title` / `.page-subtitle` — standardized headings
- `.status-dot` — `::before` colored dot; variants: `.active`, `.inactive`, `.pending`, `.rejected`
- `.account-card-priority` — brand teal-blue top border for priority accounts

### Shared Component API

**`AccountFormComponent`** (`app-account-form`)
- `visible = model(false)` — two-way dialog visibility
- `account = input<Account | null>(null)` — null → create mode; Account → edit mode
- `loading = input(false)`
- `submitted = output<CreateAccountPayload>()` — emits on valid submit
- Form auto-populates when dialog opens (effect watches `visible`)

**`TransactionFormComponent`** (`app-transaction-form`)
- `visible = model(false)`
- `loading = input(false)`
- `submitted = output<CreateTransactionPayload>()`
- `open()` — resets fields and shows dialog; call via `@ViewChild`

**`SetBalanceFormComponent`** (`app-set-balance-form`)
- `visible = model(false)`
- `account = input<Account | null>(null)` — used for subtitle
- `loading = input(false)`
- `submitted = output<number>()` — emits the new balance
- `open(currentBalance: number)` — pre-fills + shows; call via `@ViewChild`

### i18n

Translation files at `apps/platform/public/i18n/{en,es}.json`.

Key namespaces:
- `common.*` — shared labels (appName, signOut, cancel, save)
- `auth.login.*` / `auth.register.*`
- `dashboard.*`
- `user.layout.*` — user sidebar nav labels (navDashboard, navAccounts, navTopUp, navTransfers, roleUser)
- `admin.layout.*` — admin sidebar nav labels (navPending, navAllUsers, navAddUser, navTopUpRequests, navTransferRequests)
- `admin.pending.*` / `admin.userList.*` / `admin.addUser.*` / `admin.topup.*` / `admin.transfers.*`
- `accounts.*` — account list, detail, forms, toasts, errors
- `accounts.card.topUp` — "Top Up" button on account cards
- `accounts.edit.*` — edit dialog header
- `accounts.admin.setBalance.*` — set balance dialog
- `adminUserDetail.*` — admin user detail page
- `topup.*` — user top-up request page (form + my requests table)
- `transfers.*` — user transfer page (external bank/crypto + internal transfer forms + my requests table)

---

## Environment

`apps/api/.env` (copy from `.env.example`):
```
DATABASE_URL=postgresql://...
JWT_SECRET=...
MAIL_HOST=...
MAIL_USER=...
MAIL_PASS=...
ADMIN_EMAIL=...
ADMIN_PASSWORD=...
```
