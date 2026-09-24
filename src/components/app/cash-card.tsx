import { cn } from "@/lib/utils"

import { Money } from "@/components/app/money"
import { Progress } from "@/components/ui/progress"

/** Permukaan grafit bergaya Apple Cash, dipakai semua kartu ringkasan. */
export const CASH_SURFACE =
  "bg-[linear-gradient(160deg,#2c2c2e_0%,#111112_45%,#000_100%)] text-white shadow-[0_10px_28px_-10px_rgb(0_0_0/0.45)] dark:shadow-none dark:ring-[0.5px] dark:ring-white/15 dark:ring-inset"

/** Kartu ringkasan grafit, senada dengan kartu saldo di Beranda. */
export function CashCard({
  className,
  ...props
}: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("relative overflow-hidden rounded-3xl p-5", CASH_SURFACE, className)}
      {...props}
    />
  )
}

/** Label kecil + nominal besar, isi utama kartu ringkasan. */
export function CashHeadline({
  label,
  value,
  caption,
  className,
}: {
  label: string
  value: number
  caption?: React.ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <p className="text-subhead text-white/60">{label}</p>
      <Money value={value} className="mt-0.5 text-title-1 font-bold" />
      {caption && <p className="mt-0.5 text-footnote text-white/60">{caption}</p>}
    </div>
  )
}

/** Angka kecil di baris bawah kartu, mis. "↑ Masuk". */
export function CashStat({
  label,
  value,
  arrow,
  className,
}: {
  label: string
  value: number
  arrow?: "up" | "down"
  className?: string
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="truncate text-caption-1 text-white/60">
        {arrow && (
          <span
            aria-hidden
            className={cn(
              "mr-1 font-bold",
              arrow === "up" ? "text-ios-green" : "text-ios-red"
            )}
          >
            {arrow === "up" ? "↑" : "↓"}
          </span>
        )}
        {label}
      </p>
      <Money value={value} className="mt-0.5 truncate text-subhead font-semibold" />
    </div>
  )
}

/** Bar progres putih di atas grafit; merah bila melewati batas. */
export function CashProgress({
  value,
  over = false,
  className,
}: {
  value: number
  over?: boolean
  className?: string
}) {
  return (
    <Progress
      value={Math.min(value, 100)}
      className={cn(
        "h-1.5 bg-white/15 *:data-[slot=progress-indicator]:rounded-full *:data-[slot=progress-indicator]:bg-(--bar)",
        className
      )}
      style={{ "--bar": over ? "var(--ios-red)" : "#fff" } as React.CSSProperties}
    />
  )
}
