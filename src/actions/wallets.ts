"use server"

import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { db } from "@/db"
import { categories, transactions, wallets } from "@/db/schema"
import {
  colorSchema,
  signedAmountSchema,
  validationError,
  type ActionState,
} from "@/lib/action-state"
import { requireUser } from "@/lib/auth/session"
import { todayISO } from "@/lib/date"
import { NO_LOGO, WALLET_LOGO_KEYS } from "@/lib/wallet-logos"
import { isUuid } from "@/server/ownership"
import { getWallet } from "@/server/queries"

const walletSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(40),
  type: z.enum(["cash", "bank", "ewallet", "other"]),
  // Saldo awal boleh 0 atau negatif (mis. kartu kredit).
  initialBalance: signedAmountSchema,
  color: colorSchema,
  // Kosong = otomatis dari nama (disimpan sebagai null).
  logo: z
    .string()
    .optional()
    .refine((v) => !v || v === NO_LOGO || WALLET_LOGO_KEYS.includes(v), "Logo tidak valid")
    .transform((v) => v || null),
})

export async function saveWallet(
  id: string | null,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  const parsed = walletSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)

  if (id) {
    if (!isUuid(id)) return { error: "Dompet tidak ditemukan" }
    await db
      .update(wallets)
      .set(parsed.data)
      .where(and(eq(wallets.id, id), eq(wallets.userId, user.id)))
  } else {
    await db.insert(wallets).values({ ...parsed.data, userId: user.id })
  }

  revalidatePath("/", "layout")
  return { ok: true, message: id ? "Dompet diperbarui" : "Dompet ditambahkan" }
}

export async function deleteWallet(id: string): Promise<ActionState> {
  const user = await requireUser()
  if (!isUuid(id)) return { error: "Dompet tidak ditemukan" }

  const count = await db.$count(wallets, eq(wallets.userId, user.id))
  if (count <= 1) {
    return { error: "Minimal harus ada satu dompet" }
  }

  await db
    .delete(wallets)
    .where(and(eq(wallets.id, id), eq(wallets.userId, user.id)))

  revalidatePath("/", "layout")
  return { ok: true, message: "Dompet dihapus" }
}

const ADJUSTMENT_CATEGORY = "Penyesuaian Saldo"

const adjustSchema = z.object({
  // Boleh negatif (mis. kartu kredit), seperti saldo awal.
  balance: signedAmountSchema,
})

/**
 * Samakan saldo dompet dengan saldo sebenarnya. Selisihnya dicatat sebagai
 * pemasukan/pengeluaran berkategori "Penyesuaian Saldo" (dibuat bila belum ada).
 */
export async function adjustWalletBalance(
  walletId: string,
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const user = await requireUser()
  if (!isUuid(walletId)) return { error: "Dompet tidak ditemukan" }
  const parsed = adjustSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return validationError(parsed.error)

  const wallet = await getWallet(user.id, walletId)
  if (!wallet) return { error: "Dompet tidak ditemukan" }

  const diff = parsed.data.balance - wallet.balance
  if (diff === 0) return { ok: true, message: "Saldo sudah sesuai" }
  const type = diff > 0 ? "income" : "expense"

  await db.transaction(async (tx) => {
    let category = await tx.query.categories.findFirst({
      where: and(
        eq(categories.userId, user.id),
        eq(categories.type, type),
        eq(categories.name, ADJUSTMENT_CATEGORY)
      ),
      columns: { id: true },
    })
    if (!category) {
      ;[category] = await tx
        .insert(categories)
        .values({
          userId: user.id,
          name: ADJUSTMENT_CATEGORY,
          type,
          icon: "wrench",
          color: "#64748b",
        })
        .returning({ id: categories.id })
    }

    await tx.insert(transactions).values({
      userId: user.id,
      type,
      amount: Math.abs(diff),
      categoryId: category.id,
      walletId,
      date: todayISO(),
      note: "Penyesuaian saldo",
    })
  })

  revalidatePath("/", "layout")
  return { ok: true, message: "Saldo disesuaikan" }
}
