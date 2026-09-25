import { relations } from "drizzle-orm"
import {
  bigint,
  boolean,
  date,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core"

// Nominal disimpan sebagai bilangan bulat Rupiah (tanpa sen).
const money = (name: string) => bigint(name, { mode: "number" })

export const walletTypeEnum = pgEnum("wallet_type", [
  "cash",
  "bank",
  "ewallet",
  "other",
])
export const categoryTypeEnum = pgEnum("category_type", ["income", "expense"])
export const transactionTypeEnum = pgEnum("transaction_type", [
  "income",
  "expense",
  "transfer",
])
export const recurringFrequencyEnum = pgEnum("recurring_frequency", [
  "weekly",
  "monthly",
  "yearly",
])
export const debtKindEnum = pgEnum("debt_kind", ["payable", "receivable"])

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  /** Huruf kecil, dipakai untuk login. */
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const sessions = pgTable(
  "sessions",
  {
    // SHA-256 dari token di cookie, sehingga token asli tidak pernah tersimpan di DB.
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)]
)

export const wallets = pgTable(
  "wallets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: walletTypeEnum("type").notNull().default("cash"),
    initialBalance: money("initial_balance").notNull().default(0),
    color: text("color").notNull().default("#6366f1"),
    /** Kunci logo bank/e-wallet, "none" = tanpa logo, null = otomatis dari nama. */
    logo: text("logo"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("wallets_user_idx").on(t.userId)]
)

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: categoryTypeEnum("type").notNull(),
    icon: text("icon").notNull().default("ellipsis"),
    color: text("color").notNull().default("#64748b"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("categories_user_idx").on(t.userId, t.type)]
)

// Aturan transaksi berulang. Transaksi dibuat otomatis setiap kali
// `nextDate` sudah terlewati (lihat src/server/recurring.ts).
export const recurringTransactions = pgTable(
  "recurring_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: transactionTypeEnum("type").notNull(),
    amount: money("amount").notNull(),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "cascade",
    }),
    walletId: uuid("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "cascade" }),
    toWalletId: uuid("to_wallet_id").references(() => wallets.id, {
      onDelete: "cascade",
    }),
    note: text("note"),
    frequency: recurringFrequencyEnum("frequency").notNull(),
    // Tanggal pertama; hari-nya dipakai sebagai patokan untuk bulanan/tahunan.
    startDate: date("start_date", { mode: "string" }).notNull(),
    nextDate: date("next_date", { mode: "string" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("recurring_user_next_idx").on(t.userId, t.nextDate)]
)

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: transactionTypeEnum("type").notNull(),
    amount: money("amount").notNull(),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    walletId: uuid("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "cascade" }),
    // Hanya terisi untuk transaksi bertipe transfer.
    toWalletId: uuid("to_wallet_id").references(() => wallets.id, {
      onDelete: "cascade",
    }),
    date: date("date", { mode: "string" }).notNull(),
    note: text("note"),
    recurringId: uuid("recurring_id").references(
      () => recurringTransactions.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("transactions_user_date_idx").on(t.userId, t.date),
    index("transactions_wallet_idx").on(t.walletId),
    index("transactions_to_wallet_idx").on(t.toWalletId),
    index("transactions_category_idx").on(t.categoryId),
  ]
)

/**
 * Anggaran pengeluaran bulanan.
 * - `categoryId` null = anggaran total (semua pengeluaran).
 * - `month` null = berlaku setiap bulan; "YYYY-MM" = khusus bulan itu saja
 *   dan menggantikan anggaran setiap bulan untuk kategori yang sama.
 * - `rollover`: sisa anggaran bulan sebelumnya ditambahkan ke bulan ini.
 */
export const budgets = pgTable(
  "budgets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "cascade",
    }),
    month: text("month"),
    amount: money("amount").notNull(),
    rollover: boolean("rollover").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("budgets_user_category_month_uq")
      .on(t.userId, t.categoryId, t.month)
      .nullsNotDistinct(),
  ]
)

export const goals = pgTable(
  "goals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    targetAmount: money("target_amount").notNull(),
    deadline: date("deadline", { mode: "string" }),
    icon: text("icon").notNull().default("target"),
    color: text("color").notNull().default("#6366f1"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("goals_user_idx").on(t.userId)]
)

// Setoran (positif) atau penarikan (negatif) dana untuk target tabungan.
export const goalEntries = pgTable(
  "goal_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    goalId: uuid("goal_id")
      .notNull()
      .references(() => goals.id, { onDelete: "cascade" }),
    amount: money("amount").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("goal_entries_goal_idx").on(t.goalId)]
)

/**
 * Utang & piutang, tercatat terpisah dari dompet (seperti target tabungan).
 * - `payable`: saya berutang ke `person`.
 * - `receivable`: `person` berutang ke saya.
 */
export const debts = pgTable(
  "debts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: debtKindEnum("kind").notNull(),
    person: text("person").notNull(),
    amount: money("amount").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    dueDate: date("due_date", { mode: "string" }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("debts_user_idx").on(t.userId)]
)

// Pembayaran (cicilan) sebuah utang/piutang; sisa = amount − total pembayaran.
export const debtPayments = pgTable(
  "debt_payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    debtId: uuid("debt_id")
      .notNull()
      .references(() => debts.id, { onDelete: "cascade" }),
    amount: money("amount").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("debt_payments_debt_idx").on(t.debtId)]
)

export const transactionsRelations = relations(transactions, ({ one }) => ({
  category: one(categories, {
    fields: [transactions.categoryId],
    references: [categories.id],
  }),
  wallet: one(wallets, {
    fields: [transactions.walletId],
    references: [wallets.id],
    relationName: "wallet",
  }),
  toWallet: one(wallets, {
    fields: [transactions.toWalletId],
    references: [wallets.id],
    relationName: "toWallet",
  }),
}))

export type WalletType = (typeof walletTypeEnum.enumValues)[number]
export type CategoryType = (typeof categoryTypeEnum.enumValues)[number]
export type TransactionType = (typeof transactionTypeEnum.enumValues)[number]
export type RecurringFrequency =
  (typeof recurringFrequencyEnum.enumValues)[number]
export type DebtKind = (typeof debtKindEnum.enumValues)[number]
export type Wallet = typeof wallets.$inferSelect
export type Category = typeof categories.$inferSelect
export type Transaction = typeof transactions.$inferSelect
export type Goal = typeof goals.$inferSelect
