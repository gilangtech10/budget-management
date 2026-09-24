import Link from "next/link"
import { cn } from "@/lib/utils"

/**
 * Bagian halaman bergaya iOS.
 * - `grouped`: judul kecil abu-abu kapital di atas grouped list (gaya Settings).
 * - `prominent`: judul tebal besar dengan tautan "Lihat semua" (gaya App Store).
 */
export function Section({
  title,
  href,
  linkLabel = "Lihat semua",
  footer,
  variant = "grouped",
  className,
  children,
}: {
  title?: string
  href?: string
  linkLabel?: string
  footer?: React.ReactNode
  variant?: "grouped" | "prominent"
  className?: string
  children: React.ReactNode
}) {
  const prominent = variant === "prominent"

  return (
    <section className={cn("flex flex-col", className)}>
      {title && (
        <div
          className={cn(
            "flex items-baseline justify-between gap-3",
            prominent ? "px-1 pb-2.5" : "px-4 pb-1.5"
          )}
        >
          <h2
            className={cn(
              prominent
                ? "text-title-3 font-semibold"
                : "text-footnote text-muted-foreground uppercase"
            )}
          >
            {title}
          </h2>
          {href && (
            <Link
              href={href}
              className={cn(
                "tap text-primary",
                prominent ? "text-subhead" : "text-footnote"
              )}
            >
              {linkLabel}
            </Link>
          )}
        </div>
      )}
      {children}
      {footer && (
        <div className="px-4 pt-1.5 text-footnote text-muted-foreground">
          {footer}
        </div>
      )}
    </section>
  )
}
