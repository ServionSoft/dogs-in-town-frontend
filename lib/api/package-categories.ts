import { apiGet, apiSend } from "@/lib/api/http"
import type { Id, PackageCategory } from "@/lib/types"
import type { PackageCategoryInput } from "@/lib/validation/package-categories"

export type PackageCategoryRow = PackageCategory & { packageCount: number }

export function listPackageCategories(options?: { includeArchived?: boolean }) {
  const query = options?.includeArchived ? "?includeArchived=true" : ""
  return apiGet<PackageCategoryRow[]>(`/api/v1/admin/package-categories${query}`)
}

export function createPackageCategory(input: PackageCategoryInput) {
  return apiSend<{ id: Id }>("/api/v1/admin/package-categories", "POST", input)
}

export function updatePackageCategory(categoryId: Id, input: PackageCategoryInput) {
  return apiSend<{ id: Id }>(`/api/v1/admin/package-categories/${categoryId}`, "PATCH", input)
}

export function movePackageCategory(categoryId: Id, direction: "up" | "down") {
  return apiSend<{ id: Id }>(`/api/v1/admin/package-categories/${categoryId}/move`, "POST", { direction })
}

export function setPackageCategoryArchived(categoryId: Id, archived: boolean) {
  return apiSend<{ id: Id; archived: boolean }>(`/api/v1/admin/package-categories/${categoryId}/archive`, "POST", { archived })
}
