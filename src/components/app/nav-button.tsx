import Link from "next/link"
import { cn } from "@/lib/utils"

/**
 * Tombol navigation bar iOS 26: kapsul/lingkaran kaca yang melayang.
 * Dengan `href` dirender sebagai tautan.
 */
export function NavButton({
  href,
  shape = "capsule",
  tone = "glass",
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & {
  href?: string
  shape?: "capsule" | "circle"
  tone?: "glass" | "primary" | "destructive"
}) {
  const classes = cn(
    "tap inline-flex h-11 shrink-0 items-center justify-center rounded-full text-body font-semibold disabled:opacity-40",
    shape === "circle" ? "w-11" : "min-w-11 px-4",
    tone === "glass" && "glass text-foreground",
    tone === "primary" &&
      "bg-primary text-primary-foreground shadow-[0_4px_16px_color-mix(in_srgb,var(--primary)_35%,transparent)]",
    tone === "destructive" && "glass text-destructive",
    className
  )

  if (href) {
    return (
      <Link href={href} className={classes} aria-label={props["aria-label"]}>
        {children}
      </Link>
    )
  }
  return (
    <button type="button" className={classes} {...props}>
      {children}
    </button>
  )
}
