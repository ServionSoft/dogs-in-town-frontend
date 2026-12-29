import type { Metadata } from "next"
import { Fredoka, Geist, Geist_Mono } from "next/font/google"

import "./globals.css"
import { TrackingScripts } from "@/components/analytics/tracking"
import { SettingsLoader } from "@/components/platform/settings-loader"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

// Stand-in for the licensed BubbleGum display face used on the current portal.
const fontDisplay = Fredoka({
  subsets: ["latin"],
  variable: "--font-display",
})

export const metadata: Metadata = {
  title: {
    default: "Dogs in Town",
    template: "%s | Dogs in Town",
  },
  description: "Book grooming, playcare, adventures, boarding and more at Dogs in Town, Sydney.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en-AU"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, fontDisplay.variable, "font-sans", geist.variable)}
    >
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:ring-2 focus:ring-ring"
        >
          Skip to content
        </a>
        <TrackingScripts />
        <ThemeProvider defaultTheme="light">
          <TooltipProvider>
            <SettingsLoader>{children}</SettingsLoader>
            <Toaster position="top-center" />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
