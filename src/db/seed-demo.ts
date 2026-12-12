import bcrypt from "bcryptjs"
import { eq } from "drizzle-orm"
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core"

import { currentMonth, shiftMonth, todayISO } from "@/lib/date"
import { addDays } from "@/lib/period"
import { nextOccurrence } from "@/lib/recurrence"

import { DEFAULT_CATEGORIES } from "./defaults"
import * as s from "./schema"

export const DEMO_USERNAME = "demo"
export const DEMO_PASSWORD = "demo1234"
const MONTHS = 6

// Acak tetapi tetap (seed sama = data sama), supaya hasil demo konsisten.
const SEED = 20260912
let state = SEED
function random() {
  state = (state + 0x6d2b79f5) | 0
  let t = Math.imul(state ^ (state >>> 15), 1 | state)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)]
/** Nominal acak, dibulatkan ke kelipatan 1.000. */
const between = (min: number, max: number) =>
  Math.round((min + random() * (max - min)) / 1000) * 1000

/**
 * ID tetap per jenis data. Di Vercel tiap instance punya database demo sendiri;
 * ID yang sama membuat tautan & form tetap cocok di instance mana pun.
 */
const ID_KINDS = [
  "category", "wallet", "recurring", "transaction", "budget",
  "goal", "goalEntry", "debt", "debtPayment",
] as const
function demoId(kind: (typeof ID_KINDS)[number], n: number) {
  const group = String(ID_KINDS.indexOf(kind) + 1).padStart(4, "0")
  return `00000000-${group}-4000-8000-${String(n + 1).padStart(12, "0")}`
}

type WalletKey = "cash" | "bca" | "gopay" | "savings"
const WALLETS: Record<WalletKey, Omit<typeof s.wallets.$inferInsert, "userId">> = {
  bca: { name: "BCA", type: "bank", initialBalance: 6_500_000, color: "#3b82f6" },
  gopay: { name: "GoPay", type: "ewallet", initialBalance: 350_000, color: "#06b6d4" },
  cash: { name: "Tunai", type: "cash", initialBalance: 400_000, color: "#10b981" },
  savings: { name: "Bank Jago", type: "bank", initialBalance: 5_000_000, color: "#f97316" },
}

type Tx = {
  type: s.TransactionType
  amount: number
  wallet: WalletKey
  toWallet?: WalletKey
  category?: string
  note: string
}

const RECURRING: (Tx & { day: number })[] = [
  { day: 1, type: "income", amount: 8_500_000, wallet: "bca", category: "Gaji", note: "Gaji bulanan" },
  { day: 2, type: "expense", amount: 1_500_000, wallet: "bca", category: "Rumah", note: "Sewa kos" },
  { day: 2, type: "transfer", amount: 1_500_000, wallet: "bca", toWallet: "savings", note: "Nabung rutin" },
  { day: 5, type: "expense", amount: 350_000, wallet: "bca", category: "Tagihan", note: "Internet rumah" },
  { day: 10, type: "expense", amount: 65_000, wallet: "gopay", category: "Hiburan", note: "Langganan streaming" },
]

/** Transaksi bulanan yang nominalnya berubah-ubah, per tanggal. */
function monthlyExtras(day: number, monthIndex: number): Tx[] {
  switch (day) {
    case 3:
      return [
        { type: "transfer", amount: 1_200_000, wallet: "bca", toWallet: "gopay", note: "Top up GoPay" },
        { type: "transfer", amount: 800_000, wallet: "bca", toWallet: "cash", note: "Tarik tunai" },
      ]
    case 6:
      return [{ type: "expense", amount: between(220_000, 340_000), wallet: "bca", category: "Tagihan", note: "Token listrik" }]
    case 8:
      return [{ type: "expense", amount: between(250_000, 400_000), wallet: "bca", category: "Belanja", note: "Belanja bulanan" }]
    case 11:
      return [{ type: "expense", amount: between(50_000, 160_000), wallet: "bca", category: "Kesehatan", note: "Vitamin & obat" }]
    case 15:
      return monthIndex % 2 === 0
        ? [{ type: "income", amount: between(600_000, 1_500_000), wallet: "bca", category: "Bonus", note: "Proyek sampingan" }]
        : [{ type: "expense", amount: between(150_000, 300_000), wallet: "bca", category: "Pendidikan", note: "Kelas online" }]
    case 18:
      return [{ type: "expense", amount: between(150_000, 380_000), wallet: "bca", category: "Belanja", note: pick(["Baju kerja", "Sepatu", "Perlengkapan kamar"]) }]
    case 20:
      return [{ type: "income", amount: between(60_000, 140_000), wallet: "savings", category: "Investasi", note: "Bagi hasil reksa dana" }]
    default:
      return []
  }
}

