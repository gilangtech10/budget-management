"use client"

import { useTransition } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import type { ActionState } from "@/lib/action-state"

/** Tombol hapus dengan alert konfirmasi iOS. `onDelete` biasanya server action. */
export function ConfirmDelete({
  title,
  description,
  onDelete,
  onDone,
  trigger,
  label = "Hapus",
}: {
  title: string
  description: string
  onDelete: () => Promise<ActionState | void>
  onDone?: () => void
  trigger?: React.ReactNode
  label?: string
}) {
  const [pending, startTransition] = useTransition()

  function handleDelete() {
    startTransition(async () => {
      const result = await onDelete()
      if (result?.error) {
        toast.error(result.error)
        return
      }
      if (result?.message) toast.success(result.message)
      onDone?.()
    })
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {trigger ?? (
          // Aksi hapus sengaja dibuat ringan: teks merah tanpa latar.
          <button
            type="button"
            className="tap mx-auto h-10 px-4 text-subhead font-medium text-destructive"
          >
            {label}
          </button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Batal</AlertDialogCancel>
          <AlertDialogAction
            variant="outline"
            className="text-destructive"
            disabled={pending}
            onClick={(e) => {
              e.preventDefault()
              handleDelete()
            }}
          >
            {pending && <Loader2 className="animate-spin" />}
            Hapus
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
