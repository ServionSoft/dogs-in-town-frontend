import { ApiError, notFound, parseInput, request } from "@/lib/api/client"
import { effectiveClientId, requireSession } from "@/lib/api/guards"
import { findCredential, setCredential } from "@/lib/mock/credentials"
import { getDb } from "@/lib/mock/db"
import { changePasswordSchema, giftCardCodeSchema, profileSchema, type ChangePasswordInput, type ProfileInput } from "@/lib/validation/account"

function fail(code: string, message: string): never {
  throw new ApiError(code, message)
}

function myClient() {
  const clientId = effectiveClientId(requireSession())
  const client = getDb().clients.find((candidate) => candidate.id === clientId)
  if (!client) notFound("Account")
  return client
}

export function updateMyProfile(input: ProfileInput) {
  return request(() => {
    const data = parseInput(profileSchema, input)
    const db = getDb()
    if (!db.sites.some((site) => site.id === data.homeSiteId)) notFound("Location")
    const client = myClient()
    client.firstName = data.firstName
    client.lastName = data.lastName
    client.phone = data.phone
    client.address = { line1: data.line1, suburb: data.suburb, postcode: data.postcode, state: "NSW" }
    client.homeSiteId = data.homeSiteId
    client.emergencyContact = { name: data.emergencyName, phone: data.emergencyPhone }
    client.marketingConsent = data.marketingConsent
    return { id: client.id }
  })
}

export function changeMyPassword(input: ChangePasswordInput) {
  return request(() => {
    const data = parseInput(changePasswordSchema, input)
    const client = myClient()
    const credential = findCredential(client.email)
    if (!credential || credential.password === null) {
      fail("ACCOUNT_NOT_CLAIMED", "Claim your account before setting a password.")
    }
    if (credential.password !== data.currentPassword) fail("INVALID_CREDENTIALS", "The current password isn't right.")
    setCredential(client.email, { ...credential, password: data.password })
    return { updated: true }
  })
}

/** Loads a gift card into the signed-in client's wallet. The code works once. */
export function redeemGiftCard(code: string) {
  return request(() => {
    const client = myClient()
    const { code: entered } = parseInput(giftCardCodeSchema, { code })
    const card = getDb().giftCards.find((candidate) => candidate.code.toLowerCase() === entered.toLowerCase())
    if (!card || card.redeemedByClientId || card.balanceCents <= 0) {
      fail("GIFT_CARD_INVALID", "That code isn't valid.")
    }
    const amountCents = card.balanceCents
    card.balanceCents = 0
    card.redeemedByClientId = client.id
    getDb().walletEntries.push({
      id: `wallet-live-${Date.now()}`,
      clientId: client.id,
      type: "gift_card_loaded",
      amountCents,
      reason: `Gift card ${card.code} loaded`,
      bookingId: null,
      createdBy: client.id,
      createdAt: new Date().toISOString(),
    })
    return { amountCents, code: card.code }
  })
}
