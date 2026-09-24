import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

import {
  currentPeriod,
  formatPeriod,
  periodParams,
  shiftPeriod,
  switchPeriodKind,
  type Period,
  type PeriodKind,
} from "@/lib/period"

const arrowClass =
  "flex size-9 items-center justify-center rounded-full text-white/80 transition-colors active:bg-white/15"

const KINDS: { kind: PeriodKind; label: string }[] = [
  { kind: "week", label: "Minggu" },
  { kind: "month", label: "Bulan" },
]

/**
 * Navigasi periode (mingguan/bulanan) berbasis query string, untuk baris atas
 * kartu grafit. Tanpa JavaScript di klien.
 */
export function PeriodSwitcher({
  period,
  basePath,
  params = {},
  allowWeek = true,
}: {
  period: Period
  basePath: string
  /** Parameter lain yang dipertahankan, mis. filter jenis. */
  params?: Record<string, string | undefined>
  /** false: hanya bulanan (mis. anggaran), pilihan Minggu/Bulan disembunyikan. */
  allowWeek?: boolean
}) {
  const href = (p: Period) => {
    const search = new URLSearchParams()
    for (const [k, v] of Object.entries({ ...params, ...periodParams(p) })) {
      if (v) search.set(k, v)
    }
    const qs = search.toString()
    return qs ? `${basePath}?${qs}` : basePath
  }
  const isCurrent = period.key === currentPeriod(period.kind).key

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        {allowWeek && (
          <div className="mb-2 flex w-fit rounded-full bg-white/12 p-0.5">
            {KINDS.map(({ kind, label }) => (
              <Link
                key={kind}
                href={href(switchPeriodKind(period, kind))}
                replace
                scroll={false}
                aria-current={period.kind === kind ? "true" : undefined}
                className={cn(
                  "rounded-full px-3 py-1 text-caption-1 font-semibold transition-colors",
                  period.kind === kind ? "bg-white text-black" : "text-white/70"
                )}
              >
                {label}
              </Link>
            ))}
          </div>
        )}
        <p className="truncate text-subhead font-semibold">
          {formatPeriod(period)}
          {isCurrent && (
            <span className="font-normal text-white/60">
              {period.kind === "week" ? " · Minggu ini" : " · Bulan ini"}
            </span>
          )}
        </p>
      </div>
      <div className="-mr-2 flex shrink-0 items-center self-end">
        <Link
          href={href(shiftPeriod(period, -1))}
          aria-label={period.kind === "week" ? "Minggu sebelumnya" : "Bulan sebelumnya"}
          scroll={false}
          className={arrowClass}
        >
          <ChevronLeft className="size-5" strokeWidth={2.5} />
        </Link>
        <Link
          href={href(shiftPeriod(period, 1))}
          aria-label={period.kind === "week" ? "Minggu berikutnya" : "Bulan berikutnya"}
          scroll={false}
          className={arrowClass}
        >
          <ChevronRight className="size-5" strokeWidth={2.5} />
        </Link>
      </div>
    </div>
  )
}
