import type { Metadata } from "next"

import { logout } from "@/actions/auth"
import { List, ListItem } from "@/components/app/list"
import { PageHeader } from "@/components/app/page-header"
import { Section } from "@/components/app/section"
import { ThemeSwitcher } from "@/components/app/theme-switcher"
import { UserAvatar } from "@/components/app/user-avatar"
import { requireUser } from "@/lib/auth/session"

export const metadata: Metadata = { title: "Profil" }

const MENU = [
  { href: "/dompet", label: "Dompet" },
  { href: "/kategori", label: "Kategori" },
  { href: "/rencana?tab=tabungan", label: "Target Tabungan" },
]

export default async function ProfilePage() {
  const user = await requireUser()

  return (
    <>
      <PageHeader title="Profil" backHref="/" />
      <main className="flex flex-col gap-8 px-4 pb-24">
        <section className="flex flex-col items-center gap-3 pt-2 text-center">
          <UserAvatar name={user.name} size="xl" />
          <div>
            <p className="text-title-2 font-bold">{user.name}</p>
            <p className="text-subhead text-muted-foreground">{user.email}</p>
          </div>
        </section>

        <Section title="Kelola">
          <List>
            {MENU.map(({ href, label }) => (
              <ListItem key={href} href={href} title={label} />
            ))}
          </List>
        </Section>

        <Section title="Tampilan" footer="Otomatis mengikuti pengaturan perangkat.">
          <ThemeSwitcher />
        </Section>

        <form action={logout}>
          <List>
            <ListItem
              pressable
              type="submit"
              title="Keluar"
              destructive
              chevron={false}
            />
          </List>
        </form>
      </main>
    </>
  )
}
