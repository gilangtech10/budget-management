import { z } from "zod"

export type ActionState = {
  ok?: boolean
  message?: string
  error?: string
  fieldErrors?: Record<string, string[] | undefined>
}

export const initialActionState: ActionState = {}

export function validationError(error: z.ZodError): ActionState {
  return {
    error: "Periksa kembali isian Anda.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<
      string,
      string[] | undefined
    >,
  }
}

/** Nominal Rupiah dari input berformat "1.500.000". */
export const amountSchema = z
  .string()
  .transform((v) => Number(v.replace(/\D/g, "") || 0))
  .pipe(
    z
      .number()
      .int()
      .positive("Nominal harus lebih dari 0")
      .max(1_000_000_000_000_000, "Nominal terlalu besar")
  )

/** Nominal yang boleh 0 atau negatif ("-1.500.000"), mis. saldo dompet. */
export const signedAmountSchema = z
  .string()
  .optional()
  .transform((v) => {
    const raw = (v ?? "").trim()
    const n = Number(raw.replace(/[^\d]/g, "") || 0)
    return raw.startsWith("-") ? -n : n
  })
  .pipe(z.number().int().max(1_000_000_000_000_000, "Nominal terlalu besar"))

/** Username untuk login: huruf kecil, angka, titik, garis bawah. */
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username minimal 3 karakter")
  .max(30, "Username maksimal 30 karakter")
  .regex(/^[a-z0-9_.]+$/, "Hanya huruf, angka, titik (.), dan garis bawah (_)")

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter`)
    .optional()
    .transform((v) => v || null)

export const isoDateSchema = z.iso.date("Tanggal tidak valid")

export const colorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Warna tidak valid")
