"use client"

import { useState } from "react"
import { HelpCircleIcon, MoonIcon, Sun01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { HelpSheet } from "@/components/help-sheet"
import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import { TokenizerTutorialPage } from "@/demos"

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const isDark = theme === "dark"

  return (
    <Button
      variant="outline"
      size="icon-sm"
      className="rounded-2xl border-background/45 bg-background/35 shadow-sm backdrop-blur-xl hover:bg-background/55"
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      <HugeiconsIcon icon={isDark ? Sun01Icon : MoonIcon} size={16} />
    </Button>
  )
}

export function App() {
  const [helpOpen, setHelpOpen] = useState(false)

  return (
    <main className="min-h-svh bg-background text-foreground">
      <TokenizerTutorialPage />

      <div className="fixed bottom-4 right-4 z-40 flex gap-2 rounded-full bg-black/[0.03] p-2 ring-1 ring-black/5 shadow-[0_24px_90px_-48px_rgba(0,0,0,0.55)] backdrop-blur-[12px] backdrop-saturate-[1.28] dark:bg-white/[0.08] dark:ring-white/5">
        <ThemeToggle />
        <Button
          variant="outline"
          size="icon-sm"
          className="rounded-2xl border-background/45 bg-background/35 shadow-sm backdrop-blur-xl hover:bg-background/55"
          aria-label="Open assignment guide"
          title="Assignment guide"
          onClick={() => setHelpOpen(true)}
        >
          <HugeiconsIcon icon={HelpCircleIcon} size={16} />
        </Button>
      </div>

      <HelpSheet open={helpOpen} onOpenChange={setHelpOpen} />
    </main>
  )
}

export default App
