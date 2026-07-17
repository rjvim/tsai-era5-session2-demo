import type { Metadata } from "next"
import type { ReactNode } from "react"

import "@/index.css"
import { ThemeProvider } from "@/components/theme-provider"

const title = "Shared BPE Tokenizer — Faithful Roundtrip Verified, Score 4,562.66"
const description =
  "A 10,000-token shared BPE vocabulary over English, Hindi, Telugu, and Marathi, trained jointly on a Markdown-faithful Wikipedia corpus. decode(encode(text)) preserves every visible character — checked, not assumed. Live demo, downloadable tokenizer, full method and verification."

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: "https://tsai-era5-session2-demo.vercel.app",
    siteName: "Shared BPE Tokenizer Fairness",
    images: [{ url: "/og-image.png", width: 1200, height: 630 }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og-image.png"],
  },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
