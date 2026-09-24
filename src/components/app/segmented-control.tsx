"use client"

import Link from "next/link"
import { cn } from "@/lib/utils"

import { GRAPHITE } from "@/components/app/user-avatar"

type Item<T extends string> = { value: T; label: string; href?: string }

/**
 * Segmented control iOS. Item dengan `href` dirender sebagai tautan
 * (navigasi via query string); tanpa `href` memanggil `onValueChange`.
 */
export function SegmentedControl<T extends string>({
  items,
  value,
  onValueChange,
  label,
  className,
}: {
  items: Item<T>[]
  value: T | undefined
  onValueChange?: (value: T) => void
  label: string
  className?: string
}) {
  const found = items.findIndex((i) => i.value === value)
  const index = Math.max(found, 0)

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "relative grid h-9 rounded-full bg-fill p-0.5",
        className
      )}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {/* Penanda aktif yang bergeser halus antar-segmen. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0.5 left-0.5 rounded-full transition-transform duration-300 ease-[cubic-bezier(0.3,0.7,0.2,1)]",
          GRAPHITE,
          found < 0 && "opacity-0"
        )}
        style={{
          width: `calc((100% - 0.25rem) / ${items.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {items.map((item) => {
        const active = item.value === value
        const itemClass = cn(
          "relative z-10 flex items-center justify-center truncate rounded-full px-2 text-footnote transition-colors",
          active ? "font-semibold text-white" : "font-medium text-foreground/70"
        )
        return item.href ? (
          <Link
            key={item.value}
            href={item.href}
            role="tab"
            aria-selected={active}
            replace
            scroll={false}
            className={itemClass}
          >
            {item.label}
          </Link>
        ) : (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onValueChange?.(item.value)}
            className={itemClass}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
