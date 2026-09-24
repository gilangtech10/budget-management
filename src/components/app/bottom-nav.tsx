"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChartPie, House, Plus, ReceiptText, Target } from "lucide-react"
import { cn } from "@/lib/utils"

const TABS = [
  { href: "/", label: "Beranda", icon: House },
  { href: "/transaksi", label: "Transaksi", icon: ReceiptText },
  { href: "/statistik", label: "Statistik", icon: ChartPie },
  { href: "/rencana", label: "Rencana", icon: Target },
]

/** Tab induk untuk sebuah halaman, agar halaman turunan tetap menandai tabnya. */
function tabFor(pathname: string) {
  if (pathname.startsWith("/transaksi")) return "/transaksi"
  if (pathname.startsWith("/statistik")) return "/statistik"
  if (pathname.startsWith("/rencana") || pathname.startsWith("/tabungan")) return "/rencana"
  // Dompet, Kategori, dan Profil dibuka dari Beranda.
  return "/"
}

/**
 * Tab bar iOS yang menempel di bawah layar. Monokrom dengan tombol tambah
 * grafit di tengah, senada dengan kartu saldo bergaya Apple Cash.
 */
export function BottomNav() {
  const pathname = usePathname()

  // Form transaksi (baru/edit) layar penuh, tanpa tab bar.
  if (pathname === "/transaksi/baru" || /^\/transaksi\/[^/]+$/.test(pathname)) {
    return null
  }
  const activeHref = tabFor(pathname)

  const [left, right] = [TABS.slice(0, 2), TABS.slice(2)]

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md border-t-[0.5px] border-separator bg-background/80 pb-[max(env(safe-area-inset-bottom),0.375rem)] shadow-[0_-8px_24px_rgb(0_0_0/0.04)] backdrop-blur-2xl backdrop-saturate-180">
      <div className="grid h-14 grid-cols-5 items-center">
        {left.map((tab) => (
          <TabItem key={tab.href} {...tab} active={activeHref === tab.href} />
        ))}

        {/* Tombol tambah menonjol di tengah, "memotong" garis atas tab bar. */}
        <div className="flex justify-center">
          <Link
            href="/transaksi/baru"
            aria-label="Tambah transaksi"
            className="relative flex size-14 -translate-y-3.5 items-center justify-center rounded-full bg-[linear-gradient(160deg,#3a3a3c_0%,#111112_55%,#000_100%)] text-white shadow-[0_6px_16px_-4px_rgb(0_0_0/0.45)] ring-[5px] ring-background transition-transform duration-150 after:absolute after:inset-0 after:rounded-full after:ring-[0.5px] after:ring-white/15 after:ring-inset active:scale-90"
          >
            <Plus className="size-7" strokeWidth={2.5} />
          </Link>
        </div>

        {right.map((tab) => (
          <TabItem key={tab.href} {...tab} active={activeHref === tab.href} />
        ))}
      </div>
    </nav>
  )
}

function TabItem({
  href,
  label,
  icon: Icon,
  active,
}: (typeof TABS)[number] & { active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-full flex-col items-center justify-center gap-[0.3125rem] text-caption-2 leading-none font-medium tracking-[0.01em] transition-colors duration-200",
        active ? "text-foreground" : "text-muted-foreground"
      )}
    >
      <Icon
        // Ikon aktif terisi lembut, seperti SF Symbols versi "fill".
        className={cn(
          "size-[1.375rem] transition-transform duration-200 group-active:scale-85",
          active && "scale-105"
        )}
        strokeWidth={active ? 2.25 : 1.75}
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.18 : 0}
      />
      <span>{label}</span>
    </Link>
  )
}
