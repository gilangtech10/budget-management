import * as React from "react"
import { cn } from "@/lib/utils"

/**
 * Field teks bergaya iOS.
 * - `filled`: kotak abu-abu membulat (mis. form login).
 * - `plain`: tanpa latar, untuk diletakkan di dalam baris grouped list.
 */
function Input({
  className,
  type,
  variant = "filled",
  ...props
}: React.ComponentProps<"input"> & { variant?: "filled" | "plain" }) {
  return (
    <input
      type={type}
      data-slot="input"
      data-variant={variant}
      className={cn(
        "w-full min-w-0 bg-transparent text-body text-foreground outline-none placeholder:text-tertiary-foreground disabled:pointer-events-none disabled:opacity-50",
        variant === "filled" &&
          "h-12 rounded-xl bg-fill px-4 transition-shadow focus-visible:ring-2 focus-visible:ring-primary/40 aria-invalid:ring-2 aria-invalid:ring-destructive/50",
        variant === "plain" && "h-11 px-0",
        className
      )}
      {...props}
    />
  )
}

export { Input }
