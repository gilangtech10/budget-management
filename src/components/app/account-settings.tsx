"use client"

import { useState } from "react"

import { changePassword, deleteAccount, updateProfile } from "@/actions/account"
import { FieldMessage, FormRow, SubmitButton } from "@/components/app/form-bits"
import { FormDrawer } from "@/components/app/form-drawer"
import { List, ListItem } from "@/components/app/list"
import { Section } from "@/components/app/section"
import { Input } from "@/components/ui/input"
import { useFormAction } from "@/hooks/use-form-action"

type Sheet = "profile" | "password" | "delete" | null

/** Pengaturan akun di halaman Profil: ubah profil, ganti password, hapus akun. */
export function AccountSettings({
  name,
  username,
  children,
}: {
  name: string
  username: string
  /** Disisipkan sebelum "Hapus Akun", mis. tombol Keluar. */
  children?: React.ReactNode
}) {
  const [sheet, setSheet] = useState<Sheet>(null)
  const close = () => setSheet(null)
  const drawerProps = (key: Exclude<Sheet, null>) => ({
    open: sheet === key,
    onOpenChange: (o: boolean) => !o && close(),
  })

  return (
    <>
      <Section title="Akun">
        <List>
          <ListItem onClick={() => setSheet("profile")} title="Nama & Username" />
          <ListItem onClick={() => setSheet("password")} title="Ganti Password" />
        </List>
      </Section>

      {children}

      <List>
        <ListItem
          onClick={() => setSheet("delete")}
          title="Hapus Akun"
          destructive
          chevron={false}
        />
      </List>

      <FormDrawer {...drawerProps("profile")} title="Nama & Username">
        <ProfileForm name={name} username={username} onDone={close} />
      </FormDrawer>
      <FormDrawer {...drawerProps("password")} title="Ganti Password">
        <PasswordForm onDone={close} />
      </FormDrawer>
      <FormDrawer
        {...drawerProps("delete")}
        title="Hapus Akun"
        description="Akun beserta semua dompet, transaksi, anggaran, dan tabungan akan dihapus permanen. Tindakan ini tidak bisa dibatalkan."
      >
        <DeleteAccountForm />
      </FormDrawer>
    </>
  )
}

function ProfileForm({
  name,
  username,
  onDone,
}: {
  name: string
  username: string
  onDone: () => void
}) {
  const { state, pending, onSubmit } = useFormAction(updateProfile, { onSuccess: onDone })
  const errors = state.fieldErrors ?? {}

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div>
        <List>
          <FormRow label="Nama" htmlFor="profile-name" invalid={!!errors.name}>
            <Input
              id="profile-name"
              name="name"
              variant="plain"
              autoComplete="name"
              defaultValue={name}
              maxLength={60}
              aria-invalid={!!errors.name}
              className="text-right"
            />
          </FormRow>
          <FormRow label="Username" htmlFor="profile-username" invalid={!!errors.username}>
            <Input
              id="profile-username"
              name="username"
              variant="plain"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              defaultValue={username}
              maxLength={30}
              aria-invalid={!!errors.username}
              className="text-right"
            />
          </FormRow>
        </List>
        <FieldMessage errors={errors.name} />
        <FieldMessage errors={errors.username} />
        <p className="px-4 pt-1.5 text-footnote text-muted-foreground">
          Username dipakai untuk masuk. Huruf kecil, angka, titik, dan garis bawah.
        </p>
      </div>
      <SubmitButton pending={pending}>Simpan</SubmitButton>
    </form>
  )
}

function PasswordField({
  name,
  label,
  autoComplete,
  invalid,
}: {
  name: string
  label: string
  autoComplete: string
  invalid: boolean
}) {
  return (
    <div className="group/row flex items-center pl-4">
      <div className="flex flex-1 items-center border-b-[0.5px] border-separator pr-4 group-last/row:border-b-0">
        <Input
          name={name}
          type="password"
          variant="plain"
          placeholder={label}
          aria-label={label}
          autoComplete={autoComplete}
          aria-invalid={invalid}
        />
      </div>
    </div>
  )
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const { state, pending, onSubmit } = useFormAction(changePassword, { onSuccess: onDone })
  const errors = state.fieldErrors ?? {}

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div>
        <List>
          <PasswordField
            name="currentPassword"
            label="Password saat ini"
            autoComplete="current-password"
            invalid={!!errors.currentPassword}
          />
        </List>
        <FieldMessage errors={errors.currentPassword} />
      </div>
      <div>
        <List>
          <PasswordField
            name="newPassword"
            label="Password baru (min. 8 karakter)"
            autoComplete="new-password"
            invalid={!!errors.newPassword}
          />
          <PasswordField
            name="confirmPassword"
            label="Ulangi password baru"
            autoComplete="new-password"
            invalid={!!errors.confirmPassword}
          />
        </List>
        <FieldMessage errors={errors.newPassword} />
        <FieldMessage errors={errors.confirmPassword} />
        <p className="px-4 pt-1.5 text-footnote text-muted-foreground">
          Perangkat lain yang sedang masuk akan dikeluarkan.
        </p>
      </div>
      <SubmitButton pending={pending}>Ganti Password</SubmitButton>
    </form>
  )
}

function DeleteAccountForm() {
  const { state, pending, onSubmit } = useFormAction(deleteAccount)
  const errors = state.fieldErrors ?? {}

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <div>
        <List>
          <PasswordField
            name="password"
            label="Masukkan password untuk konfirmasi"
            autoComplete="current-password"
            invalid={!!errors.password}
          />
        </List>
        <FieldMessage errors={errors.password} />
      </div>
      <SubmitButton pending={pending} variant="destructive">
        Hapus Akun Permanen
      </SubmitButton>
    </form>
  )
}
