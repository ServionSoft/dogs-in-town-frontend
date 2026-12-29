import type { ApiResponse } from "@/lib/types"

import { ApiError } from "@/lib/api/client"

const TIMEOUT_MS = 20_000
let csrfTokenMemory: string | null = null

function apiBase() {
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000"
}

function readCookie(name: string) {
  if (typeof document === "undefined") return null
  for (const part of document.cookie.split(";")) {
    const [key, ...rest] = part.trim().split("=")
    if (key === name) return decodeURIComponent(rest.join("="))
  }
  return null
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

async function ensureCsrfToken() {
  if (csrfTokenMemory) return csrfTokenMemory
  const existing = readCookie("dit.csrf")
  if (existing) {
    csrfTokenMemory = existing
    return existing
  }
  const response = await fetch(`${apiBase()}/api/v1/auth/csrf`, { credentials: "include" })
  const body = await parseBody<{ csrfToken: string }>(response)
  if (!body.success) throw new ApiError(body.error.code, body.error.message)
  csrfTokenMemory = body.data.csrfToken
  return body.data.csrfToken
}

async function refreshAccessToken() {
  const csrf = await ensureCsrfToken()
  const response = await fetch(`${apiBase()}/api/v1/auth/refresh`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
    body: JSON.stringify({}),
  })
  const body = await parseBody<{ refreshed: boolean }>(response)
  return body.success
}

export async function apiRequest<T>(path: string, init: RequestInit = {}, retry = true, timeoutMs = TIMEOUT_MS): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json")
  }
  const method = (init.method ?? "GET").toUpperCase()
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers.set("X-CSRF-Token", await ensureCsrfToken())
  }
  const impersonate = typeof window !== "undefined" ? window.localStorage.getItem("dit.impersonate") : null
  const activeSite = typeof window !== "undefined" ? window.localStorage.getItem("dit.activeSite") : null
  if (impersonate) headers.set("X-Impersonate-Client-Id", impersonate)
  if (activeSite) headers.set("X-Active-Site-Id", activeSite)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(`${apiBase()}${path}`, { ...init, headers, credentials: "include", signal: controller.signal })
    const skipRefresh = /^\/api\/v1\/auth\/(login|register|refresh|email-code|password-reset|claim)/.test(path)
    if (response.status === 401 && retry && !skipRefresh) {
      const refreshed = await refreshAccessToken()
      if (refreshed) return apiRequest<T>(path, init, false, timeoutMs)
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
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("TIMEOUT", "The service took too long to respond. Please try again.")
    }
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
