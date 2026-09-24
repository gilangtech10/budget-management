import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-subhead font-semibold whitespace-nowrap transition-[opacity,background-color,color] outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/40 active:opacity-60 disabled:pointer-events-none disabled:opacity-40 aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        /** Tombol utama iOS: biru pekat. */
        default: "bg-primary text-primary-foreground",
        /** Tombol "tinted": latar biru transparan, teks biru. */
        secondary: "bg-secondary text-secondary-foreground",
        /** Tombol abu-abu netral. */
        outline: "bg-fill text-foreground",
        ghost: "text-primary active:bg-fill active:opacity-100",
        destructive: "bg-destructive/12 text-destructive dark:bg-destructive/20",
        link: "rounded-none px-0 font-normal text-primary",
        /** Kapsul grafit bergaya Apple Cash. */
        cash: "bg-[linear-gradient(160deg,#3a3a3c_0%,#111112_55%,#000_100%)] text-white shadow-[0_6px_16px_-8px_rgb(0_0_0/0.5)] dark:shadow-none dark:ring-[0.5px] dark:ring-white/15 dark:ring-inset",
      },
      size: {
        default: "h-9 gap-1.5 px-4",
        xs: "h-6 gap-1 px-2.5 text-caption-1 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 px-3.5 text-footnote [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 w-full gap-2 px-5 text-callout font-semibold",
        icon: "size-9",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
