import { z } from "zod"

/** Same image rule as service categories: an uploaded image, an http(s) URL, or a /public path. */
const imageUrl = z
  .string()
  .trim()
  .max(400_000)
  .refine(
    (value) => value === "" || /^https?:\/\/\S+$/.test(value) || /^\/\S+$/.test(value) || value.startsWith("data:image/"),
    "Use an image file or an http(s) URL."
  )

export const packageCategorySchema = z.object({
  title: z.string().trim().min(2, "Enter a title.").max(60, "Keep the title under 60 characters."),
  description: z.string().trim().max(400, "Keep the description under 400 characters."),
  imageUrl,
})

export type PackageCategoryInput = z.input<typeof packageCategorySchema>
