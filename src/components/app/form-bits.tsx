import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

import { Button } from "@/components/ui/button"

/** Pesan galat di bawah grup form, gaya footer iOS berwarna merah. */
export function FieldMessage({
  errors,
  className,
}: {
  errors?: string[]
  className?: string
}) {
  if (!errors?.length) return null
  return (
    <p role="alert" className={cn("px-4 pt-1.5 text-footnote text-destructive", className)}>
      {errors[0]}
    </p>
  )
}

/** Baris form dalam grouped list: label di kiri, kontrol di kanan. */
export function FormRow({
  label,
  htmlFor,
  invalid,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  invalid?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("group/row flex min-h-11 items-center pl-4", className)}>
      <div className="flex min-h-11 min-w-0 flex-1 items-center gap-3 self-stretch border-b-[0.5px] border-separator pr-4 group-last/row:border-b-0">
        <label
          htmlFor={htmlFor}
          className={cn("shrink-0 text-body", invalid && "text-destructive")}
        >
          {label}
        </label>
        <div className="flex min-w-0 flex-1 justify-end">{children}</div>
      </div>
    </div>
  )
}

export function SubmitButton({
  pending,
  children,
  className,
  ...props
}: React.ComponentProps<typeof Button> & { pending: boolean }) {
  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending}
      className={className}
      {...props}
    >
      {pending && <Loader2 className="size-5 animate-spin" />}
      {children}
    </Button>
  )
}
