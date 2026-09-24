"use client"

import {
  startTransition,
  useActionState,
  useEffect,
  useEffectEvent,
  type FormEvent,
} from "react"
import { toast } from "sonner"

import { initialActionState, type ActionState } from "@/lib/action-state"

type FormAction = (prev: ActionState, formData: FormData) => Promise<ActionState>

/**
 * Bungkus server action untuk form. Submit dilakukan manual (bukan lewat prop
 * `action`) agar React tidak me-reset isian form ketika validasi gagal.
 */
export function useFormAction(
  action: FormAction,
  { onSuccess }: { onSuccess?: (state: ActionState) => void } = {}
) {
  const [state, formAction, pending] = useActionState(
    action,
    initialActionState
  )

  const handleResult = useEffectEvent((result: ActionState) => {
    if (result.ok) {
      if (result.message) toast.success(result.message)
      onSuccess?.(result)
    } else if (result.error && !result.fieldErrors) {
      toast.error(result.error)
    }
  })

  useEffect(() => {
    handleResult(state)
  }, [state])

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    startTransition(() => formAction(formData))
  }

  return { state, pending, onSubmit }
}
