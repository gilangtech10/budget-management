import { createElement } from "react"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

import { getIcon } from "@/lib/icons"

const SIZES = {
  sm: "size-7 rounded-[0.45rem] [&_svg]:size-4",
  md: "size-9 rounded-[0.6rem] [&_svg]:size-5",
  lg: "size-14 rounded-[1rem] [&_svg]:size-7",
}

/**
 * Ikon kategori/target. Default grafit (tema Apple Cash); `tone="color"`
 * memakai warna kategori, mis. untuk pratinjau di editor.
 */
export function CategoryIcon({
  icon,
  color,
  size = "md",
  tone = "graphite",
  className,
}: {
  icon: string | LucideIcon
  color: string
  size?: keyof typeof SIZES
  tone?: "graphite" | "color"
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center text-white",
        tone === "graphite" &&
          "bg-[linear-gradient(160deg,#3a3a3c_0%,#111112_55%,#000_100%)] dark:ring-[0.5px] dark:ring-white/15 dark:ring-inset",
        SIZES[size],
        className
      )}
      style={tone === "color" ? { backgroundColor: color } : undefined}
    >
      {/* Ikon diambil dari peta statis, jadi aman dirender lewat createElement. */}
      {createElement(typeof icon === "string" ? getIcon(icon) : icon, {
        strokeWidth: 2.25,
      })}
    </span>
  )
}
