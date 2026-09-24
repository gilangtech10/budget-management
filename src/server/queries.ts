import "server-only"

import { and, asc, desc, eq, gte, lt, or, sql } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"

import { db } from "@/db"
import {
  budgets,
  categories,
  goalEntries,
  goals,
  transactions,
  wallets,
  type CategoryType,
  type TransactionType,
} from "@/db/schema"
import { monthRange } from "@/lib/date"
import { shiftPeriod, type Period } from "@/lib/period"

/** Rentang tanggal [start, end) dalam format YYYY-MM-DD. */
export type DateRange = { start: string; end: string }

const sumAsNumber = (expr: ReturnType<typeof sql>) =>
  sql<number>`coalesce(sum(${expr}), 0)`.mapWith(Number)

/* ------------------------------------------------------------------ */
/* Dompet                                                              */
/* ------------------------------------------------------------------ */

export async function getWallets(userId: string) {
  const delta = sql`case
    when ${transactions.type} = 'income' and ${transactions.walletId} = ${wallets.id} then ${transactions.amount}
    when ${transactions.type} in ('expense', 'transfer') and ${transactions.walletId} = ${wallets.id} then -${transactions.amount}
    when ${transactions.type} = 'transfer' and ${transactions.toWalletId} = ${wallets.id} then ${transactions.amount}
    else 0 end`

  const rows = await db
    .select({
      id: wallets.id,
      name: wallets.name,
      type: wallets.type,
      color: wallets.color,
      logo: wallets.logo,
      initialBalance: wallets.initialBalance,
      movement: sumAsNumber(delta),
    })
    .from(wallets)
    .leftJoin(
      transactions,
      or(
        eq(transactions.walletId, wallets.id),
        eq(transactions.toWalletId, wallets.id)
      )
    )
    .where(eq(wallets.userId, userId))
    .groupBy(wallets.id)
    .orderBy(asc(wallets.createdAt))

  return rows.map(({ movement, ...w }) => ({
    ...w,
    balance: w.initialBalance + movement,
  }))
}

export type WalletWithBalance = Awaited<ReturnType<typeof getWallets>>[number]

/* ------------------------------------------------------------------ */
/* Kategori                                                            */
/* ------------------------------------------------------------------ */

export async function getCategories(userId: string, type?: CategoryType) {
  return db
    .select()
    .from(categories)
    .where(
      and(
        eq(categories.userId, userId),
        type ? eq(categories.type, type) : undefined
      )
    )
    .orderBy(asc(categories.createdAt))
}

/* ------------------------------------------------------------------ */
/* Transaksi                                                           */
/* ------------------------------------------------------------------ */

const toWallets = alias(wallets, "to_wallets")

function transactionSelect() {
  return db
    .select({
      id: transactions.id,
      type: transactions.type,
      amount: transactions.amount,
      date: transactions.date,
      note: transactions.note,
      categoryId: transactions.categoryId,
      walletId: transactions.walletId,
      toWalletId: transactions.toWalletId,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      walletName: wallets.name,
      toWalletName: toWallets.name,
    })
    .from(transactions)
    .innerJoin(wallets, eq(wallets.id, transactions.walletId))
    .leftJoin(toWallets, eq(toWallets.id, transactions.toWalletId))
    .leftJoin(categories, eq(categories.id, transactions.categoryId))
}

export type TransactionRow = Awaited<
  ReturnType<ReturnType<typeof transactionSelect>["execute"]>
>[number]

export async function getTransactions(
  userId: string,
  opts: { range?: DateRange; type?: TransactionType; limit?: number } = {}
) {
  const range = opts.range ?? null
  const query = transactionSelect()
    .where(
      and(
        eq(transactions.userId, userId),
        range ? gte(transactions.date, range.start) : undefined,
        range ? lt(transactions.date, range.end) : undefined,
        opts.type ? eq(transactions.type, opts.type) : undefined
      )
    )
    .orderBy(desc(transactions.date), desc(transactions.createdAt))

  return opts.limit ? query.limit(opts.limit) : query
}

export async function getTransaction(userId: string, id: string) {
  const [row] = await transactionSelect()
    .where(and(eq(transactions.userId, userId), eq(transactions.id, id)))
    .limit(1)
  return row ?? null
}

/* ------------------------------------------------------------------ */
/* Ringkasan & statistik                                               */
/* ------------------------------------------------------------------ */

export function getMonthSummary(userId: string, month: string) {
  return getSummary(userId, monthRange(month))
}

export async function getSummary(userId: string, { start, end }: DateRange) {
  const [row] = await db
    .select({
      income: sumAsNumber(
        sql`case when ${transactions.type} = 'income' then ${transactions.amount} else 0 end`
      ),
      expense: sumAsNumber(
        sql`case when ${transactions.type} = 'expense' then ${transactions.amount} else 0 end`
      ),
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        gte(transactions.date, start),
        lt(transactions.date, end)
      )
    )
  return { income: row.income, expense: row.expense }
}

