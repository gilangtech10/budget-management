"use client"

import { useState } from "react"

import { deleteCategory, saveCategory } from "@/actions/categories"
import { CategoryIcon } from "@/components/app/category-icon"
import { ConfirmDelete } from "@/components/app/confirm-delete"
import { FieldMessage, SubmitButton } from "@/components/app/form-bits"
import { FormDrawer } from "@/components/app/form-drawer"
import { List, ListItem } from "@/components/app/list"
import { ColorPicker, IconPicker } from "@/components/app/pickers"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Category, CategoryType } from "@/db/schema"
import { useFormAction } from "@/hooks/use-form-action"

export function CategoryManager({
  categories,
  type,
}: {
  categories: Category[]
  type: CategoryType
}) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)

  function openDrawer(category: Category | null) {
    setEditing(category)
    setOpen(true)
  }

  return (
    <>
      <div className="flex flex-col gap-6">
        {categories.length > 0 && (
          <List>
            {categories.map((c) => (
              <ListItem
                key={c.id}
                onClick={() => openDrawer(c)}
                leading={<CategoryIcon icon={c.icon} color={c.color} size="sm" />}
                title={c.name}
                chevron
              />
            ))}
          </List>
        )}
        <Button variant="outline" size="lg" onClick={() => openDrawer(null)}>
          + Tambah Kategori
        </Button>
      </div>

      <FormDrawer
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Kategori" : "Kategori Baru"}
      >
        <CategoryForm
          key={editing?.id ?? "new"}
          category={editing}
          type={type}
          onDone={() => setOpen(false)}
        />
      </FormDrawer>
    </>
  )
}

function CategoryForm({
  category,
  type,
  onDone,
}: {
  category: Category | null
  type: CategoryType
  onDone: () => void
}) {
  const action = saveCategory.bind(null, category?.id ?? null)
  const { state, pending, onSubmit } = useFormAction(action, { onSuccess: onDone })
  const errors = state.fieldErrors ?? {}
  const [icon, setIcon] = useState(category?.icon ?? "ellipsis")
  const [color, setColor] = useState(category?.color ?? "#007aff")

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="type" value={category?.type ?? type} />

      {/* Pratinjau + nama, seperti editor daftar di Reminders. */}
      <div>
        <List className="flex flex-col items-center gap-4 p-5">
          <CategoryIcon
            icon={icon}
            color={color}
            tone="color"
            size="lg"
            className="size-20 rounded-[1.4rem] [&_svg]:size-10"
          />
          <Input
            id="category-name"
            name="name"
            aria-label="Nama kategori"
            placeholder="Nama kategori"
            defaultValue={category?.name}
            maxLength={40}
            aria-invalid={!!errors.name}
            className="text-center text-title-3 font-semibold"
          />
        </List>
        <FieldMessage errors={errors.name} />
      </div>

      <List>
        <ColorPicker name="color" value={color} onChange={setColor} />
      </List>

      <List>
        <IconPicker name="icon" value={icon} color={color} onChange={setIcon} />
      </List>

      <div className="flex flex-col gap-3">
        <SubmitButton pending={pending}>Simpan</SubmitButton>
        {category && (
          <ConfirmDelete
            title={`Hapus kategori ${category.name}?`}
            description="Transaksi dengan kategori ini tetap tersimpan sebagai 'Tanpa kategori', dan anggarannya akan dihapus."
            onDelete={() => deleteCategory(category.id)}
            onDone={onDone}
            label="Hapus Kategori"
          />
        )}
      </div>
    </form>
  )
}
