import Link from "next/link"
import { cn } from "@/lib/utils"

import { Money } from "@/components/app/money"

export type TrendPoint = {
  key: string
  label: string
  income: number
  expense: number
  href: string
}

/**
 * Grafik batang tren pemasukan vs pengeluaran, dibuat dengan HTML/CSS biasa
 * (tanpa library grafik). Periode aktif disorot; ketuk batang untuk pindah periode.
 */
export function TrendBars({
  data,
  activeKey,
}: {
  data: TrendPoint[]
  activeKey: string
}) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]))
  const active = data.find((d) => d.key === activeKey)
  const height = (v: number) => (v > 0 ? `max(${(v / max) * 100}%, 0.25rem)` : "0.25rem")

  return (
    <div className="rounded-3xl bg-card p-4">
      {/* Nilai periode yang dipilih, sekaligus legenda. */}
      <div className="grid grid-cols-2 gap-3">
        <Legend label="Pemasukan" value={active?.income ?? 0} dot="bg-foreground" />
        <Legend label="Pengeluaran" value={active?.expense ?? 0} dot="bg-muted-foreground/60" />
      </div>

      <div className="mt-5 flex h-36 items-stretch justify-between gap-1">
        {data.map((d) => {
          const isActive = d.key === activeKey
          return (
            <Link
              key={d.key}
              href={d.href}
              replace
              scroll={false}
              aria-current={isActive ? "true" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center gap-2 rounded-xl pt-1 transition-opacity",
                !isActive && "opacity-40 active:opacity-70"
              )}
            >
              <span className="sr-only">
                {d.label}: pemasukan {d.income}, pengeluaran {d.expense}
              </span>
              <div aria-hidden className="flex w-full flex-1 items-end justify-center gap-1">
                <span
                  className={cn("w-2.5 rounded-full", d.income ? "bg-foreground" : "bg-fill")}
                  style={{ height: height(d.income) }}
                />
                <span
                  className={cn(
                    "w-2.5 rounded-full",
                    d.expense ? "bg-muted-foreground/60" : "bg-fill"
                  )}
                  style={{ height: height(d.expense) }}
                />
              </div>
              <span
                aria-hidden
                className={cn(
                  "text-caption-2 whitespace-nowrap",
                  isActive ? "font-semibold text-foreground" : "text-muted-foreground"
                )}
              >
                {d.label}
              </span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

function Legend({ label, value, dot }: { label: string; value: number; dot: string }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-footnote text-muted-foreground">
        <span aria-hidden className={cn("size-2 rounded-full", dot)} />
        {label}
      </p>
      <Money value={value} className="mt-0.5 truncate text-body font-semibold" />
    </div>
  )
}
