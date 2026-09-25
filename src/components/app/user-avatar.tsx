import { Wallet } from "lucide-react"
import { cn } from "@/lib/utils"

const SIZES = {
  md: "size-9 text-footnote",
  xl: "size-24 text-[2.5rem]",
}

/** Gradien grafit yang sama dengan kartu saldo (gaya Apple Cash). */
export const GRAPHITE =
  "bg-[linear-gradient(160deg,#3a3a3c_0%,#111112_55%,#000_100%)] text-white shadow-[0_4px_12px_-4px_rgb(0_0_0/0.4)] dark:shadow-none dark:ring-[0.5px] dark:ring-white/20 dark:ring-inset"

/** Tanda aplikasi: squircle grafit dengan ikon dompet, seperti logo di kartu Apple Cash. */
export function AppMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-[0.55rem]",
        GRAPHITE,
        className
      )}
    >
      <Wallet className="size-[1.125rem]" strokeWidth={2} />
    </span>
  )
}

const AVATAR_URL = "https://api.dicebear.com/10.x/avataaars-neutral/svg"

/** URL avatar DiceBear; `seed` yang sama selalu menghasilkan wajah yang sama. */
export function avatarUrl(seed: string) {
  return `${AVATAR_URL}?${new URLSearchParams({ seed })}`
}

/**
 * Avatar ilustrasi (DiceBear "avataaars-neutral") di atas lingkaran grafit. Inisial
 * tetap dirender di belakangnya sebagai cadangan bila gambar gagal dimuat.
 */
export function UserAvatar({
  name,
  seed,
  size = "md",
  className,
}: {
  name: string
  /** Kunci avatar, sebaiknya id user agar tidak berubah saat nama diganti. */
  seed: string
  size?: keyof typeof SIZES
  className?: string
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

  return (
    <span
      aria-hidden
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold",
        GRAPHITE,
        SIZES[size],
        className
      )}
    >
      {initials}
      {/* SVG eksternal: next/image butuh dangerouslyAllowSVG, jadi pakai <img> biasa. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={avatarUrl(seed)}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 size-full object-cover"
      />
    </span>
  )
}
