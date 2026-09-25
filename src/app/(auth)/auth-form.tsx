"use client"

import Link from "next/link"
import { useState } from "react"

import { login, register } from "@/actions/auth"
import { FieldMessage, SubmitButton } from "@/components/app/form-bits"
import { List } from "@/components/app/list"
import { Input } from "@/components/ui/input"
import { useFormAction } from "@/hooks/use-form-action"

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register"
  const { state, pending, onSubmit } = useFormAction(
    isRegister ? register : login
  )
  const [showPassword, setShowPassword] = useState(false)
  const errors = state.fieldErrors ?? {}

  return (
    <div className="flex flex-col gap-6">
      <h2 className="px-4 text-title-3 font-bold">
        {isRegister ? "Buat akun baru" : "Masuk ke akunmu"}
      </h2>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
        <div>
          <List>
            {isRegister && (
              <Row>
                <Input
                  id="name"
                  name="name"
                  variant="plain"
                  autoComplete="name"
                  placeholder="Nama"
                  aria-label="Nama"
                  aria-invalid={!!errors.name}
                  required
                />
              </Row>
            )}
            <Row>
              <Input
                id="username"
                name="username"
                variant="plain"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={30}
                placeholder="Username"
                aria-label="Username"
                aria-invalid={!!errors.username}
                required
              />
            </Row>
            <Row>
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                variant="plain"
                autoComplete={isRegister ? "new-password" : "current-password"}
                placeholder={isRegister ? "Password (min. 8 karakter)" : "Password"}
                aria-label="Password"
                aria-invalid={!!errors.password}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="tap shrink-0 text-subhead text-primary"
              >
                {showPassword ? "Sembunyikan" : "Tampilkan"}
              </button>
            </Row>
          </List>
          <FieldMessage errors={errors.name} />
          <FieldMessage errors={errors.username} />
          <FieldMessage errors={errors.password} />
          {state.error && !state.fieldErrors && (
            <FieldMessage errors={[state.error]} />
          )}
        </div>

        <SubmitButton pending={pending}>
          {isRegister ? "Daftar" : "Masuk"}
        </SubmitButton>
      </form>

      <p className="text-center text-subhead text-muted-foreground">
        {isRegister ? "Sudah punya akun? " : "Belum punya akun? "}
        <Link href={isRegister ? "/login" : "/register"} className="text-primary">
          {isRegister ? "Masuk" : "Daftar sekarang"}
        </Link>
      </p>
    </div>
  )
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <div className="group/row flex items-center pl-4">
      <div className="flex flex-1 items-center gap-3 border-b-[0.5px] border-separator pr-4 group-last/row:border-b-0">
        {children}
      </div>
    </div>
  )
}
