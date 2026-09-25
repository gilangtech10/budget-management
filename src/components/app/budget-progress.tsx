import { cn } from "@/lib/utils"

import { Money } from "@/components/app/money"
import { Progress } from "@/components/ui/progress"
import { formatRupiah } from "@/lib/format"
import type { BudgetRow } from "@/server/queries"

export function budgetStatus(spent: number, amount: number) {
  const pct = amount > 0 ? (spent / amount) * 100 : 0
  if (pct >= 100) return { pct, color: "var(--ios-red)", tone: "over" as const }
  // Monokrom (tema Apple Cash); merah hanya saat anggaran terlampaui.
  if (pct >= 80) return { pct, color: "var(--foreground)", tone: "warn" as const }
  return { pct, color: "var(--foreground)", tone: "ok" as const }
}

export function BudgetProgress({ budget }: { budget: BudgetRow }) {
  const { pct, color, tone } = budgetStatus(budget.spent, budget.amount)
  const remaining = budget.amount - budget.spent

  return (
    <div className="w-full py-1">
      <div className="flex items-baseline justify-between gap-2">
        <p className="truncate text-body">{budget.name}</p>
        <p
          className={cn(
            "flex shrink-0 items-baseline gap-1 text-footnote",
            tone === "over" ? "text-destructive" : "text-muted-foreground"
          )}
        >
          {remaining >= 0 ? "Sisa" : "Lebih"}
          <Money
            value={Math.abs(remaining)}
            className={cn(
              "text-subhead font-semibold",
              tone !== "over" && "text-foreground"
            )}
          />
        </p>
      </div>
      <Progress
        value={Math.min(pct, 100)}
        className="my-2 h-1.5 *:data-[slot=progress-indicator]:rounded-full *:data-[slot=progress-indicator]:bg-(--bar)"
        style={{ "--bar": color } as React.CSSProperties}
      />
      <div className="flex justify-between gap-2 text-footnote text-muted-foreground tabular-nums">
        <span>
          {formatRupiah(budget.spent)} dari {formatRupiah(budget.amount)}
        </span>
        <span>{Math.round(pct)}%</span>
      </div>
      {(budget.carry > 0 || budget.isMonthOnly) && (
        <p className="mt-0.5 text-caption-1 text-muted-foreground tabular-nums">
          {[
            budget.carry > 0 && `Termasuk sisa bulan lalu ${formatRupiah(budget.carry)}`,
            budget.isMonthOnly && "Khusus bulan ini",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </div>
  )
}
