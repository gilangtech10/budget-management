import type { DebtKind } from "@/db/schema"
import { daysUntil } from "@/lib/date"

export const DEBT_KINDS: { value: DebtKind; label: string; hint: string }[] = [
  { value: "payable", label: "Utang", hint: "Kamu meminjam uang dari orang lain." },
  { value: "receivable", label: "Piutang", hint: "Orang lain meminjam uang darimu." },
]

/** "Utang ke Budi" / "Piutang dari Andi". */
export function debtTitle(kind: DebtKind, person: string) {
  return kind === "payable" ? `Utang ke ${person}` : `Piutang dari ${person}`
}

/** Status jatuh tempo untuk ditampilkan; `overdue` untuk pewarnaan merah. */
export function dueStatus(dueDate: string | null, settled: boolean) {
  if (settled) return { label: "Lunas", overdue: false }
  if (!dueDate) return { label: "Tanpa jatuh tempo", overdue: false }
  const days = daysUntil(dueDate)
  if (days > 0) return { label: `Jatuh tempo ${days} hari lagi`, overdue: false }
  if (days === 0) return { label: "Jatuh tempo hari ini", overdue: true }
  return { label: `Lewat ${-days} hari`, overdue: true }
}
