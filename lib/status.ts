import type {
  ApprovalStatus,
  AuditAction,
  BookingStatus,
  IntegrationHealth,
  IntroStatus,
  MembershipStatus,
  PassStatus,
  PaymentStatus,
  SyncEventStatus,
} from "@/lib/types"

export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger" | "muted"

type StatusMeta = { label: string; tone: StatusTone }

export const BOOKING_STATUS: Record<BookingStatus, StatusMeta> = {
  requested: { label: "Requested", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "info" },
  checked_in: { label: "Checked in", tone: "neutral" },
  ready_for_pickup: { label: "Ready for pickup", tone: "success" },
  completed: { label: "Completed", tone: "muted" },
  cancelled: { label: "Cancelled", tone: "danger" },
  no_show: { label: "No-show", tone: "danger" },
}

export const PAYMENT_STATUS: Record<PaymentStatus, StatusMeta> = {
  succeeded: { label: "Paid", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  requires_action: { label: "Needs authentication", tone: "warning" },
  pending: { label: "Pending", tone: "info" },
  refunded: { label: "Refunded", tone: "muted" },
}

export const PASS_STATUS: Record<PassStatus, StatusMeta> = {
  active: { label: "Active", tone: "success" },
  expired: { label: "Expired", tone: "muted" },
  used_up: { label: "Used up", tone: "muted" },
}

export const MEMBERSHIP_STATUS: Record<MembershipStatus, StatusMeta> = {
  active: { label: "Active", tone: "success" },
  paused: { label: "Paused", tone: "info" },
  pause_requested: { label: "Pause requested", tone: "warning" },
  payment_failed: { label: "Payment failed", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "muted" },
}

export const APPROVAL_STATUS: Record<ApprovalStatus, StatusMeta> = {
  pending: { label: "Pending", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  declined: { label: "Declined", tone: "danger" },
}

export const INTRO_STATUS: Record<IntroStatus, StatusMeta> = {
  not_booked: { label: "Intro needed", tone: "warning" },
  booked: { label: "Intro booked", tone: "info" },
  passed: { label: "Intro passed", tone: "success" },
  not_suitable: { label: "Not suitable", tone: "danger" },
}

export const INTEGRATION_HEALTH: Record<IntegrationHealth, StatusMeta> = {
  healthy: { label: "Healthy", tone: "success" },
  degraded: { label: "Degraded", tone: "warning" },
  down: { label: "Down", tone: "danger" },
  not_connected: { label: "Not connected", tone: "muted" },
}

export const AUDIT_ACTION: Record<string, { label: string }> = {
  "login_on_behalf.start": { label: "Login on behalf started" },
  "login_on_behalf.end": { label: "Login on behalf ended" },
  "booking.confirm": { label: "Booking confirmed" },
  "booking.cancel": { label: "Booking cancelled" },
  "payment.charge_balance": { label: "Balance charged" },
  "payment.refund": { label: "Payment refunded" },
  "payment.custom_charge": { label: "Custom charge" },
  "wallet.adjust": { label: "Wallet adjusted" },
  "membership.pause_approve": { label: "Pause approved" },
  "membership.pause_decline": { label: "Pause declined" },
  "package.extension_approve": { label: "Extension approved" },
  "package.extension_decline": { label: "Extension declined" },
  "catalogue.update": { label: "Catalogue updated" },
  "user.role_change": { label: "Staff access changed" },
  "sync.retry": { label: "Sync retried" },
  "sync.resolve": { label: "Sync resolved" },
  "xero.mapping": { label: "Xero mapping updated" },
  "coupon.create": { label: "Coupon created" },
  "coupon.update": { label: "Coupon updated" },
  "coupon.toggle": { label: "Coupon turned on or off" },
  "auth.login": { label: "Signed in" },
  "auth.logout": { label: "Signed out" },
  "auth.register": { label: "Customer registered" },
  "auth.password_change": { label: "Password changed" },
  "auth.password_reset": { label: "Password reset" },
  "auth.verify_email": { label: "Email verified" },
  "auth.recover": { label: "Account recovered" },
  "auth.staff_invite_accept": { label: "Staff invite accepted" },
  "client.activate": { label: "Client activated" },
  "client.deactivate": { label: "Client deactivated" },
  "dog.intro_status": { label: "Intro status updated" },
  "dog.flag_add": { label: "Dog flag added" },
  "dog.flag_remove": { label: "Dog flag removed" },
  "file.document_delete": { label: "Document deleted" },
  "file.soft_delete": { label: "File soft-deleted" },
  "file.purge": { label: "File purged" },
  "settings.update": { label: "Settings updated" },
  "settings.logo": { label: "Logo updated" },
  "email.test": { label: "Test email sent" },
  "email.template_update": { label: "Email template updated" },
  "notification.retry": { label: "Notification retried" },
  "notification.bulk_retry": { label: "Failed notifications retried" },
  "security.session_revoke": { label: "Session revoked" },
  "security.unlock": { label: "Account unlocked" },
  "security.revoke_others": { label: "Other sessions revoked" },
  "job.run": { label: "Job run manually" },
  "roles.update": { label: "Role capabilities updated" },
  "roles.custom_create": { label: "Custom role created" },
  "staff.invite": { label: "Staff invited" },
  "staff.invite_resend": { label: "Staff invite resent" },
}

export type PackageCouponStatus = "active" | "off" | "expired" | "used_up"

export const PACKAGE_COUPON_STATUS: Record<PackageCouponStatus, StatusMeta> = {
  active: { label: "Active", tone: "success" },
  off: { label: "Turned off", tone: "muted" },
  expired: { label: "Expired", tone: "warning" },
  used_up: { label: "Used up", tone: "neutral" },
}

export const SYNC_EVENT_STATUS: Record<SyncEventStatus, StatusMeta> = {
  processed: { label: "Processed", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  retrying: { label: "Retrying", tone: "warning" },
  ignored_duplicate: { label: "Duplicate ignored", tone: "muted" },
  resolved: { label: "Resolved", tone: "info" },
}
