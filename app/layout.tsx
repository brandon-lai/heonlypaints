import type { Metadata, Viewport } from "next"
import { Bodoni_Moda } from "next/font/google"

import "./globals.css"
import { Toaster } from "@/components/ui/sonner"
import { SITE_NAME } from "@/lib/constants"
import { HEX } from "@/lib/design"

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-bodoni",
  display: "swap",
})

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: "Ask Claude anything", template: `%s · ${SITE_NAME}` },
  description: "Ask Claude anything. Claude Monet will paint you something instead.",
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = { themeColor: HEX.paper }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={bodoni.variable}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  )
}
