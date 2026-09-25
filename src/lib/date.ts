export const APP_TIME_ZONE = "Asia/Jakarta"

/** Tanggal (zona WIB) dari sebuah waktu, format YYYY-MM-DD. */
export function toISODate(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE }).format(date)
}

/** Tanggal hari ini (zona WIB) dalam format YYYY-MM-DD. */
export function todayISO() {
  return toISODate(new Date())
}

/** Bulan berjalan dalam format YYYY-MM. */
export function currentMonth() {
  return todayISO().slice(0, 7)
}

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/

/** Validasi parameter ?m=YYYY-MM, kembali ke bulan berjalan bila tidak valid. */
export function parseMonth(value: string | string[] | undefined) {
  return typeof value === "string" && MONTH_RE.test(value)
    ? value
    : currentMonth()
}

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`
}

/** Rentang [awal, akhir) sebuah bulan sebagai tanggal YYYY-MM-DD. */
export function monthRange(month: string) {
  return { start: `${month}-01`, end: `${shiftMonth(month, 1)}-01` }
}

function toUTCDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d ?? 1))
}

/** "September 2026" */
export function formatMonth(month: string) {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(toUTCDate(month))
}

/** "Rabu, 23 Sep 2026" */
export function formatDateLong(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(toUTCDate(iso))
}

/** "23 Sep 2026" */
export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(toUTCDate(iso))
}

/** "Hari ini", "Kemarin", atau tanggal lengkap. */
export function formatDayLabel(iso: string) {
  const today = todayISO()
  if (iso === today) return "Hari ini"
  const yesterday = new Date(toUTCDate(today).getTime() - 86_400_000)
    .toISOString()
    .slice(0, 10)
  if (iso === yesterday) return "Kemarin"
  return formatDateLong(iso)
}

/** Selisih hari dari hari ini ke tanggal target (negatif bila sudah lewat). */
export function daysUntil(iso: string) {
  return Math.round(
    (toUTCDate(iso).getTime() - toUTCDate(todayISO()).getTime()) / 86_400_000
  )
}

export function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: APP_TIME_ZONE,
    }).format(new Date())
  )
  if (hour < 11) return "Selamat pagi"
  if (hour < 15) return "Selamat siang"
  if (hour < 18) return "Selamat sore"
  return "Selamat malam"
}
