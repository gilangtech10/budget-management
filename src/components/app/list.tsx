import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

/** Kartu "inset grouped" khas iOS yang membungkus baris-baris ListItem. */
export function List({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("overflow-hidden rounded-2xl bg-card", className)}
      {...props}
    />
  )
}

type ListItemProps = Omit<React.ComponentProps<"button">, "title"> & {
  href?: string
  leading?: React.ReactNode
  title?: React.ReactNode
  subtitle?: React.ReactNode
  /** Teks abu-abu di sisi kanan, mis. nilai atau status. */
  detail?: React.ReactNode
  /** Tampilkan chevron ›. Default: aktif bila baris bisa diketuk. */
  chevron?: boolean
  destructive?: boolean
  /**
   * Paksa dirender sebagai <button>, mis. saat menjadi trigger `asChild`
   * dari server component (onClick baru ditambahkan di klien).
   */
  pressable?: boolean
  /** `href` berupa unduhan (route handler), dirender sebagai <a download>. */
  download?: boolean
  /** Konten kustom menggantikan blok judul/subjudul. */
  children?: React.ReactNode
  contentClassName?: string
}

/**
 * Baris grouped list iOS. Garis pemisah menempel di bawah konten (bukan ikon),
 * dan otomatis hilang di baris terakhir.
 */
export function ListItem({
  href,
  leading,
  title,
  subtitle,
  detail,
  chevron,
  destructive,
  pressable,
  download,
  children,
  className,
  contentClassName,
  ...props
}: ListItemProps) {
  const interactive = Boolean(href || props.onClick || pressable)
  const showChevron = chevron ?? (interactive && !destructive)
  const rowClass = cn(
    "group/row relative flex w-full min-h-11 items-center gap-3 pl-4 text-left",
    interactive && "transition-colors duration-100 active:bg-highlight",
    className
  )

  const content = (
    <>
      {leading}
      <div
        className={cn(
          "flex min-h-11 min-w-0 flex-1 items-center gap-2 self-stretch border-b-[0.5px] border-separator py-2.5 pr-4 group-last/row:border-b-0",
          contentClassName
        )}
      >
        {children ?? (
          <div className="min-w-0 flex-1">
            <div
              className={cn(
                "truncate text-body",
                destructive && "text-center text-destructive",
                !destructive && interactive && !showChevron && "text-primary"
              )}
            >
              {title}
            </div>
            {subtitle && (
              <div className="truncate text-subhead text-muted-foreground">
                {subtitle}
              </div>
            )}
          </div>
        )}
        {detail != null && (
          <span className="shrink-0 text-body text-muted-foreground tabular-nums">
            {detail}
          </span>
        )}
        {showChevron && (
          <ChevronRight
            aria-hidden
            className="-mr-1 size-[1.125rem] shrink-0 text-tertiary-foreground"
            strokeWidth={2.5}
          />
        )}
      </div>
    </>
  )

  if (href && download) {
    return (
      <a href={href} download className={rowClass}>
        {content}
      </a>
    )
  }
  if (href) {
    return (
      <Link href={href} className={rowClass}>
        {content}
      </Link>
    )
  }
  if (interactive) {
    return (
      <button type="button" className={rowClass} {...props}>
        {content}
      </button>
    )
  }
  return <div className={rowClass}>{content}</div>
}
