"use client"

import { ArrowDownIcon, ArrowUpIcon, PlusIcon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField } from "@/components/backoffice/labelled-field"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "@/hooks/use-api"
import { errorMessage } from "@/lib/api/errors"
import {
  createPackageCategory,
  listPackageCategories,
  movePackageCategory,
  setPackageCategoryArchived,
  updatePackageCategory,
  type PackageCategoryRow,
} from "@/lib/api/package-categories"

export function PackageCategoriesPage() {
  const categories = useApi("admin-package-category-list", () => listPackageCategories({ includeArchived: true }))
  const [adding, setAdding] = useState(false)

  async function move(categoryId: string, direction: "up" | "down") {
    try {
      await movePackageCategory(categoryId, direction)
      categories.reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Package categories"
        description="The groups on the public Packages page, like Playcare and Adventures. Choose each package's category on the Packages screen."
        actions={
          adding ? null : (
            <Button onClick={() => setAdding(true)}>
              <PlusIcon data-icon="inline-start" />
              New category
            </Button>
          )
        }
      />
      {adding ? (
        <CategoryEditor
          category={null}
          onCancel={() => setAdding(false)}
          onSaved={() => {
            setAdding(false)
            categories.reload()
          }}
        />
      ) : null}
      <QueryState data={categories.data} loading={categories.loading} error={categories.error} onRetry={categories.reload}>
        {(rows) =>
          rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No package categories yet.</p>
          ) : (
            <div className="flex flex-col gap-4">
              {rows.map((category, index) => (
                <CategoryEditor
                  key={`${category.id}-${category.sortOrder}-${category.archived}`}
                  category={category}
                  isFirst={index === 0}
                  isLast={index === rows.length - 1}
                  onMove={(direction) => void move(category.id, direction)}
                  onSaved={categories.reload}
                />
              ))}
            </div>
          )
        }
      </QueryState>
    </div>
  )
}

type CategoryEditorProps = {
  category: PackageCategoryRow | null
  isFirst?: boolean
  isLast?: boolean
  onMove?: (direction: "up" | "down") => void
  onCancel?: () => void
  onSaved: () => void
}

function CategoryEditor({ category, isFirst, isLast, onMove, onCancel, onSaved }: CategoryEditorProps) {
  const [title, setTitle] = useState(category?.title ?? "")
  const [description, setDescription] = useState(category?.description ?? "")
  const [imageUrl, setImageUrl] = useState(category?.imageUrl ?? "")
  const [pending, setPending] = useState(false)
  const id = (field: string) => `${category?.id ?? "new"}-${field}`

  async function save() {
    setPending(true)
    try {
      if (category) await updatePackageCategory(category.id, { title, description, imageUrl })
      else await createPackageCategory({ title, description, imageUrl })
      toast.success(category ? "Category saved" : "Category created")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  async function setArchived(archived: boolean) {
    if (!category) return
    try {
      await setPackageCategoryArchived(category.id, archived)
      toast.success(archived ? "Category archived" : "Category restored")
      onSaved()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  function upload(file: File | undefined) {
    if (!file) return
    if (!/^image\/(jpeg|png|gif|bmp|webp)$/.test(file.type)) {
      toast.error("Use a JPG, PNG, GIF, BMP or WebP image.")
      return
    }
    if (file.size > 200_000) {
      toast.error("Use an image under 200 KB.")
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") setImageUrl(reader.result)
    }
    reader.readAsDataURL(file)
  }

  const summary = category
    ? `${category.packageCount} package${category.packageCount === 1 ? "" : "s"} · ${category.archived ? "Hidden from the shop. Its packages cannot be bought." : "Shown on the Packages page."}`
    : "Add a title, a short description and an image."

  return (
    <AdminSection
      title={category ? category.title : "New category"}
      description={summary}
      action={
        category ? (
          <div className="flex items-center gap-1">
            {category.archived ? <Badge variant="outline">Archived</Badge> : null}
            <Button size="icon-sm" variant="ghost" disabled={isFirst} onClick={() => onMove?.("up")} aria-label="Move up">
              <ArrowUpIcon />
            </Button>
            <Button size="icon-sm" variant="ghost" disabled={isLast} onClick={() => onMove?.("down")} aria-label="Move down">
              <ArrowDownIcon />
            </Button>
          </div>
        ) : null
      }
      footer={
        <>
          {category ? (
            category.archived ? (
              <Button variant="outline" onClick={() => void setArchived(false)}>
                Restore
              </Button>
            ) : (
              <ConfirmDialog
                trigger={<Button variant="outline">Archive</Button>}
                title={`Archive ${category.title}?`}
                description="The category and its packages are hidden from the shop and cannot be bought. Passes clients already own keep working. You can restore it later."
                confirmLabel="Archive"
                destructive
                onConfirm={() => setArchived(true)}
              />
            )
          ) : (
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button disabled={pending} onClick={() => void save()}>
            {category ? "Save category" : "Create category"}
          </Button>
        </>
      }
    >
      <div className="grid gap-6 md:grid-cols-[14rem_1fr]">
        <div className="flex flex-col gap-3">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin-supplied image URLs are not in the image allow-list
            <img src={imageUrl} alt="" className="aspect-[3/1] w-full rounded-lg object-cover ring-1 ring-foreground/10" />
          ) : (
            <div className="flex aspect-[3/1] w-full items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground">
              No image
            </div>
          )}
          <LabelledField id={id("image")} label="Image URL">
            <Input id={id("image")} value={imageUrl} placeholder="https://" onChange={(event) => setImageUrl(event.target.value)} />
          </LabelledField>
          <LabelledField id={id("upload")} label="Or upload" description="JPG, PNG, GIF, BMP or WebP, under 200 KB.">
            <Input id={id("upload")} type="file" accept="image/jpeg,image/png,image/gif,image/bmp,image/webp" onChange={(event) => upload(event.target.files?.[0])} />
          </LabelledField>
        </div>
        <div className="flex flex-col gap-4">
          <LabelledField id={id("title")} label="Title">
            <Input id={id("title")} value={title} onChange={(event) => setTitle(event.target.value)} />
          </LabelledField>
          <LabelledField id={id("description")} label="Description" description="Shown under the title on the Packages page.">
            <Textarea id={id("description")} value={description} onChange={(event) => setDescription(event.target.value)} rows={3} />
          </LabelledField>
        </div>
      </div>
    </AdminSection>
  )
}
