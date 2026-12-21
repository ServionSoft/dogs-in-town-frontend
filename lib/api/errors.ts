import { ApiError } from "@/lib/api/client"

const FALLBACK_MESSAGE = "Something went wrong. Please try again."

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : FALLBACK_MESSAGE
}

export function errorCode(error: unknown) {
  return error instanceof ApiError ? error.code : "UNKNOWN"
}
