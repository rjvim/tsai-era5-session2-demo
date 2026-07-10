import type { Metadata } from "next"
import type { ReactNode } from "react"

import "@/index.css"
import { ThemeProvider } from "@/components/theme-provider"

export const metadata: Metadata = {
  title: "TSAI ERA V5 · Session 2 Tokenizer POC",
  description:
    "A visual tutorial for the Week 2 tokenizer assignment: score, tokenizer artifact, fertility tax, and the min_frequency hack.",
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
