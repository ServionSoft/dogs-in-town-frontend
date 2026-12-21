import Link from "next/link"

import { EmailCodeForm } from "@/app/(auth)/login/_components/email-code-form"
import { PasswordForm } from "@/app/(auth)/login/_components/password-form"
import { AuthCard } from "@/components/auth/auth-card"
import { DemoHint } from "@/components/auth/demo-hint"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { withNext } from "@/lib/navigation"

type LoginFormProps = { nextPath: string | null; initialEmail: string }

export function LoginForm({ nextPath, initialEmail }: LoginFormProps) {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <AuthCard
        title="Sign in"
        description="Manage bookings, dogs, packages and memberships."
        footer={
          <>
            <span>
              New to Dogs in Town?{" "}
              <Link href={withNext("/register", nextPath)} className="font-medium text-foreground underline-offset-3 hover:underline">
                Create an account
              </Link>
            </span>
            <span>
              Been to us before but never booked online?{" "}
              <Link href="/claim" className="font-medium text-foreground underline-offset-3 hover:underline">
                Claim your account
              </Link>
            </span>
          </>
        }
      >
        <Tabs defaultValue="password" className="gap-4">
          <TabsList className="w-full">
            <TabsTrigger value="password">Password</TabsTrigger>
            <TabsTrigger value="code">Email me a code</TabsTrigger>
          </TabsList>
          <TabsContent value="password">
            <PasswordForm nextPath={nextPath} initialEmail={initialEmail} />
          </TabsContent>
          <TabsContent value="code">
            <EmailCodeForm nextPath={nextPath} initialEmail={initialEmail} />
          </TabsContent>
        </Tabs>
      </AuthCard>
      <DemoHint />
    </div>
  )
}
