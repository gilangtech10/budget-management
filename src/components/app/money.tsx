import { cn } from "@/lib/utils"

import { formatNumber } from "@/lib/format"

/**
 * Nominal bergaya kartu Apple Cash: "Rp" kecil abu-abu, angka tebal.
 * `sign` menampilkan "+" untuk nilai positif (mis. pemasukan).
 */
export function Money({
  value,
  sign = false,
  className,
}: {
  value: number
  sign?: boolean
  className?: string
}) {
  const prefix = value < 0 ? "−" : sign && value > 0 ? "+" : ""

  return (
    <span className={cn("inline-flex items-baseline gap-[0.2em] tabular-nums", className)}>
      <span className="text-[0.75em] font-medium opacity-60">{prefix}Rp</span>
      <span>{formatNumber(Math.abs(value))}</span>
    </span>
  )
}
