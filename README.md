# 🔧 Spart – Workshop Management System

A production-ready, modern SaaS workshop management system built with Next.js 16, TypeScript, MySQL, and Drizzle ORM.

---

## ✨ Features

| Module | Features |
|--------|----------|
| 🔐 **Auth** | Login, logout, role-based access (Admin/Kasir), session management |
| 👥 **Customers** | Full CRUD, search, pagination, detail with history |
| 🚗 **Vehicles** | Register vehicles, service history, estimation tracking |
| 📦 **Products** | Inventory management, stock adjustment, low-stock alerts |
| 🔧 **Services** | Service catalog with pricing |
| 📄 **Invoices** | Full invoice workflow, PDF export, payment tracking |
| 💳 **Online payment** | Xendit payment links, paid invoices update themselves |
| 🔔 **Reminders** | Service reminders, WhatsApp wa.me integration |
| 📊 **Reports** | Revenue/profit charts, Excel export |
| 🌙 **Dark Mode** | Full dark/light mode toggle |
| 📱 **Mobile** | Fully responsive, mobile-first design |

---

## 🛠 Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: TailwindCSS + custom design system
- **UI Components**: Radix UI primitives (custom-built)
- **Database**: MySQL 8 with Drizzle ORM
- **Auth**: Better Auth (credential-based)
- **Tables**: TanStack Table v8
- **Forms**: React Hook Form + Zod
- **State**: Zustand
- **Charts**: Recharts
- **PDF**: jsPDF + jspdf-autotable
- **Excel**: SheetJS (xlsx)
- **Deployment**: Docker + Docker Compose + Nginx

---

## 🚀 Quick Start (Local Development)

### Prerequisites

- Node.js 22+
- MySQL 8.0+
- npm or pnpm

### 1. Clone & Install

```bash
git clone https://github.com/yudiyahrian/bengkel-app.git
cd bengkel-app
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env.local
```

Fill in these values in `.env.local`:

```env
DATABASE_USER="root"
DATABASE_PASSWORD="your_mysql_password"
BETTER_AUTH_SECRET="your-own-secret"
```

Make your own `BETTER_AUTH_SECRET` with this command. Whoever knows it can log in as an admin, so in production every page shows an error until it has a value of your own:

```bash
node -p "crypto.randomBytes(32).toString('hex')"
```

### 3. Create Database

```sql
CREATE DATABASE bengkel_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. Create the Tables

```bash
npm run db:push
```

Run `npm install` and this command again after every update of Spart. Your data stays.

### 5. Create Your Admin Account

```bash
npm run user:create
```

There is no public sign-up, so nobody can make their own account. Run this command again for every cashier.

### 6. Seed Demo Data (Optional)

```bash
npm run db:seed
```

### 7. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and log in with your account.

### Demo Accounts (Only for a Public Demo)

Set `DEMO_SEED_KEY` in `.env.local` to a secret value of your own, restart the app and open `/api/demo/create?key=YOUR_VALUE` once. This makes two accounts:

- Admin: `admin@workshop.com` / `admin123`
- Kasir: `kasir@workshop.com` / `kasir123`

The login page then shows these passwords to everybody. Leave `DEMO_SEED_KEY` empty on a real installation, and delete these two users from the `user` table if they are already there.

---

## 🐳 Docker

Docker brings its own MySQL and Nginx, so you need nothing else.

```bash
cp .env.example .env
```

Fill in these three values in `.env`:

| Setting | Value |
|---------|-------|
| `DATABASE_PASSWORD` | Your own password from letters and numbers, for example from `openssl rand -hex 16`. MySQL keeps the one from the first start. |
| `BETTER_AUTH_SECRET` | Your own secret, for example from `openssl rand -hex 32` |
| `BETTER_AUTH_URL` | The address in the browser: `http://localhost` |

```bash
# Build and start everything. This also creates the tables.
docker compose up -d --build

# Create your admin account, and later one for every cashier
docker compose run --rm tools npm run user:create

# Demo data (optional)
docker compose run --rm tools npm run db:seed
```

