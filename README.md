# 🔧 Spart – Workshop Management System

A production-ready, modern SaaS workshop management system built with Next.js 15, TypeScript, MySQL, and Drizzle ORM.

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
| 🔔 **Reminders** | Service reminders, WhatsApp wa.me integration |
| 📊 **Reports** | Revenue/profit charts, Excel export |
| 🌙 **Dark Mode** | Full dark/light mode toggle |
| 📱 **Mobile** | Fully responsive, mobile-first design |

---

## 🛠 Tech Stack

- **Framework**: Next.js 15 (App Router)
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

- Node.js 20+
- MySQL 8.0+
- npm or pnpm

### 1. Clone & Install

```bash
git clone https://github.com/your-repo/bengkelpro.git
cd bengkelpro
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
DATABASE_HOST=localhost
DATABASE_PORT=3306
DATABASE_USER=root
DATABASE_PASSWORD=your_mysql_password
DATABASE_NAME=bengkel_db

BETTER_AUTH_SECRET=your-own-secret
BETTER_AUTH_URL=http://localhost:3000

NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=BengkelPro
```

Make your own `BETTER_AUTH_SECRET` with this command. Whoever knows it can log in as an admin, so in production every page shows an error until it has a value of your own:

```bash
node -p "crypto.randomBytes(32).toString('hex')"
```

### 3. Create Database

```sql
CREATE DATABASE bengkel_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. Run Migrations

```bash
npm run db:push
```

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

## 🐳 Docker Deployment

### Development with Docker Compose

```bash
# Copy and configure environment
cp .env.example .env.local

# Required: Set these in .env.local
BETTER_AUTH_SECRET=your-own-secret
DATABASE_PASSWORD=strong_password
MYSQL_ROOT_PASSWORD=strong_root_password

# Start all services
docker compose up -d

# Run migrations
docker compose exec app npm run db:push

# Seed data
docker compose exec app npm run db:seed
```

### Production Build

```bash
# Build production image
docker build -t bengkelpro:latest .

# Run with compose
docker compose -f docker-compose.yml up -d
```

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
sudo git clone https://github.com/your-repo/bengkelpro.git
cd bengkelpro
sudo chown -R $USER:$USER .
```

### 3. Configure Environment

```bash
cp .env.example .env.local
nano .env.local
```

Set production values:
```env
DATABASE_HOST=mysql
DATABASE_PORT=3306
DATABASE_USER=bengkel_user
DATABASE_PASSWORD=STRONG_PASSWORD_HERE
DATABASE_NAME=bengkel_db
MYSQL_ROOT_PASSWORD=STRONG_ROOT_PASSWORD
BETTER_AUTH_SECRET=your-own-secret
BETTER_AUTH_URL=https://your-domain.com
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

### 4. Enable HTTPS with Let's Encrypt (Optional)

```bash
# Install Certbot
sudo apt install certbot -y

# Get certificate
sudo certbot certonly --standalone -d your-domain.com

# Copy certs
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem docker/nginx/certs/
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem docker/nginx/certs/

# Update nginx/conf.d/default.conf to enable HTTPS block
```

### 5. Deploy

```bash
# Start services
docker compose up -d --build

# Run migrations
docker compose exec app npm run db:push

# Seed initial data
docker compose exec app npm run db:seed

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

---

## 📁 Folder Structure

```
bengkelpro/
├── app/                        # Next.js App Router
│   ├── (auth)/
│   │   └── login/              # Login page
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
│       └── auth/               # Better Auth handler
│
├── actions/                    # Server Actions
│   ├── customers.ts
│   ├── vehicles.ts
│   ├── invoices.ts
│   ├── products.ts
│   └── reminders.ts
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
│   └── utils.ts                # Utilities, formatters, WA generator
│
├── schemas/
│   └── index.ts                # Zod validation schemas
│
├── types/
│   └── index.ts                # TypeScript type definitions
│
├── middleware.ts               # Auth route protection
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
| Dashboard | ✅ | ✅ |
| Customer CRUD | ✅ | ✅ |
| Vehicle CRUD | ✅ | ✅ |
| Invoice Create | ✅ | ✅ |
| Invoice Delete | ✅ | ❌ |
| Products CRUD | ✅ | ✅ |
| Reports | ✅ | ❌ |
| User Management | ✅ | ❌ |

---

## 📱 WhatsApp Integration

BengkelPro uses `wa.me` links (no API required):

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
- `users` – System users with roles
- `customers` – Customer data
- `vehicles` – Vehicle registry (linked to customers)
- `products` – Sparepart inventory
- `services` – Service catalog
- `invoices` – Transaction records
- `invoice_items` – Line items per invoice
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
npm run lint              # Lint check

# Database
npm run db:push           # Push schema to database
npm run db:generate       # Generate migration files
npm run db:migrate        # Run migrations
npm run db:studio         # Open Drizzle Studio (DB browser)
npm run db:seed           # Seed demo data
npm run user:create       # Make an account for an admin or a cashier

# Docker
docker compose up -d      # Start all services
docker compose down       # Stop all services
docker compose logs -f    # View logs
docker compose exec app sh # Shell into app container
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
