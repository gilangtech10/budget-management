"use server"

import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { db } from "@/db"
import { transactions } from "@/db/schema"
import {
  amountSchema,
  isoDateSchema,
  optionalText,
  validationError,
  type ActionState,
} from "@/lib/action-state"
import { requireUser } from "@/lib/auth/session"
import { isUuid, ownsCategory, ownsWallets } from "@/server/ownership"

const transactionSchema = z
  .object({
    type: z.enum(["income", "expense", "transfer"]),
    amount: amountSchema,
    walletId: z.uuid("Pilih dompet"),
    toWalletId: z.string().optional(),
    categoryId: z.string().optional(),
    date: isoDateSchema,
    note: optionalText(200),
  })
  .superRefine((data, ctx) => {
    if (data.type === "transfer") {
      if (!isUuid(data.toWalletId)) {
        ctx.addIssue({
          code: "custom",
          path: ["toWalletId"],
          message: "Pilih dompet tujuan",
        })
      } else if (data.toWalletId === data.walletId) {
        ctx.addIssue({
          code: "custom",
          path: ["toWalletId"],
          message: "Dompet tujuan harus berbeda",
        })
      }
    } else if (!isUuid(data.categoryId)) {
      ctx.addIssue({
        code: "custom",
        path: ["categoryId"],
        message: "Pilih kategori",
      })
    }
  })

async function parseTransaction(userId: string, formData: FormData) {
  const parsed = transactionSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: validationError(parsed.error) }

  const d = parsed.data
  const isTransfer = d.type === "transfer"
  const walletIds = isTransfer ? [d.walletId, d.toWalletId!] : [d.walletId]

  if (!(await ownsWallets(userId, walletIds))) {
    return { error: { error: "Dompet tidak ditemukan" } }
  }
  if (
    d.type !== "transfer" &&
    !(await ownsCategory(userId, d.categoryId!, d.type))
  ) {
    return { error: { error: "Kategori tidak ditemukan" } }
  }

  return {
    values: {
      type: d.type,
      amount: d.amount,
      walletId: d.walletId,
      toWalletId: isTransfer ? d.toWalletId! : null,
      categoryId: isTransfer ? null : d.categoryId!,
      date: d.date,
      note: d.note,
    },
  }
}

export async function createTransaction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const result = await parseTransaction(user.id, formData)
  if (result.error) return result.error

  await db.insert(transactions).values({ ...result.values, userId: user.id })

  revalidatePath("/", "layout")
  redirect(`/transaksi?m=${result.values.date.slice(0, 7)}`)
}

export async function updateTransaction(
  id: string,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  if (!isUuid(id)) return { error: "Transaksi tidak ditemukan" }

  const result = await parseTransaction(user.id, formData)
  if (result.error) return result.error

  const updated = await db
    .update(transactions)
    .set(result.values)
    .where(and(eq(transactions.id, id), eq(transactions.userId, user.id)))
    .returning({ id: transactions.id })
  if (!updated.length) return { error: "Transaksi tidak ditemukan" }

  revalidatePath("/", "layout")
  redirect(`/transaksi?m=${result.values.date.slice(0, 7)}`)
}

export async function deleteTransaction(id: string): Promise<ActionState> {
  const user = await requireUser()
  if (!isUuid(id)) return { error: "Transaksi tidak ditemukan" }

  await db
    .delete(transactions)
    .where(and(eq(transactions.id, id), eq(transactions.userId, user.id)))

  revalidatePath("/", "layout")
  redirect("/transaksi")
}
