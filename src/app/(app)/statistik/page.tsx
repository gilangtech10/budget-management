import type { Metadata } from "next"

import { CashCard, CashHeadline } from "@/components/app/cash-card"
import { TrendBars } from "@/components/app/trend-bars"
import { List, ListItem } from "@/components/app/list"
import { Money } from "@/components/app/money"
import { PeriodSwitcher } from "@/components/app/period-switcher"
import { Section } from "@/components/app/section"
import { SegmentedControl } from "@/components/app/segmented-control"
import { Progress } from "@/components/ui/progress"
import type { CategoryType } from "@/db/schema"
import { requireUser } from "@/lib/auth/session"
import {
  formatPeriodShort,
  parsePeriod,
  periodParams,
  type Period,
} from "@/lib/period"
import { getCategoryBreakdown, getTrend } from "@/server/queries"

export const metadata: Metadata = { title: "Statistik" }

export default async function StatisticsPage({
  searchParams,
}: PageProps<"/statistik">) {
  const user = await requireUser()
  const sp = await searchParams
  const period = parsePeriod(sp)
  const type: CategoryType = sp.type === "income" ? "income" : "expense"

  const [breakdown, trend] = await Promise.all([
    getCategoryBreakdown(user.id, period, type),
    getTrend(user.id, period, 6),
  ])
  const total = breakdown.reduce((acc, c) => acc + c.total, 0)

  const buildHref = (p: Period, t: CategoryType) => {
    const search = new URLSearchParams()
    for (const [k, v] of Object.entries(periodParams(p))) if (v) search.set(k, v)
    if (t === "income") search.set("type", "income")
    const qs = search.toString()
    return qs ? `/statistik?${qs}` : "/statistik"
  }
  const typeHref = (t: CategoryType) => buildHref(period, t)

  return (
    <>
      {/* Tanpa judul besar: tab bar sudah menandai halaman ini. */}
      <h1 className="sr-only">Statistik</h1>
      <main className="pt-safe flex flex-col gap-6 px-4 pb-24">
        <SegmentedControl
          className="mt-3"
          label="Jenis"
          items={[
            { value: "expense", label: "Pengeluaran", href: typeHref("expense") },
            { value: "income", label: "Pemasukan", href: typeHref("income") },
          ]}
          value={type}
        />

        <CashCard className="pt-3">
          <PeriodSwitcher
            period={period}
            basePath="/statistik"
            params={{ type: type === "income" ? "income" : undefined }}
          />
          <div className="mt-3 border-t-[0.5px] border-white/15 pt-3">
            {breakdown.length ? (
              <>
                <CashHeadline
                  label={type === "expense" ? "Total pengeluaran" : "Total pemasukan"}
                  value={total}
                  caption={`${breakdown.length} kategori`}
                />
                {/* Porsi tiap kategori dalam satu bar ringkas (pengganti diagram donat). */}
                <div aria-hidden className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full">
                  {breakdown.map((c) => (
                    <span
                      key={c.categoryId ?? "none"}
                      className="min-w-1.5 rounded-full"
                      style={{ flexGrow: c.total, backgroundColor: c.color }}
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="py-2">
                <p className="text-body font-semibold">Belum ada data</p>
                <p className="mt-0.5 text-footnote text-white/60">
                  Belum ada {type === "expense" ? "pengeluaran" : "pemasukan"} pada periode ini.
                </p>
              </div>
            )}
          </div>
        </CashCard>

        {breakdown.length > 0 && (
          <Section title="Per kategori">
            <List>
              {breakdown.map((c) => {
                const pct = total ? (c.total / total) * 100 : 0
                return (
                  <ListItem key={c.categoryId ?? "none"}>
                    <div className="w-full py-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="flex min-w-0 items-center gap-2 text-body">
                          <span
                            aria-hidden
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          <span className="truncate">{c.name}</span>
                        </p>
                        <Money value={c.total} className="shrink-0 text-body font-semibold" />
                      </div>
                      <Progress
                        value={pct}
                        className="my-2 h-1.5 *:data-[slot=progress-indicator]:rounded-full *:data-[slot=progress-indicator]:bg-(--bar)"
                        style={{ "--bar": c.color } as React.CSSProperties}
                      />
                      <p className="text-footnote text-muted-foreground">
                        {pct.toFixed(1).replace(".", ",")}% · {c.count} transaksi
                      </p>
                    </div>
                  </ListItem>
                )
              })}
            </List>
          </Section>
        )}

        <Section title={`Tren 6 ${period.kind === "week" ? "minggu" : "bulan"}`}>
          <TrendBars
            activeKey={period.key}
            data={trend.map((t) => ({
              key: t.period.key,
              label: formatPeriodShort(t.period),
              income: t.income,
              expense: t.expense,
              href: buildHref(t.period, type),
            }))}
          />
        </Section>
      </main>
    </>
  )
}
