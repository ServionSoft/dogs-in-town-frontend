import type { AddOn } from "@/lib/types"

export type AddOnOption = AddOn & { unavailableReason: string | null }
