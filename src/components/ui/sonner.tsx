"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"

/** Notifikasi ringkas bergaya banner iOS: kapsul kaca tanpa ikon. */
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      offset={{ top: "calc(env(safe-area-inset-top) + 0.5rem)" }}
      mobileOffset={{ top: "calc(env(safe-area-inset-top) + 0.5rem)" }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "glass flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-subhead font-semibold text-foreground",
          error: "text-destructive",
          icon: "hidden",
          description: "text-footnote font-normal text-muted-foreground",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
