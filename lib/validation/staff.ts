import { z } from "zod"

export const staffDaySchema = z.object({
  date: z.iso.date(),
})

export const staffRangeSchema = z
  .object({
    from: z.iso.date(),
    to: z.iso.date(),
    categoryId: z.string().trim().min(1).optional(),
  })
  .refine((value) => value.to >= value.from, { message: "The end date is before the start date." })

export const staffExtraSchema = z.object({
  extraId: z.string().trim().min(1, "Choose an extra."),
})
