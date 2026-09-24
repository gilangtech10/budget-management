"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronLeft } from "lucide-react"
import { cn } from "@/lib/utils"

import Link from "next/link"

/**
 * Navigation bar iOS. Mode `large` menampilkan judul besar yang menyusut ke
 * bar saat halaman digulir; mode biasa menampilkan judul di tengah bar.
 */
export function PageHeader({
  title,
  large = false,
  eyebrow,
  mark,
  accessory,
  backHref,
  leading,
  action,
}: {
  title: string
  large?: boolean
  /** Teks kecil di atas judul besar, mis. tanggal. */
  eyebrow?: string
  /** Logo kecil di kiri judul besar, mis. tanda aplikasi di Beranda. */
  mark?: React.ReactNode
  /** Elemen di kanan judul besar, mis. avatar. */
  accessory?: React.ReactNode
  backHref?: string
  /** Pengganti tombol kembali, mis. teks "Batal" pada form. */
  leading?: React.ReactNode
  action?: React.ReactNode
}) {
  const barRef = useRef<HTMLElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return
    // Anggap "tergulir" begitu penanda tertutup oleh bar (termasuk safe area).
    const barHeight = barRef.current?.offsetHeight ?? 0
    const observer = new IntersectionObserver(
      ([entry]) => setScrolled(!entry.isIntersecting),
      { rootMargin: `-${barHeight}px 0px 0px 0px` }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [])

  const showBarTitle = !large || scrolled

  return (
    <>
      <header
        ref={barRef}
        className={cn(
          "pt-safe sticky top-0 z-30",
          // Di mode judul besar, bar kosong tidak boleh menghalangi sentuhan.
          large && !scrolled && "pointer-events-none"
        )}
      >
        {/* Efek tepi gulir: blur yang memudar ke bawah. */}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 -bottom-4 bg-background/70 backdrop-blur-xl transition-opacity duration-200 [mask-image:linear-gradient(to_bottom,black_60%,transparent)]",
            scrolled ? "opacity-100" : "opacity-0"
          )}
        />
        {backHref && !leading && !large ? (
          // Halaman turunan: panah kembali + judul rata kiri.
          <div className="relative flex h-[3.25rem] items-center gap-1 pr-4 pl-1.5">
            <Link
              href={backHref}
              aria-label="Kembali"
              className="flex size-10 shrink-0 items-center justify-center rounded-full transition-colors active:bg-fill"
            >
              <ChevronLeft className="size-6" strokeWidth={2.25} />
            </Link>
            <h1 className="min-w-0 flex-1 truncate text-title-3 font-bold">{title}</h1>
            {action && <div className="flex shrink-0 gap-2">{action}</div>}
          </div>
        ) : (
        <div
          className={cn(
            "relative grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4",
            large ? "h-11" : "h-[3.25rem]"
          )}
        >
          <div className="flex justify-start">{leading}</div>
          {large ? (
            <p
              aria-hidden
              className={cn(
                "max-w-52 truncate text-center text-body font-semibold transition-opacity duration-200",
                showBarTitle ? "opacity-100" : "opacity-0"
              )}
            >
              {title}
            </p>
          ) : (
            <h1 className="max-w-52 truncate text-center text-body font-semibold">
              {title}
            </h1>
          )}
          <div className="flex justify-end gap-2">{!large && action}</div>
        </div>
        )}
      </header>

      {large && (
        // Judul besar naik menempati area bar yang masih transparan, jadi
        // tidak ada ruang kosong di atasnya.
        <div className="-mt-11 flex items-end justify-between gap-3 px-4 pt-3 pb-3">
          <div className="flex min-w-0 items-center gap-2">
            {mark}
            <div className="min-w-0">
              {eyebrow && (
                <p className="text-footnote font-semibold text-muted-foreground uppercase">
                  {eyebrow}
                </p>
              )}
              <h1 className="truncate text-title-1 font-bold">{title}</h1>
            </div>
          </div>
          {(accessory || action) && (
            <div className="mb-1 flex shrink-0 items-center gap-2">
              {action}
              {accessory}
            </div>
          )}
        </div>
      )}
      <div ref={sentinelRef} aria-hidden className="-mt-px h-px" />
    </>
  )
}
