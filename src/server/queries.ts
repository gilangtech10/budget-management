import "server-only"

import { and, asc, desc, eq, gte, ilike, lt, or, sql } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"

import { db } from "@/db"
import {
  budgets,
  categories,
  debtPayments,
  debts,
  goalEntries,
  goals,
  recurringTransactions,
  transactions,
  wallets,
  type CategoryType,
  type TransactionType,
} from "@/db/schema"
import { monthRange, shiftMonth, toISODate } from "@/lib/date"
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

export async function getWallet(userId: string, id: string) {
  const all = await getWallets(userId)
  return all.find((w) => w.id === id) ?? null
}

/** Uang masuk & keluar sebuah dompet dalam rentang, termasuk transfer. */
export async function getWalletFlow(
  userId: string,
  walletId: string,
  { start, end }: DateRange
) {
  const [row] = await db
    .select({
      inflow: sumAsNumber(
        sql`case
          when ${transactions.type} = 'income' and ${transactions.walletId} = ${walletId} then ${transactions.amount}
          when ${transactions.type} = 'transfer' and ${transactions.toWalletId} = ${walletId} then ${transactions.amount}
          else 0 end`
      ),
      outflow: sumAsNumber(
        sql`case
          when ${transactions.type} in ('expense', 'transfer') and ${transactions.walletId} = ${walletId} then ${transactions.amount}
          else 0 end`
      ),
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        or(
          eq(transactions.walletId, walletId),
          eq(transactions.toWalletId, walletId)
        ),
        gte(transactions.date, start),
        lt(transactions.date, end)
      )
    )
  return { inflow: row.inflow, outflow: row.outflow }
}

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
      recurringId: transactions.recurringId,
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

/** Filter daftar transaksi; semua opsional. */
export type TransactionFilter = {
  range?: DateRange
  type?: TransactionType
  /** Dompet asal maupun tujuan (transfer). */
  walletId?: string
  categoryId?: string
  /** Dicari di catatan dan nama kategori. */
  search?: string
}

/** Kondisi WHERE untuk TransactionFilter. Query harus join ke `categories`. */
function transactionConditions(userId: string, f: TransactionFilter) {
  const pattern = f.search ? `%${f.search.replace(/[\\%_]/g, "\\$&")}%` : null
  return and(
    eq(transactions.userId, userId),
    f.range ? gte(transactions.date, f.range.start) : undefined,
    f.range ? lt(transactions.date, f.range.end) : undefined,
    f.type ? eq(transactions.type, f.type) : undefined,
    f.walletId
      ? or(
          eq(transactions.walletId, f.walletId),
          eq(transactions.toWalletId, f.walletId)
        )
      : undefined,
    f.categoryId ? eq(transactions.categoryId, f.categoryId) : undefined,
    pattern
      ? or(ilike(transactions.note, pattern), ilike(categories.name, pattern))
      : undefined
  )
}

