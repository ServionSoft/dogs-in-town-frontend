import type { StaffUser } from "@/lib/types"

const ALL_SITES = ["alexandria", "marrickville", "paddington", "edgecliff", "zetland"]

export const STAFF_USERS: StaffUser[] = [
  { id: "staff-shop-alexandria", name: "Alexandria Shop", email: "alexandria@mock.dogsintown.test", role: "front_desk", siteIds: ["alexandria"], isSharedShopLogin: true, active: true },
  { id: "staff-shop-marrickville", name: "Marrickville Shop", email: "marrickville@mock.dogsintown.test", role: "front_desk", siteIds: ["marrickville"], isSharedShopLogin: true, active: true },
  { id: "staff-shop-paddington", name: "Paddington Shop", email: "paddington@mock.dogsintown.test", role: "front_desk", siteIds: ["paddington"], isSharedShopLogin: true, active: true },
  { id: "staff-shop-edgecliff", name: "Edgecliff Shop", email: "edgecliff@mock.dogsintown.test", role: "front_desk", siteIds: ["edgecliff"], isSharedShopLogin: true, active: true },
  { id: "staff-shop-zetland", name: "Zetland Shop", email: "zetland@mock.dogsintown.test", role: "front_desk", siteIds: ["zetland"], isSharedShopLogin: true, active: true },
  { id: "staff-groomer-mia", name: "Mia Torres", email: "mia@mock.dogsintown.test", role: "groomer", siteIds: ["alexandria", "zetland"], isSharedShopLogin: false, active: true },
  { id: "staff-groomer-josh", name: "Josh Nguyen", email: "josh@mock.dogsintown.test", role: "groomer", siteIds: ["marrickville", "paddington", "edgecliff"], isSharedShopLogin: false, active: true },
  { id: "staff-driver-sam", name: "Sam Patel", email: "sam@mock.dogsintown.test", role: "driver", siteIds: ["alexandria", "marrickville", "zetland"], isSharedShopLogin: false, active: true },
  { id: "staff-lead-olivia", name: "Olivia Chen", email: "olivia@mock.dogsintown.test", role: "manager", siteIds: ["alexandria", "zetland"], isSharedShopLogin: false, active: true },
  { id: "staff-lead-ben", name: "Ben Walsh", email: "ben@mock.dogsintown.test", role: "manager", siteIds: ["paddington", "edgecliff"], isSharedShopLogin: false, active: true },
  { id: "staff-gm-gabi", name: "Gabi (GM)", email: "gabi@mock.dogsintown.test", role: "manager", siteIds: ALL_SITES, isSharedShopLogin: false, active: true },
  { id: "staff-admin-founder", name: "Founder Admin", email: "admin@mock.dogsintown.test", role: "admin", siteIds: ALL_SITES, isSharedShopLogin: false, active: true },
]