function dailyExpenses(isWeekend: boolean): Tx[] {
  const list: Tx[] = [
    {
      type: "expense",
      amount: between(18_000, 35_000),
      wallet: random() < 0.6 ? "cash" : "gopay",
      category: "Makanan & Minuman",
      note: pick(["Nasi padang", "Ayam geprek", "Warteg", "Soto ayam", "Bakso", "Gado-gado"]),
    },
  ]
  if (random() < 0.35)
    list.push({ type: "expense", amount: between(15_000, 32_000), wallet: "gopay", category: "Makanan & Minuman", note: pick(["Kopi susu", "Es teh & roti", "Jus buah"]) })
  if (!isWeekend && random() < 0.6)
    list.push({ type: "expense", amount: between(10_000, 24_000), wallet: "gopay", category: "Transportasi", note: pick(["Ojek online", "KRL", "TransJakarta"]) })
  if (isWeekend && random() < 0.4)
    list.push({ type: "expense", amount: between(45_000, 110_000), wallet: "bca", category: "Hiburan", note: pick(["Nonton bioskop", "Main futsal", "Karaoke"]) })
  if (isWeekend && random() < 0.4)
    list.push({ type: "expense", amount: between(60_000, 130_000), wallet: "bca", category: "Makanan & Minuman", note: "Makan bareng teman" })
  return list
}

/**
 * Hapus lalu buat ulang akun "demo" berisi data dummy 6 bulan terakhir.
 * Akun lain tidak disentuh. Mengembalikan jumlah transaksi yang dibuat.
 */