export async function getTransactions(
  userId: string,
  opts: TransactionFilter & { limit?: number } = {}
) {
  const query = transactionSelect()
    .where(transactionConditions(userId, opts))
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

export async function getSummary(
  userId: string,
  range: DateRange,
  filter: Omit<TransactionFilter, "range"> = {}
) {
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
    .leftJoin(categories, eq(categories.id, transactions.categoryId))
    .where(transactionConditions(userId, { ...filter, range }))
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

// Batas mundur perhitungan sisa anggaran yang dibawa (rollover).
const ROLLOVER_LOOKBACK_MONTHS = 12
const TOTAL_KEY = "total"

/**
 * Anggaran yang berlaku di `month`: anggaran khusus bulan itu bila ada,
 * selain itu anggaran setiap bulan. Bila `rollover` aktif, sisa bulan
 * sebelumnya (hanya yang positif) ditambahkan secara kumulatif.
 */
export async function getBudgets(userId: string, month: string) {
  const firstMonth = shiftMonth(month, -ROLLOVER_LOOKBACK_MONTHS)
  const monthExpr = sql<string>`to_char(${transactions.date}, 'YYYY-MM')`

  const [rows, spentRows] = await Promise.all([
    db
      .select({
        id: budgets.id,
        categoryId: budgets.categoryId,
        month: budgets.month,
        amount: budgets.amount,
        rollover: budgets.rollover,
        createdAt: budgets.createdAt,
        name: categories.name,
        icon: categories.icon,
        color: categories.color,
      })
      .from(budgets)
      .leftJoin(categories, eq(categories.id, budgets.categoryId))
      .where(eq(budgets.userId, userId))
      .orderBy(asc(budgets.createdAt)),
    db
      .select({
        categoryId: transactions.categoryId,
        month: monthExpr,
        total: sumAsNumber(sql`${transactions.amount}`),
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          eq(transactions.type, "expense"),
          gte(transactions.date, `${firstMonth}-01`),
          lt(transactions.date, monthRange(month).end)
        )
      )
      .groupBy(transactions.categoryId, monthExpr),
  ])

  // Terpakai per "kategori|bulan", plus "total|bulan" untuk anggaran total.
  const spent = new Map<string, number>()
  const addSpent = (key: string, value: number) =>
    spent.set(key, (spent.get(key) ?? 0) + value)
  for (const r of spentRows) {
    addSpent(`${r.categoryId ?? "none"}|${r.month}`, r.total)
    addSpent(`${TOTAL_KEY}|${r.month}`, r.total)
  }

  // Kelompokkan per kategori (atau total), urut sesuai pertama dibuat.
  const groups = new Map<string, typeof rows>()
  for (const r of rows) {
    const key = r.categoryId ?? TOTAL_KEY
    groups.set(key, [...(groups.get(key) ?? []), r])
  }

  const result = []
  for (const [key, group] of groups) {
    const everyMonth = group.find((r) => r.month === null)
    const effective = (m: string) =>
      group.find((r) => r.month === m) ?? everyMonth ?? null

    const current = effective(month)
    if (!current) continue

    // Sisa dihitung sejak anggaran kategori ini pertama kali ada.
    const since = group
      .map((r) => r.month ?? toISODate(r.createdAt).slice(0, 7))
      .reduce((a, b) => (a < b ? a : b))
    let carry = 0
    for (
      let m = since > firstMonth ? since : firstMonth;
      m < month;
      m = shiftMonth(m, 1)
    ) {
      const row = effective(m)
      if (!row) {
        carry = 0
        continue
      }
      const available = row.amount + (row.rollover ? carry : 0)
      carry = Math.max(0, available - (spent.get(`${key}|${m}`) ?? 0))
    }
    if (!current.rollover) carry = 0

    result.push({
      /** Baris yang berlaku bulan ini (khusus bulan ini atau setiap bulan). */
      id: current.id,
      categoryId: current.categoryId,
      name: current.name ?? "Semua pengeluaran",
      icon: current.icon ?? "coins",
      color: current.color ?? "#1c1c1e",
      /** Batas yang ditetapkan, sebelum ditambah sisa bulan lalu. */
      baseAmount: current.amount,
      carry,
      /** Total tersedia bulan ini = baseAmount + carry. */
      amount: current.amount + carry,
      rollover: current.rollover,
      /** Berlaku khusus bulan ini saja. */
      isMonthOnly: current.month !== null,
      /** Ada anggaran setiap bulan di balik anggaran khusus bulan ini. */
      hasEveryMonth: Boolean(everyMonth),
      spent: spent.get(`${key}|${month}`) ?? 0,
    })
  }

  return {
    total: result.find((b) => b.categoryId === null) ?? null,
    categories: result.filter((b) => b.categoryId !== null),
  }
}

export type BudgetRow = Awaited<
  ReturnType<typeof getBudgets>
>["categories"][number]

/* ------------------------------------------------------------------ */
/* Transaksi berulang                                                  */
/* ------------------------------------------------------------------ */

export async function getRecurring(userId: string) {
  return db
    .select({
      id: recurringTransactions.id,
      type: recurringTransactions.type,
      amount: recurringTransactions.amount,
      note: recurringTransactions.note,
      frequency: recurringTransactions.frequency,
      startDate: recurringTransactions.startDate,
      nextDate: recurringTransactions.nextDate,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      walletName: wallets.name,
      toWalletName: toWallets.name,
    })
    .from(recurringTransactions)
    .innerJoin(wallets, eq(wallets.id, recurringTransactions.walletId))
    .leftJoin(toWallets, eq(toWallets.id, recurringTransactions.toWalletId))
    .leftJoin(categories, eq(categories.id, recurringTransactions.categoryId))
    .where(eq(recurringTransactions.userId, userId))
    .orderBy(asc(recurringTransactions.nextDate))
}

export type RecurringRow = Awaited<ReturnType<typeof getRecurring>>[number]

/* ------------------------------------------------------------------ */
/* Utang & piutang                                                     */
/* ------------------------------------------------------------------ */

const paidExpr = sumAsNumber(sql`${debtPayments.amount}`)

function debtSelect() {
  return db
    .select({
      id: debts.id,
      kind: debts.kind,
      person: debts.person,
      amount: debts.amount,
      date: debts.date,
      dueDate: debts.dueDate,
      note: debts.note,
      paid: paidExpr,
    })
    .from(debts)
    .leftJoin(debtPayments, eq(debtPayments.debtId, debts.id))
    .groupBy(debts.id)
}

const withRemaining = <T extends { amount: number; paid: number }>(d: T) => ({
  ...d,
  remaining: Math.max(d.amount - d.paid, 0),
  settled: d.paid >= d.amount,
})

/** Semua utang & piutang; yang belum lunas dengan jatuh tempo terdekat di atas. */
export async function getDebts(userId: string) {
  const rows = await debtSelect()
    .where(eq(debts.userId, userId))
    .orderBy(sql`${debts.dueDate} asc nulls last`, desc(debts.date))
  return rows.map(withRemaining)
}

export type DebtRow = Awaited<ReturnType<typeof getDebts>>[number]

export async function getDebt(userId: string, id: string) {
  const [row] = await debtSelect().where(
    and(eq(debts.userId, userId), eq(debts.id, id))
  )
  if (!row) return null

  const payments = await db
    .select()
    .from(debtPayments)
    .where(eq(debtPayments.debtId, id))
    .orderBy(desc(debtPayments.date), desc(debtPayments.createdAt))

  return { ...withRemaining(row), payments }
}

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