Open [http://localhost](http://localhost) and log in with your account.

---

## 🖥 VPS Deployment Guide

### 1. Server Setup (Ubuntu 22.04)

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker

# Install Docker Compose
sudo apt install docker-compose-plugin -y

# Verify
docker --version
docker compose version
```

### 2. Clone Repository

```bash
cd /opt
sudo git clone https://github.com/yudiyahrian/bengkel-app.git
cd bengkel-app
sudo chown -R $USER:$USER .
```

### 3. Configure Environment

```bash
cp .env.example .env
nano .env
```

Fill in the three values from the [Docker](#-docker) part. `BETTER_AUTH_URL` is `https://your-domain.com` here.

### 4. HTTPS with Let's Encrypt

Without HTTPS, passwords travel over the internet unprotected. Get the certificate before the first start, because Certbot needs port 80:

```bash
# Install Certbot
sudo apt install certbot -y

# Get certificate
sudo certbot certonly --standalone -d your-domain.com

# Copy certs
mkdir -p docker/nginx/certs
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem docker/nginx/certs/
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem docker/nginx/certs/
```

Then open `docker/nginx/conf.d/default.conf`:

1. Remove the `#` in front of `return 301`.
2. Remove the `#` in front of every line of the HTTPS block at the end.
3. Write your domain there in place of `your-domain.com`.

A certificate is valid for 90 days. To renew it:

```bash
docker compose stop nginx
sudo certbot renew
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem docker/nginx/certs/
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem docker/nginx/certs/
docker compose start nginx
```

### 5. Deploy

```bash
# Build and start everything. This also creates the tables.
docker compose up -d --build

# Create your admin account
docker compose run --rm tools npm run user:create

# Check status
docker compose ps
docker compose logs -f app
```

### 6. Firewall Setup

```bash
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
```

### 7. Updates and Backups

```bash
# Update to the newest version
git pull
docker compose up -d --build

# Save all data in a file. Keep a copy of it on another computer.
docker compose exec -T mysql sh -c 'exec mysqldump --no-tablespaces -u bengkel_user -p"$MYSQL_PASSWORD" bengkel_db' > backup.sql

# Bring the data from that file back. This replaces what is there now.
docker compose exec -T mysql sh -c 'exec mysql -u bengkel_user -p"$MYSQL_PASSWORD" bengkel_db' < backup.sql
```

---

## 📁 Folder Structure

```
bengkel-app/
├── app/                        # Next.js App Router
│   ├── login/                  # Login page
│   ├── dashboard/              # Dashboard
│   ├── customers/              # Customer management
│   │   └── [id]/               # Customer detail
│   ├── vehicles/               # Vehicle management
│   │   └── [id]/               # Vehicle detail
│   ├── products/               # Product/inventory
│   ├── services/               # Service catalog
│   ├── invoices/               # Invoice management
│   │   ├── new/                # Create invoice
│   │   └── [id]/               # Invoice detail
│   ├── reminders/              # Reminders
│   ├── reports/                # Analytics
│   └── api/
│       ├── auth/               # Better Auth handler
│       ├── demo/               # Demo accounts for a public demo
│       └── xendit/             # Xendit reports online payments here
│
├── actions/                    # Server Actions
│   ├── customers.ts
│   ├── vehicles.ts
│   ├── invoices.ts
│   ├── products.ts
│   ├── reminders.ts
│   └── xendit.ts
│
├── components/
│   ├── ui/                     # Reusable UI primitives
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── dialog.tsx
│   │   ├── select.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── skeletons.tsx
│   │   └── delete-confirm-dialog.tsx
│   └── layout/
│       ├── sidebar.tsx
│       ├── header-bar.tsx
│       ├── global-search.tsx
│       └── theme-provider.tsx
│
├── features/                   # Feature modules
│   ├── auth/
│   ├── customers/
│   ├── dashboard/
│   ├── invoices/
│   ├── payments/
│   ├── products/
│   ├── reminders/
│   ├── reports/
│   ├── services/
│   └── vehicles/
│
├── db/
│   ├── schema/
│   │   └── index.ts            # Full Drizzle schema
│   ├── migrations/             # Generated migrations
│   ├── index.ts                # DB connection
│   ├── accounts.ts             # Makes an account that can log in
│   ├── create-user.ts          # The command npm run user:create
│   ├── env.ts                  # Reads .env.local for the commands
│   └── seed.ts                 # Demo data seeder
│
├── lib/
│   ├── auth.ts                 # Better Auth server config
│   ├── auth-client.ts          # Better Auth client
│   ├── auth-server.ts          # Server-side auth helpers
│   ├── demo.ts                 # Switches the demo accounts on or off
│   ├── errors.ts               # Error messages for the user
│   ├── payment.ts              # Paid, down payment or unpaid
│   ├── utils.ts                # Utilities, formatters, WA generator
│   └── xendit.ts               # Payment links and incoming payments
│
├── schemas/
│   └── index.ts                # Zod validation schemas
│
├── types/
│   └── index.ts                # TypeScript type definitions
│
├── proxy.ts                    # Sends visitors without a login to the login page
├── docker-compose.yml          # Docker Compose config
├── Dockerfile                  # Production Docker image
├── drizzle.config.ts           # Drizzle ORM config
├── tailwind.config.ts          # Tailwind config
└── next.config.ts              # Next.js config
```

---

## 🔑 User Roles

| Feature | Admin | Kasir |
|---------|-------|-------|
| Dashboard | ✅ | ✅ without profit |
| Customers, vehicles, reminders | ✅ | ✅ |
| Create invoices, payments, payment links | ✅ | ✅ |
| Delete invoices | ✅ | ❌ |
| Products, stock, services | ✅ | ❌ can only sell them |
| Cost prices and profit | ✅ | ❌ |
| Reports | ✅ | ❌ |

The server checks these rules for every action. Accounts are only made with `npm run user:create`.

---

## 💳 Online Payment with Xendit (Optional)

1. In the Xendit dashboard, generate a secret API key with the permission **Write** for **Money-in products** and **None** for everything else. A key that starts with `xnd_development_` only takes test payments.
2. Open the webhook settings there. Enter `https://your-domain.com/api/xendit/webhook` for paid invoices, and copy the webhook verification token. Xendit cannot reach `localhost`.
3. Put both into `.env` (`.env.local` without Docker) and restart Spart:

```env
XENDIT_SECRET_KEY="your-secret-key"
XENDIT_WEBHOOK_TOKEN="your-webhook-verification-token"
```

**Link Bayar** on an invoice then makes a link for the amount that is still open. The link is valid for 3 days, and the invoice updates itself when the customer pays.

---

## 📱 WhatsApp Integration

Spart uses `wa.me` links (no API required):

```
https://wa.me/<phone>?text=<encoded_message>
```

Automatically generates messages for:
- 🔧 Oil change reminders
- ⚙️ Periodic service reminders
- 💰 Unpaid invoice reminders
- 📝 Custom messages

---

## 🗃 Database Schema

Key tables:
- `user` – System users with roles
- `customers` – Customer data
- `vehicles` – Vehicle registry (linked to customers)
- `products` – Sparepart inventory
- `services` – Service catalog
- `invoices` – Transaction records
- `invoice_items` – Line items per invoice
- `online_payments` – Payment links and what was paid with them
- `vehicle_estimations` – Issue/problem tracker
- `reminders` – Service reminder scheduler
- `stock_movements` – Inventory audit trail

---

## 📊 PDF & Excel Export

- **PDF**: Auto-generated invoice PDFs with customer info, items table, totals, and status
- **Excel**: Revenue and profit reports with date range selection (7/30/90 days)

---

## 🔧 Useful Commands

```bash
# Development
npm run dev               # Start dev server
npm run build             # Build for production

# Database
npm run db:push           # Create the tables or bring them up to date
npm run db:generate       # Generate migration files
npm run db:migrate        # Run migrations (Docker does this on every start)
npm run db:studio         # Open Drizzle Studio (DB browser)
npm run db:seed           # Seed demo data
npm run user:create       # Make an account for an admin or a cashier

# Docker
docker compose up -d      # Start all services
docker compose down       # Stop all services
docker compose logs -f    # View logs
docker compose run --rm tools npm run user:create # Make an account
```

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

MIT License – see [LICENSE](LICENSE) for details.

---

**Built with ❤️ for Indonesian workshop owners**