export async function seedDemo(
  db: PgDatabase<PgQueryResultHKT, typeof s>
): Promise<number> {
  state = SEED
  const today = todayISO()
  const firstMonth = shiftMonth(currentMonth(), -(MONTHS - 1))
  const firstDay = `${firstMonth}-01`
  // Waktu pembuatan berurutan, karena daftar di aplikasi diurutkan dari createdAt.
  const base = Date.now() - 60 * 60 * 1000
  const createdAt = (i: number) => new Date(base + i * 1000)

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)

  return db.transaction(async (tx) => {
    await tx.delete(s.users).where(eq(s.users.username, DEMO_USERNAME))
    const [{ id: userId }] = await tx
      .insert(s.users)
      .values({ name: "Akun Demo", username: DEMO_USERNAME, passwordHash })
      .returning({ id: s.users.id })

    const categoryRows = await tx
      .insert(s.categories)
      .values(DEFAULT_CATEGORIES.map((c, i) => ({ ...c, id: demoId("category", i), userId, createdAt: createdAt(i) })))
      .returning()
    const categoryId = (name: string, type: s.CategoryType) => {
      const row = categoryRows.find((c) => c.name === name && c.type === type)
      if (!row) throw new Error(`Kategori "${name}" tidak ditemukan`)
      return row.id
    }

    const walletId = {} as Record<WalletKey, string>
    for (const [i, key] of (Object.keys(WALLETS) as WalletKey[]).entries()) {
      const [row] = await tx
        .insert(s.wallets)
        .values({ ...WALLETS[key], id: demoId("wallet", i), userId, createdAt: createdAt(i) })
        .returning({ id: s.wallets.id })
      walletId[key] = row.id
    }

    const toRow = (t: Tx) => ({
      userId,
      type: t.type,
      amount: t.amount,
      walletId: walletId[t.wallet],
      toWalletId: t.toWallet ? walletId[t.toWallet] : null,
      categoryId:
        t.category && t.type !== "transfer" ? categoryId(t.category, t.type) : null,
      note: t.note,
    })

    const rows: (typeof s.transactions.$inferInsert)[] = []

    for (const [i, rule] of RECURRING.entries()) {
      const startDate = `${firstMonth}-${String(rule.day).padStart(2, "0")}`
      const dates: string[] = []
      let next = startDate
      while (next <= today) {
        dates.push(next)
        next = nextOccurrence(next, "monthly", rule.day)
      }
      const [{ id: recurringId }] = await tx
        .insert(s.recurringTransactions)
        .values({ ...toRow(rule), id: demoId("recurring", i), frequency: "monthly", startDate, nextDate: next })
        .returning({ id: s.recurringTransactions.id })
      rows.push(...dates.map((date) => ({ ...toRow(rule), date, recurringId })))
    }

    for (let date = firstDay; date <= today; date = addDays(date, 1)) {
      const [y, m, d] = date.split("-").map(Number)
      const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
      const entries = [
        ...monthlyExtras(d, m),
        ...dailyExpenses(weekday === 0 || weekday === 6),
      ]
      rows.push(...entries.map((t) => ({ ...toRow(t), date })))
    }

    rows.sort((a, b) => a.date.localeCompare(b.date))
    await tx
      .insert(s.transactions)
      .values(rows.map((r, i) => ({ ...r, id: demoId("transaction", i), createdAt: createdAt(i) })))

    await tx.insert(s.budgets).values([
      { id: demoId("budget", 0), userId, categoryId: null, amount: 5_500_000 },
      { id: demoId("budget", 1), userId, categoryId: categoryId("Makanan & Minuman", "expense"), amount: 1_500_000 },
      { id: demoId("budget", 2), userId, categoryId: categoryId("Transportasi", "expense"), amount: 400_000 },
      { id: demoId("budget", 3), userId, categoryId: categoryId("Belanja", "expense"), amount: 700_000 },
      { id: demoId("budget", 4), userId, categoryId: categoryId("Hiburan", "expense"), amount: 400_000, rollover: true },
    ])

    const goals = [
      { name: "Dana darurat", targetAmount: 15_000_000, icon: "umbrella", color: "#10b981", deadline: null, monthly: 1_000_000 },
      { name: "Liburan ke Bali", targetAmount: 5_000_000, icon: "palmtree", color: "#06b6d4", deadline: addDays(today, 150), monthly: 500_000 },
    ]
    for (const [i, { monthly, ...goal }] of goals.entries()) {
      const [{ id: goalId }] = await tx
        .insert(s.goals)
        .values({ ...goal, id: demoId("goal", i), userId, createdAt: createdAt(i) })
        .returning({ id: s.goals.id })
      const entries = Array.from({ length: MONTHS }, (_, n) => `${shiftMonth(firstMonth, n)}-02`)
        .filter((date) => date <= today)
        .map((date, n) => ({ id: demoId("goalEntry", i * MONTHS + n), goalId, amount: monthly, date, note: "Setoran bulanan" }))
      await tx.insert(s.goalEntries).values(entries)
    }

    const debts = [
      { kind: "payable" as const, person: "Budi", amount: 1_500_000, note: "Servis laptop", date: addDays(today, -45), dueDate: addDays(today, 20), paid: 500_000 },
      { kind: "receivable" as const, person: "Sari", amount: 750_000, note: "Tiket konser", date: addDays(today, -20), dueDate: addDays(today, 10), paid: 250_000 },
    ]
    for (const [i, { paid, ...debt }] of debts.entries()) {
      const [{ id: debtId }] = await tx
        .insert(s.debts)
        .values({ ...debt, id: demoId("debt", i), userId, createdAt: createdAt(i) })
        .returning({ id: s.debts.id })
      await tx
        .insert(s.debtPayments)
        .values({ id: demoId("debtPayment", i), debtId, amount: paid, date: addDays(today, -7), note: "Cicilan pertama" })
    }

    return rows.length
  })
}
