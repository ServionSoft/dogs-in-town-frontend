import { ApiError, notFound, parseInput, request } from "@/lib/api/client"
import { beginAdmin, commitAdmin } from "@/lib/api/admin-save"
import { requireCapability } from "@/lib/api/guards"
import { getDb, type MockDb } from "@/lib/mock/db"
import type { Id, PackageCategory, PackageProduct } from "@/lib/types"
import { packageCategorySchema, type PackageCategoryInput } from "@/lib/validation/package-categories"

export type PackageCategoryRow = PackageCategory & { packageCount: number }

function sorted(categories: PackageCategory[]) {
  return [...categories].sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title))
}

/** Shop groups clients can see, in order. */
export function visiblePackageCategories(db: MockDb) {
  return sorted(db.packageCategories.filter((category) => !category.archived))
}

/** A package is on sale unless its group is archived. Packages with no group stay on sale. */
export function isPackageOnSale(db: MockDb, product: PackageProduct) {
  if (!product.packageCategoryId) return true
  const category = db.packageCategories.find((candidate) => candidate.id === product.packageCategoryId)
  return !category || !category.archived
}

export function assertPackageOnSale(db: MockDb, product: PackageProduct) {
  if (!isPackageOnSale(db, product)) throw new ApiError("PACKAGE_UNAVAILABLE", "This package is not on sale right now.")
}

/** Archived groups are only listed for admins. */
export function listPackageCategories(options?: { includeArchived?: boolean }) {
  return request((): PackageCategoryRow[] => {
    if (options?.includeArchived) requireCapability("catalogue.manage")
    const db = getDb()
    const list = options?.includeArchived ? sorted(db.packageCategories) : visiblePackageCategories(db)
    return list.map((category) => ({
      ...category,
      packageCount: db.packageProducts.filter((product) => product.packageCategoryId === category.id).length,
    }))
  })
}

function categoryOrThrow(db: MockDb, categoryId: Id) {
  return db.packageCategories.find((candidate) => candidate.id === categoryId) ?? notFound("Package category")
}

export function createPackageCategory(input: PackageCategoryInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(packageCategorySchema, input)
    const db = getDb()
    const category: PackageCategory = {
      id: `pkgcat-live-${Date.now()}`,
      title: data.title,
      description: data.description,
      imageUrl: data.imageUrl || null,
      sortOrder: Math.max(0, ...db.packageCategories.map((candidate) => candidate.sortOrder)) + 1,
      archived: false,
    }
    db.packageCategories.push(category)
    commitAdmin(session, "catalogue.update", "package_category", category.id, `Created package category ${category.title}.`)
    return { id: category.id }
  })
}

export function updatePackageCategory(categoryId: Id, input: PackageCategoryInput) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const data = parseInput(packageCategorySchema, input)
    const category = categoryOrThrow(getDb(), categoryId)
    category.title = data.title
    category.description = data.description
    category.imageUrl = data.imageUrl || null
    commitAdmin(session, "catalogue.update", "package_category", category.id, `Updated package category ${category.title}.`)
    return { id: category.id }
  })
}

/** Moves a group one place up or down; order numbers are rewritten as 1, 2, 3 … */
export function movePackageCategory(categoryId: Id, direction: "up" | "down") {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const db = getDb()
    const list = sorted(db.packageCategories)
    const index = list.findIndex((candidate) => candidate.id === categoryId)
    if (index < 0) notFound("Package category")
    const target = direction === "up" ? index - 1 : index + 1
    if (target >= 0 && target < list.length) [list[index], list[target]] = [list[target], list[index]]
    list.forEach((category, position) => {
      category.sortOrder = position + 1
    })
    const moved = list.find((candidate) => candidate.id === categoryId)
    commitAdmin(session, "catalogue.update", "package_category", categoryId, `Moved package category ${moved?.title ?? ""} ${direction}.`)
    return { id: categoryId }
  })
}

/** Archiving hides the group and its packages from the shop. Passes already sold keep working. */
export function setPackageCategoryArchived(categoryId: Id, archived: boolean) {
  return request(() => {
    const session = beginAdmin("catalogue.manage")
    const category = categoryOrThrow(getDb(), categoryId)
    category.archived = archived
    commitAdmin(
      session,
      "catalogue.update",
      "package_category",
      category.id,
      `${archived ? "Archived" : "Restored"} package category ${category.title}.`
    )
    return { id: category.id, archived }
  })
}
