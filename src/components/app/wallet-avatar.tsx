import Image from "next/image"
import { cn } from "@/lib/utils"

import { GRAPHITE } from "@/components/app/user-avatar"
import { getWalletLogo } from "@/lib/wallet-logos"

const SIZES = {
  sm: { box: "h-6 w-8 rounded-md", monogram: "size-6 text-caption-2" },
  md: { box: "h-9 w-12 rounded-[0.6rem]", monogram: "size-9 text-subhead" },
}

/**
 * Identitas visual dompet: logo asli bank/e-wallet bila namanya dikenali,
 * selain itu monogram grafit (senada dengan tema Apple Cash). Lebar tetap agar baris daftar tetap sejajar.
 */
export function WalletAvatar({
  name,
  logo: logoKey,
  size = "md",
  className,
}: {
  name: string
  /** Pilihan logo manual; kosong = otomatis dari nama. */
  logo?: string | null
  size?: keyof typeof SIZES
  className?: string
}) {
  const logo = getWalletLogo(name, logoKey)
  const s = SIZES[size]

  if (!logo) {
    return (
      <span className={cn("flex shrink-0 items-center justify-center", s.box, className)}>
        <span
          aria-hidden
          className={cn(
            "flex items-center justify-center rounded-full font-semibold uppercase",
            GRAPHITE,
            s.monogram
          )}
        >
          {name.trim().charAt(0)}
        </span>
      </span>
    )
  }

  return (
    <span
      className={cn(
        // Latar putih agar logo tetap terbaca di mode gelap.
        "relative shrink-0 overflow-hidden bg-white shadow-[inset_0_0_0_0.5px_rgb(0_0_0/0.12)]",
        s.box,
        className
      )}
    >
      <Image
        src={logo}
        alt=""
        fill
        sizes={size === "sm" ? "32px" : "48px"}
        className={cn("object-contain", size === "sm" ? "p-0.5" : "p-1")}
      />
    </span>
  )
}
