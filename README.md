# Dompetku: personal finance app

**English** · [Bahasa Indonesia](README.id.md)

![Dompetku](.github/assets/banner.webp)

<p>
  <a href="https://budget-management-swart.vercel.app"><img src="https://img.shields.io/badge/Live_demo-Open-30D158?style=flat-square&logo=vercel&logoColor=white" alt="Live demo"></a>
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs" alt="Next.js 16">
  <img src="https://img.shields.io/badge/Drizzle_ORM-PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="Drizzle ORM + PostgreSQL">
  <img src="https://img.shields.io/badge/PWA-installable-5A0FC8?style=flat-square&logo=pwa&logoColor=white" alt="PWA">
</p>

A mobile-first personal finance app that feels like a native phone app: wallets, transactions, budgets, savings goals and debts, all in Indonesian rupiah. Built with **Next.js 16**, **shadcn/ui**, **Tailwind CSS v4**, **Drizzle ORM** and **PostgreSQL**.

The [live demo](https://budget-management-swart.vercel.app) signs you in to a demo account filled with six months of dummy data. No sign-up needed. The interface is in Indonesian.

<p align="center">
  <img src=".github/assets/home.webp" width="24%" alt="Home: total balance, wallets and budgets">
  <img src=".github/assets/transactions.webp" width="24%" alt="Transactions with search and filters">
  <img src=".github/assets/statistics.webp" width="24%" alt="Spending by category">
  <img src=".github/assets/budgets.webp" width="24%" alt="Monthly budgets">
</p>

## Features

- **Accounts and sign-in.** Username and password (bcrypt), sessions stored in the database behind an httpOnly cookie. Change name, username or password (other devices are signed out), or delete the account.
- **Home.** Total balance (can be hidden), this month's cash flow, quick actions, wallets, budgets and recent transactions.
- **Transactions.** Income, expenses and transfers between wallets, filtered by period, type, wallet and category, with search over notes and categories.
- **Recurring transactions.** Salary, bills and subscriptions repeat weekly, monthly or yearly; the next one is created automatically when it is due.
- **Wallets.** Cash, bank, e-wallet and more, with Indonesian bank and e-wallet logos. Balances are computed from the opening balance plus transactions, and a balance adjustment keeps them in line with the real account.
- **Statistics.** Spending by category and a six-month income versus expense trend.
- **Budgets.** Monthly limits per category and/or in total, for every month or a single month, with optional rollover of what is left.
- **Savings goals.** Target, deadline, deposits and withdrawals, plus a suggested monthly amount.
- **Debts and receivables.** Loans to and from other people, due dates and partial payments until settled, kept apart from wallet balances.
- **Categories** with custom icons and colours, **CSV export**, light/dark/system theme, and installable as a **PWA**.

## Run it locally

```bash
npm install
cp .env.example .env        # then set the PostgreSQL password in DATABASE_URL
npm run db:setup            # creates the database and runs the migrations
npm run dev                 # http://localhost:3000
```

To try it on a phone, run `npm run dev -- -H 0.0.0.0` and open `http://<laptop-ip>:3000` from a phone on the same Wi-Fi.

## Demo mode (no database)

Set one environment variable on Vercel: `DEMO_MODE=true`.

In demo mode the app runs on an in-memory PostgreSQL ([PGlite](https://pglite.dev)) seeded with dummy data, and visitors are signed in to the demo account automatically. Changes are temporary: they disappear when the server restarts and can differ between instances. For real use, remove `DEMO_MODE` and point `DATABASE_URL` at a hosted PostgreSQL.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` / `npm run lint` | Type check and lint |
| `npm run db:create` | Creates the database from `DATABASE_URL` if it does not exist |
| `npm run db:generate` | Generates a migration after changing `src/db/schema.ts` |
| `npm run db:migrate` | Runs migrations |
| `npm run db:seed` | Creates or resets the demo account (`demo` / `demo1234`) with six months of dummy data |
| `npm run db:studio` | Opens Drizzle Studio |

## Project structure

```
src/
  actions/      Server actions (auth, transactions, wallets, categories, budgets, savings)
  app/
    (auth)/     Sign-in and sign-up pages
    (app)/      Signed-in pages (home, transactions, statistics, plans, ...)
  components/
    app/        App components (bottom nav, forms, charts, drawers, ...)
    ui/         shadcn/ui components
  db/           Drizzle schema, connection, default data
  lib/          Utilities (rupiah formatting, dates, icons, session)
  server/       Data queries and ownership checks
  proxy.ts      Redirects to /login when there is no session cookie
drizzle/        SQL migrations
```

Amounts are stored as whole rupiah (`bigint`); transaction dates use Western Indonesia Time (WIB).
