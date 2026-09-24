import { currentMonth, parseMonth, shiftMonth, todayISO } from "@/lib/date"

/**
 * Periode laporan: mingguan (Senin–Minggu) atau bulanan.
 * Di URL: bulan → `?m=YYYY-MM`, minggu → `?p=minggu&w=YYYY-MM-DD` (hari Senin).
 * Nilai periode berjalan tidak ditulis ke URL.
 */
export type PeriodKind = "week" | "month"

export type Period = {
  kind: PeriodKind
  /** "YYYY-MM" untuk bulan, tanggal Senin "YYYY-MM-DD" untuk minggu. */
  key: string
  /** Rentang [start, end) sebagai tanggal YYYY-MM-DD. */
  start: string
  end: string
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function toUTC(iso: string) {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

function toISO(date: Date) {
  return date.toISOString().slice(0, 10)
}

export function addDays(iso: string, days: number) {
  const d = toUTC(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return toISO(d)
}

/** Tanggal Senin dari minggu yang memuat `iso`. */
export function weekStart(iso: string) {
  const day = toUTC(iso).getUTCDay() // 0 = Minggu
  return addDays(iso, -((day + 6) % 7))
}

function monthPeriod(month: string): Period {
  return {
    kind: "month",
    key: month,
    start: `${month}-01`,
    end: `${shiftMonth(month, 1)}-01`,
  }
}

function weekPeriod(monday: string): Period {
  return { kind: "week", key: monday, start: monday, end: addDays(monday, 7) }
}

export function currentPeriod(kind: PeriodKind): Period {
  return kind === "week"
    ? weekPeriod(weekStart(todayISO()))
    : monthPeriod(currentMonth())
}

type SearchParams = Record<string, string | string[] | undefined>

/** Baca periode dari query string, jatuh ke periode berjalan bila tidak valid. */
export function parsePeriod(sp: SearchParams): Period {
  if (sp.p === "minggu") {
    const w = sp.w
    return typeof w === "string" && DATE_RE.test(w) && !Number.isNaN(toUTC(w).getTime())
      ? weekPeriod(weekStart(w))
      : currentPeriod("week")
  }
  return monthPeriod(parseMonth(sp.m))
}

export function shiftPeriod(period: Period, delta: number): Period {
  return period.kind === "week"
    ? weekPeriod(addDays(period.key, delta * 7))
    : monthPeriod(shiftMonth(period.key, delta))
}

/**
 * Ganti jenis periode dengan tetap berada di sekitar tanggal yang sama:
 * minggu → bulan dari minggu itu; bulan → minggu ini (bila bulan berjalan)
 * atau minggu pertama bulan tersebut.
 */
export function switchPeriodKind(period: Period, kind: PeriodKind): Period {
  if (period.kind === kind) return period
  if (kind === "month") return monthPeriod(period.key.slice(0, 7))
  return period.key === currentMonth()
    ? currentPeriod("week")
    : weekPeriod(weekStart(period.start))
}

/** Parameter URL untuk sebuah periode (kosong bila periode berjalan). */
export function periodParams(period: Period): Record<string, string | undefined> {
  const isCurrent = period.key === currentPeriod(period.kind).key
  return period.kind === "week"
    ? { p: "minggu", w: isCurrent ? undefined : period.key }
    : { m: isCurrent ? undefined : period.key }
}

const dayMonth = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
})
const monthYear = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})

/** "September 2026" atau "21–27 Sep 2026" / "29 Sep – 5 Okt 2026". */
export function formatPeriod(period: Period) {
  if (period.kind === "month") return monthYear.format(toUTC(period.start))
  const first = toUTC(period.start)
  const last = toUTC(addDays(period.end, -1))
  const year = last.getUTCFullYear()
  if (first.getUTCMonth() === last.getUTCMonth()) {
    return `${first.getUTCDate()}–${dayMonth.format(last)} ${year}`
  }
  const sameYear = first.getUTCFullYear() === year
  return `${dayMonth.format(first)}${sameYear ? "" : ` ${first.getUTCFullYear()}`} – ${dayMonth.format(last)} ${year}`
}

/** Label pendek untuk sumbu grafik: "Sep" atau "21 Sep". */
export function formatPeriodShort(period: Period) {
  return period.kind === "month"
    ? new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" }).format(
        toUTC(period.start)
      )
    : dayMonth.format(toUTC(period.start))
}
