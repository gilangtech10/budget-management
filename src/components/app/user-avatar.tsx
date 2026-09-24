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

/** Avatar inisial bergaya grafit, senada dengan kartu saldo di Beranda. */
export function UserAvatar({
  name,
  size = "md",
  className,
}: {
  name: string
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
        "flex shrink-0 items-center justify-center rounded-full font-semibold",
        GRAPHITE,
        SIZES[size],
        className
      )}
    >
      {initials}
    </span>
  )
}
