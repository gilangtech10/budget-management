import type { RecurringFrequency } from "@/db/schema"
import { addDays } from "@/lib/period"

export const FREQUENCIES: { value: RecurringFrequency; label: string }[] = [
  { value: "weekly", label: "Mingguan" },
  { value: "monthly", label: "Bulanan" },
  { value: "yearly", label: "Tahunan" },
]

export function frequencyLabel(frequency: RecurringFrequency) {
  return FREQUENCIES.find((f) => f.value === frequency)?.label ?? frequency
}

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function ymd(year: number, month: number, day: number) {
  const d = Math.min(day, daysInMonth(year, month))
  return `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`
}

/**
 * Tanggal kejadian berikutnya setelah `iso`. Untuk bulanan/tahunan, `anchorDay`
 * (hari dari tanggal mulai) dipertahankan: mulai tgl 31 → 30 Apr → 31 Mei.
 */
export function nextOccurrence(
  iso: string,
  frequency: RecurringFrequency,
  anchorDay: number
) {
  if (frequency === "weekly") return addDays(iso, 7)
  const [y, m] = iso.split("-").map(Number)
  if (frequency === "yearly") return ymd(y + 1, m, anchorDay)
  return m === 12 ? ymd(y + 1, 1, anchorDay) : ymd(y, m + 1, anchorDay)
}
