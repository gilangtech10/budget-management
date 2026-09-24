"use client"

import Link from "next/link"
import { Eye, EyeOff } from "lucide-react"
import { cn } from "@/lib/utils"

import { CASH_SURFACE } from "@/components/app/cash-card"
import { useLocalStorageFlag } from "@/hooks/use-local-storage"
import { formatNumber } from "@/lib/format"

const HIDDEN = "••••••"

const ACTIONS = [
  { href: "/transaksi/baru?type=income", label: "Pemasukan" },
  { href: "/transaksi/baru?type=expense", label: "Pengeluaran" },
  { href: "/transaksi/baru?type=transfer", label: "Transfer" },
]

/**
 * Kartu ringkasan Beranda bergaya Apple Cash: hitam pekat dengan kilau grafit
 * halus, teks putih, dan tombol aksi berupa kapsul transparan.
 */
export function BalanceCard({
  total,
  income,
  expense,
}: {
  total: number
  income: number
  expense: number
}) {
  const [hidden, setHidden] = useLocalStorageFlag("hide-balance")

  return (
    <section className={cn("relative overflow-hidden rounded-3xl p-4", CASH_SURFACE)}>
      <div className="flex items-center justify-between px-1">
        <p className="text-subhead text-white/60">Total Saldo</p>
        <button
          type="button"
          onClick={() => setHidden(!hidden)}
          aria-label={hidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
          className="tap -m-2 p-2 text-white/60"
        >
          {hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>

      <p className="mt-0.5 flex items-baseline gap-1.5 truncate px-1 tabular-nums">
        <span className="text-body font-semibold text-white/60">
          {total < 0 && "−"}Rp
        </span>
        <span className="text-title-1 font-bold">
          {hidden ? HIDDEN : formatNumber(Math.abs(total))}
        </span>
      </p>

      <div className="mt-4 grid grid-cols-2 border-t-[0.5px] border-white/15 px-1 pt-3">
        <Flow arrow="↑" arrowClass="text-ios-green" label="Masuk bulan ini" value={income} hidden={hidden} />
        <Flow
          arrow="↓"
          arrowClass="text-ios-red"
          label="Keluar bulan ini"
          value={expense}
          hidden={hidden}
          className="border-l-[0.5px] border-white/15 pl-4"
        />
      </div>

      <nav aria-label="Catat transaksi" className="mt-4 grid grid-cols-3 gap-2">
        {ACTIONS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="flex h-9 items-center justify-center rounded-full bg-white/12 text-footnote font-semibold transition-colors active:bg-white/25"
          >
            {label}
          </Link>
        ))}
      </nav>
    </section>
  )
}

function Flow({
  arrow,
  arrowClass,
  label,
  value,
  hidden,
  className,
}: {
  arrow: string
  arrowClass: string
  label: string
  value: number
  hidden: boolean
  className?: string
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-caption-1 text-white/60">
        <span aria-hidden className={cn("mr-1 font-bold", arrowClass)}>
          {arrow}
        </span>
        {label}
      </p>
      <p className="mt-0.5 truncate text-subhead font-semibold tabular-nums">
        Rp {hidden ? HIDDEN : formatNumber(value)}
      </p>
    </div>
  )
}
