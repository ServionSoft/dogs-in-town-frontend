"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { FormTextField } from "@/components/forms/form-text-field"
import { Money } from "@/components/shared/money"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { useApi } from "@/hooks/use-api"
import { redeemGiftCard } from "@/lib/api/account-actions"
import { getMyAccount } from "@/lib/api/clients"
import { getWallet } from "@/lib/api/commerce"
import { errorMessage } from "@/lib/api/errors"
import { formatDateTime } from "@/lib/format"
import { giftCardCodeSchema, type GiftCardCodeInput } from "@/lib/validation/account"

const ENTRY_LABELS: Record<string, string> = {
  credit_issued: "Credit",
  migrated_credit: "Credit",
  gift_card_loaded: "Gift card",
  redeemed: "Used",
  adjustment: "Adjustment",
  refund_to_wallet: "Refund",
}

export function WalletPage() {
  const account = useApi("my-account", getMyAccount)
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Wallet" description="Credit and gift cards you can spend at checkout." />
      <QueryState data={account.data} loading={account.loading} error={account.error} onRetry={account.reload}>
        {(me) => <WalletBody clientId={me.client.id} />}
      </QueryState>
    </div>
  )
}

function WalletBody({ clientId }: { clientId: string }) {
  const wallet = useApi(`wallet:${clientId}`, () => getWallet(clientId))
  const form = useForm<GiftCardCodeInput>({ resolver: zodResolver(giftCardCodeSchema), defaultValues: { code: "" } })
  const pending = form.formState.isSubmitting

  async function redeem(values: GiftCardCodeInput) {
    try {
      const result = await redeemGiftCard(values.code)
      toast.success(`${result.code} added to your wallet`)
      form.reset()
      wallet.reload()
    } catch (error) {
      form.setError("code", { message: errorMessage(error) })
    }
  }

  return (
    <QueryState data={wallet.data} loading={wallet.loading} error={wallet.error} onRetry={wallet.reload}>
      {(data) => (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Balance</CardTitle>
              <CardDescription className="text-2xl font-semibold text-foreground">
                <Money cents={data.balanceCents} />
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={form.handleSubmit(redeem)} noValidate className="flex items-start gap-2">
                <div className="flex-1">
                  <FormTextField control={form.control} name="code" label="Gift card code" autoComplete="off" />
                </div>
                <Button type="submit" variant="outline" className="mt-6" disabled={pending}>
                  {pending ? <Spinner data-icon="inline-start" /> : null}
                  Redeem
                </Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Ledger</CardTitle>
            </CardHeader>
            <CardContent>
              {data.entries.length === 0 ? (
                <p className="text-sm text-muted-foreground">No wallet activity yet.</p>
              ) : (
                <ul className="flex flex-col divide-y text-sm">
                  {data.entries.map((entry) => (
                    <li key={entry.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="flex flex-col">
                        <span>{ENTRY_LABELS[entry.type] ?? entry.type}</span>
                        <span className="text-muted-foreground">
                          {entry.reason} · {formatDateTime(entry.createdAt)}
                        </span>
                      </span>
                      <Money cents={entry.amountCents} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </QueryState>
  )
}
