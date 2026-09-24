import { cn } from "@/lib/utils"

/** Keadaan kosong minimalis: teks di tengah kartu, tanpa ilustrasi. */
export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-1 rounded-2xl bg-card px-6 py-9 text-center",
        className
      )}
    >
      <p className="text-body font-semibold">{title}</p>
      {description && (
        <p className="max-w-64 text-subhead text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
