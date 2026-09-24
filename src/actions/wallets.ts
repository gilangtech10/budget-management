"use server"

import { and, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { db } from "@/db"
import { wallets } from "@/db/schema"
import {
  colorSchema,
  validationError,
  type ActionState,
} from "@/lib/action-state"
import { requireUser } from "@/lib/auth/session"
import { NO_LOGO, WALLET_LOGO_KEYS } from "@/lib/wallet-logos"
import { isUuid } from "@/server/ownership"

const walletSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(40),
  type: z.enum(["cash", "bank", "ewallet", "other"]),
  // Saldo awal boleh 0 atau negatif (mis. kartu kredit).
  initialBalance: z
    .string()
    .optional()
    .transform((v) => {
      const raw = (v ?? "").trim()
      const n = Number(raw.replace(/[^\d]/g, "") || 0)
      return raw.startsWith("-") ? -n : n
    }),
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
