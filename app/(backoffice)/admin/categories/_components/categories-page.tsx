"use client"

import { useState } from "react"
import { toast } from "sonner"

import { AdminSection } from "@/components/backoffice/admin-section"
import { LabelledField, SwitchField } from "@/components/backoffice/labelled-field"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "@/hooks/use-api"
import { updateCategoryContent } from "@/lib/api/admin-services"
import { errorMessage } from "@/lib/api/errors"
import { listCategories } from "@/lib/api/catalogue"
import type { ServiceCategory } from "@/lib/types"

export function CategoriesPage() {
  const categories = useApi("admin-categories", () => listCategories({ includeHidden: true }))
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Categories" description="Order, image, copy and whether the service appears in the public catalogue and wizard." />
      <QueryState data={categories.data} loading={categories.loading} error={categories.error} onRetry={categories.reload}>
        {(rows) => (
          <div className="flex flex-col gap-4">
            {rows.map((category) => (
              <CategoryEditor key={category.id} category={category} />
            ))}
          </div>
        )}
      </QueryState>
    </div>
  )
}

function CategoryEditor({ category }: { category: ServiceCategory }) {
  const [name, setName] = useState(category.name)
  const [shortDescription, setShortDescription] = useState(category.shortDescription)
  const [detailsText, setDetailsText] = useState(category.details.join("\n"))
  const [sortOrder, setSortOrder] = useState(String(category.sortOrder))
  const [visible, setVisible] = useState(category.visible)
  const [imageUrl, setImageUrl] = useState(category.imageUrl ?? "")
  const [pending, setPending] = useState(false)

  async function save() {
    setPending(true)
    try {
      await updateCategoryContent(category.id, {
        name,
        shortDescription,
        detailsText,
        sortOrder: Number(sortOrder),
        visible,
        imageUrl,
      })
      toast.success("Category saved")
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setPending(false)
    }
  }

  const id = (field: string) => `${category.id}-${field}`

  function upload(file: File | undefined) {
    if (!file) return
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

  return (
    <AdminSection
      title={category.name}
      description={visible ? "Shown in the catalogue and booking wizard." : "Hidden from clients."}
      action={<SwitchField id={id("visible")} label="Visible" checked={visible} onCheckedChange={setVisible} />}
      footer={
        <Button disabled={pending} onClick={() => void save()}>
          Save category
        </Button>
      }
    >
      <div className="grid gap-6 md:grid-cols-[14rem_1fr]">
        <div className="flex flex-col gap-3">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin-supplied image URLs are not in the image allow-list
            <img src={imageUrl} alt="" className="aspect-[4/3] w-full rounded-lg object-cover ring-1 ring-foreground/10" />
          ) : (
            <div className="flex aspect-[4/3] w-full items-center justify-center rounded-lg bg-muted text-sm text-muted-foreground">
              No image
            </div>
          )}
          <LabelledField id={id("image")} label="Image URL">
            <Input id={id("image")} value={imageUrl} placeholder="https://" onChange={(event) => setImageUrl(event.target.value)} />
          </LabelledField>
          <LabelledField id={id("upload")} label="Or upload" description="Under 200 KB.">
            <Input id={id("upload")} type="file" accept="image/*" onChange={(event) => upload(event.target.files?.[0])} />
          </LabelledField>
        </div>
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            <LabelledField id={id("name")} label="Name">
              <Input id={id("name")} value={name} onChange={(event) => setName(event.target.value)} />
            </LabelledField>
            <LabelledField id={id("order")} label="Sort order">
              <Input id={id("order")} inputMode="numeric" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} />
            </LabelledField>
          </div>
          <LabelledField id={id("description")} label="Short description">
            <Textarea id={id("description")} value={shortDescription} onChange={(event) => setShortDescription(event.target.value)} rows={2} />
          </LabelledField>
          <LabelledField id={id("details")} label="What's included" description="One point per line.">
            <Textarea id={id("details")} value={detailsText} onChange={(event) => setDetailsText(event.target.value)} rows={5} />
          </LabelledField>
        </div>
      </div>
    </AdminSection>
  )
}
