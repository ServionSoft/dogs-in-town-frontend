import type { ApiResponse } from "@/lib/types"

import { ApiError } from "@/lib/api/client"
import { readTokens, writeTokens } from "@/lib/session"

const TIMEOUT_MS = 20_000

function apiBase() {
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000"
}

async function parseBody<T>(response: Response): Promise<ApiResponse<T>> {
  try {
    return (await response.json()) as ApiResponse<T>
  } catch {
    return {
      success: false,
      error: { code: "NETWORK_ERROR", message: "The service returned an unreadable response." },
    }
  }
}

async function refreshAccessToken() {
  const tokens = readTokens()
  const response = await fetch(`${apiBase()}/api/v1/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: tokens?.refreshToken ?? "" }),
  })
  const body = await parseBody<{ accessToken: string; refreshToken: string }>(response)
  if (!body.success) {
    writeTokens(null)
    return null
  }
  writeTokens(body.data)
  return body.data.accessToken
}

export async function apiRequest<T>(path: string, init: RequestInit = {}, retry = true, timeoutMs = TIMEOUT_MS): Promise<T> {
  const tokens = readTokens()
  const headers = new Headers(init.headers)
  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json")
  }
  if (tokens?.accessToken) headers.set("Authorization", `Bearer ${tokens.accessToken}`)
  const impersonate = typeof window !== "undefined" ? window.localStorage.getItem("dit.impersonate") : null
  const activeSite = typeof window !== "undefined" ? window.localStorage.getItem("dit.activeSite") : null
  if (impersonate) headers.set("X-Impersonate-Client-Id", impersonate)
  if (activeSite) headers.set("X-Active-Site-Id", activeSite)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(`${apiBase()}${path}`, { ...init, headers, credentials: "include", signal: controller.signal })
    if (response.status === 401 && retry) {
      const next = await refreshAccessToken()
      if (next) return apiRequest<T>(path, init, false, timeoutMs)
    }
    if (response.headers.get("content-type")?.includes("text/csv")) {
      if (!response.ok) throw new ApiError("EXPORT_FAILED", "The export could not be created.")
      return (await response.text()) as T
    }
    const body = await parseBody<T>(response)
    if (!body.success) throw new ApiError(body.error.code, body.error.message)
    return body.data
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError("NETWORK_ERROR", "The service is temporarily unavailable. Please try again.")
  } finally {
    clearTimeout(timer)
  }
}

export function apiGet<T>(path: string) {
  return apiRequest<T>(path)
}

export function apiSend<T>(path: string, method: string, body?: unknown) {
  return apiRequest<T>(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export function apiUpload<T>(path: string, file: File, extra?: Record<string, string>) {
  const body = new FormData()
  body.append("file", file)
  if (extra) {
    for (const [key, value] of Object.entries(extra)) body.append(key, value)
  }
  return apiRequest<T>(path, { method: "POST", body })
}
