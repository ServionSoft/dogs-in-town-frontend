export function purchaseSuccessPath(purchaseId: string, guestToken?: string | null) {
  return guestToken ? `/purchase/success/${purchaseId}?guest=${encodeURIComponent(guestToken)}` : `/purchase/success/${purchaseId}`
}
