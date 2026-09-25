import type { NextRequest } from "next/server"

import type { TransactionType } from "@/db/schema"
import { getCurrentUser } from "@/lib/auth/session"
import { parsePeriod } from "@/lib/period"
import { isUuid } from "@/server/ownership"
import { getTransactions } from "@/server/queries"
import { syncRecurring } from "@/server/recurring"

const TYPE_LABELS: Record<TransactionType, string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  transfer: "Transfer",
}

/**
 * Sel CSV: dikutip bila perlu, dan teks yang diawali = + - @ diberi tanda
 * kutip tunggal agar tidak dijalankan sebagai rumus oleh Excel/Sheets.
 */
function cell(value: string | number | null) {
  if (value === null) return ""
  if (typeof value === "number") return String(value)
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/**
 * Unduh transaksi sebagai CSV (pemisah titik koma agar langsung rapi di
 * Excel berbahasa Indonesia). `?semua=1` untuk semua periode; selain itu
 * memakai periode & filter yang sama dengan halaman /transaksi.
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return new Response("Unauthorized", { status: 401 })
  await syncRecurring(user.id)

  const sp = Object.fromEntries(request.nextUrl.searchParams)
  const all = sp.semua === "1"
  const period = all ? null : parsePeriod(sp)
  const type = (["income", "expense", "transfer"] as const).find((t) => t === sp.type)
  const search = sp.q?.trim().slice(0, 100)

  const rows = await getTransactions(user.id, {
    range: period ?? undefined,
    type,
    walletId: isUuid(sp.dompet) ? sp.dompet : undefined,
    categoryId: isUuid(sp.kategori) ? sp.kategori : undefined,
    search: search || undefined,
  })

  const header = ["Tanggal", "Jenis", "Kategori", "Dompet", "Dompet Tujuan", "Nominal", "Catatan"]
  const lines = [
    header.join(";"),
    ...rows
      .toReversed()
      .map((t) =>
        [
          t.date,
          TYPE_LABELS[t.type],
          t.categoryName,
          t.walletName,
          t.toWalletName,
          t.amount,
          t.note,
        ]
          .map(cell)
          .join(";")
      ),
  ]

  const filename = `dompetku-transaksi-${period ? period.key : "semua"}.csv`
  // BOM agar Excel membaca UTF-8 dengan benar.
  return new Response(`﻿${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  })
}
