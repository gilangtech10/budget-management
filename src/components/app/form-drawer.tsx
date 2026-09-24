"use client"

import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"

/** Sheet iOS untuk form tambah/edit: "Batal" di kiri, judul di tengah. */
export function FormDrawer({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  trigger?: React.ReactNode
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      {trigger && <DrawerTrigger asChild>{trigger}</DrawerTrigger>}
      <DrawerContent className="mx-auto w-full max-w-md data-[vaul-drawer-direction=bottom]:max-h-[94dvh]">
        <DrawerHeader className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pt-2 pb-3">
          <DrawerClose className="tap justify-self-start text-body text-primary">
            Batal
          </DrawerClose>
          <DrawerTitle className="max-w-52 truncate text-center text-body font-semibold">
            {title}
          </DrawerTitle>
          <span />
          <DrawerDescription className="sr-only">
            {description ?? title}
          </DrawerDescription>
        </DrawerHeader>
        <div className="pb-safe overflow-y-auto px-4">
          {description && (
            <p className="px-4 pb-3 text-center text-footnote text-muted-foreground">
              {description}
            </p>
          )}
          <div className="pb-6">{children}</div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
