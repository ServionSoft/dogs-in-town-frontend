import type { z } from "zod"

import type { ApiResponse, Paginated } from "@/lib/types"

export class ApiError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = "ApiError"
    this.code = code
  }
}

export type MockSettings = {
  latencyMs: number
  simulateFailures: boolean
  /** OD-08: managers can open reports for every site. Front desk ignores this. */
  managerReportsAllSites: boolean
}

const SETTINGS_KEY = "dit.mock.settings"
const DEFAULT_SETTINGS: MockSettings = { latencyMs: 350, simulateFailures: false, managerReportsAllSites: false }

export function getMockSettings(): MockSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS
  const stored = window.localStorage.getItem(SETTINGS_KEY)
  if (!stored) return DEFAULT_SETTINGS
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(stored) as Partial<MockSettings>) }
  } catch {
    window.localStorage.removeItem(SETTINGS_KEY)
    return DEFAULT_SETTINGS
  }
}

export function setMockSettings(settings: MockSettings) {
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Stand-in for the HTTP transport. Replace this function with a fetch call to
 * the backend; services keep calling `request` unchanged.
 */
async function mockTransport<T>(handler: () => T): Promise<ApiResponse<T>> {
  const settings = getMockSettings()
  await wait(settings.latencyMs)
  if (settings.simulateFailures) {
    return {
      success: false,
      error: {
        code: "SIMULATED_FAILURE",
        message: "The service is temporarily unavailable. Please try again.",
      },
    }
  }
  try {
    return { success: true, data: structuredClone(handler()) }
  } catch (error) {
    if (error instanceof ApiError) {
      return { success: false, error: { code: error.code, message: error.message } }
    }
    throw error
  }
}

export async function request<T>(handler: () => T): Promise<T> {
  const response = await mockTransport(handler)
  if (!response.success) {
    throw new ApiError(response.error.code, response.error.message)
  }
  return response.data
}

export function paginate<T>(items: T[], page = 1, pageSize = 20): Paginated<T> {
  const safePage = Math.max(1, page)
  const start = (safePage - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    page: safePage,
    pageSize,
    total: items.length,
  }
}

/** Server-side re-validation of client input, mirroring what the backend will do. */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input)
  if (!result.success) {
    throw new ApiError("VALIDATION_ERROR", result.error.issues[0]?.message ?? "Invalid input.")
  }
  return result.data
}

export function notFound(entity: string): never {
  throw new ApiError("NOT_FOUND", `${entity} not found.`)
}

export function forbidden(): never {
  throw new ApiError("FORBIDDEN", "You do not have permission to do that.")
}
