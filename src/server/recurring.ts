import "server-only"

import { and, eq, lte } from "drizzle-orm"
import { cache } from "react"

import { db } from "@/db"
import { recurringTransactions, transactions } from "@/db/schema"
import { todayISO } from "@/lib/date"
import { nextOccurrence } from "@/lib/recurrence"

// Batas pengejaran per aturan, mis. bila aplikasi lama tidak dibuka.
const MAX_CATCH_UP = 400

/**
 * Buat transaksi dari aturan berulang yang jatuh tempo (s.d. hari ini).
 * Dipanggil sekali per request lewat `requireUser`, sebelum data dibaca.
 */
export const syncRecurring = cache(async (userId: string) => {
  const today = todayISO()
  const due = and(
    eq(recurringTransactions.userId, userId),
    lte(recurringTransactions.nextDate, today)
  )

  // Cek ringan tanpa lock; hampir selalu kosong.
  const [any] = await db
    .select({ id: recurringTransactions.id })
    .from(recurringTransactions)
    .where(due)
    .limit(1)
  if (!any) return

  await db.transaction(async (tx) => {
    // FOR UPDATE: request paralel menunggu, lalu melihat nextDate yang sudah
    // maju sehingga tidak membuat transaksi ganda.
    const rules = await tx
      .select()
      .from(recurringTransactions)
      .where(due)
      .for("update")

    for (const rule of rules) {
      const anchorDay = Number(rule.startDate.slice(8, 10))
      const rows: (typeof transactions.$inferInsert)[] = []
      let next = rule.nextDate
      while (next <= today && rows.length < MAX_CATCH_UP) {
        rows.push({
          userId,
          type: rule.type,
          amount: rule.amount,
          categoryId: rule.categoryId,
          walletId: rule.walletId,
          toWalletId: rule.toWalletId,
          date: next,
          note: rule.note,
          recurringId: rule.id,
        })
        next = nextOccurrence(next, rule.frequency, anchorDay)
      }
      // Lewati sisa kejadian lama bila melebihi batas.
      while (next <= today) next = nextOccurrence(next, rule.frequency, anchorDay)

      if (rows.length) await tx.insert(transactions).values(rows)
      await tx
        .update(recurringTransactions)
        .set({ nextDate: next })
        .where(eq(recurringTransactions.id, rule.id))
    }
  })
})
