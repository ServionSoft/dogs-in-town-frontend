import { z } from "zod"

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."))

const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128, "Use at most 128 characters.")

const code = z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code.")

/** Australian mobile, spaces allowed: 04xx xxx xxx or +61 4xx xxx xxx. */
const mobile = z
  .string()
  .trim()
  .transform((value) => value.replace(/\s+/g, ""))
  .pipe(z.string().regex(/^(?:\+?61|0)4\d{8}$/, "Enter an Australian mobile number."))

const name = (label: string) =>
  z.string().trim().min(1, `Enter your ${label}.`).max(60, `${label} is too long.`)

function passwordsMatch(value: { password: string; confirmPassword: string }) {
  return value.password === value.confirmPassword
}

const confirmMismatch = { message: "Passwords don't match.", path: ["confirmPassword"] }

export const passwordSignInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
})

export const emailOnlySchema = z.object({ email })

export const verifyCodeSchema = z.object({ email, code })

export const registerSchema = z
  .object({
    firstName: name("first name"),
    lastName: name("last name"),
    email,
    phone: mobile,
    homeSiteId: z.string().min(1, "Choose your usual location."),
    password,
    confirmPassword: z.string(),
  })
  .refine(passwordsMatch, confirmMismatch)

export const setPasswordWithCodeSchema = z
  .object({
    email,
    code,
    password,
    confirmPassword: z.string(),
  })
  .refine(passwordsMatch, confirmMismatch)

export type PasswordSignInInput = z.input<typeof passwordSignInSchema>
export type EmailOnlyInput = z.input<typeof emailOnlySchema>
export type VerifyCodeInput = z.input<typeof verifyCodeSchema>
export type RegisterInput = z.input<typeof registerSchema>
export type SetPasswordWithCodeInput = z.input<typeof setPasswordWithCodeSchema>