export async function getCategoryBreakdown(
  userId: string,
  { start, end }: DateRange,
  type: CategoryType
) {
  const rows = await db
    .select({
      categoryId: transactions.categoryId,
      name: categories.name,
      icon: categories.icon,
      color: categories.color,
      total: sumAsNumber(sql`${transactions.amount}`),
      count: sql<number>`count(*)`.mapWith(Number),
    })
    .from(transactions)
    .leftJoin(categories, eq(categories.id, transactions.categoryId))
    .where(
      and(
        eq(transactions.userId, userId),
        eq(transactions.type, type),
        gte(transactions.date, start),
        lt(transactions.date, end)
      )
    )
    .groupBy(
      transactions.categoryId,
      categories.name,
      categories.icon,
      categories.color
    )
    .orderBy(desc(sql`sum(${transactions.amount})`))

  return rows.map((r) => ({
    ...r,
    name: r.name ?? "Tanpa kategori",
    icon: r.icon ?? "ellipsis",
    color: r.color ?? "#94a3b8",
  }))
}

/** Pemasukan vs pengeluaran untuk `count` periode terakhir s.d. `period`. */
export async function getTrend(userId: string, period: Period, count = 6) {
  const first = shiftPeriod(period, -(count - 1))
  // Minggu di Postgres dimulai hari Senin, sama dengan `weekStart`.
  const keyExpr =
    period.kind === "week"
      ? sql<string>`to_char(date_trunc('week', ${transactions.date}), 'YYYY-MM-DD')`
      : sql<string>`to_char(${transactions.date}, 'YYYY-MM')`

  const rows = await db
    .select({
      key: keyExpr,
      income: sumAsNumber(
        sql`case when ${transactions.type} = 'income' then ${transactions.amount} else 0 end`
      ),
      expense: sumAsNumber(
        sql`case when ${transactions.type} = 'expense' then ${transactions.amount} else 0 end`
      ),
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        gte(transactions.date, first.start),
        lt(transactions.date, period.end)
      )
    )
    .groupBy(keyExpr)

  const byKey = new Map(rows.map((r) => [r.key, r]))
  return Array.from({ length: count }, (_, i) => {
    const p = shiftPeriod(first, i)
    const r = byKey.get(p.key)
    return { period: p, income: r?.income ?? 0, expense: r?.expense ?? 0 }
  })
}

/* ------------------------------------------------------------------ */
/* Anggaran                                                            */
/* ------------------------------------------------------------------ */

export async function getBudgets(userId: string, month: string) {
  const { start, end } = monthRange(month)
  const spent = db
    .select({
      categoryId: transactions.categoryId,
      total: sql<number>`sum(${transactions.amount})`.as("total"),
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        eq(transactions.type, "expense"),
        gte(transactions.date, start),
        lt(transactions.date, end)
      )
    )
    .groupBy(transactions.categoryId)
    .as("spent")

  const rows = await db
    .select({
      id: budgets.id,
      amount: budgets.amount,
      categoryId: categories.id,
      name: categories.name,
      icon: categories.icon,
      color: categories.color,
      spent: sql<number>`coalesce(${spent.total}, 0)`.mapWith(Number),
    })
    .from(budgets)
    .innerJoin(categories, eq(categories.id, budgets.categoryId))
    .leftJoin(spent, eq(spent.categoryId, budgets.categoryId))
    .where(eq(budgets.userId, userId))
    .orderBy(asc(budgets.createdAt))

  return rows
}

export type BudgetRow = Awaited<ReturnType<typeof getBudgets>>[number]

/* ------------------------------------------------------------------ */
/* Target tabungan                                                     */
/* ------------------------------------------------------------------ */

const savedExpr = sumAsNumber(sql`${goalEntries.amount}`)

export async function getGoals(userId: string) {
  return db
    .select({
      id: goals.id,
      name: goals.name,
      targetAmount: goals.targetAmount,
      deadline: goals.deadline,
      icon: goals.icon,
      color: goals.color,
      saved: savedExpr,
    })
    .from(goals)
    .leftJoin(goalEntries, eq(goalEntries.goalId, goals.id))
    .where(eq(goals.userId, userId))
    .groupBy(goals.id)
    .orderBy(asc(goals.createdAt))
}

export type GoalRow = Awaited<ReturnType<typeof getGoals>>[number]

export async function getGoal(userId: string, id: string) {
  const [goal] = await db
    .select({
      id: goals.id,
      name: goals.name,
      targetAmount: goals.targetAmount,
      deadline: goals.deadline,
      icon: goals.icon,
      color: goals.color,
      saved: savedExpr,
    })
    .from(goals)
    .leftJoin(goalEntries, eq(goalEntries.goalId, goals.id))
    .where(and(eq(goals.userId, userId), eq(goals.id, id)))
    .groupBy(goals.id)

  if (!goal) return null

  const entries = await db
    .select()
    .from(goalEntries)
    .where(eq(goalEntries.goalId, id))
    .orderBy(desc(goalEntries.date), desc(goalEntries.createdAt))

  return { ...goal, entries }
}
