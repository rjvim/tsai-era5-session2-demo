"use client"

import { useEffect, useMemo, useState } from "react"
import { Download01Icon, Search01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

type VocabSheetProps = {
  tokenizerId: string
  vocabSize: number
  mergeCount: number
  triggerLabel?: string
  description?: string
  files?: string[]
}

const RENDER_CAP = 600

function scriptOf(token: string): string {
  const stripped = token.replaceAll("▁", "").replaceAll("<", "").replaceAll(">", "")
  const first = [...stripped][0]
  if (!first) return "space/special"
  const code = first.codePointAt(0) ?? 0
  if (code >= 0x0041 && code <= 0x024f) return "Latin"
  if (code >= 0x0900 && code <= 0x097f) return "Devanagari (hi/mr)"
  if (code >= 0x0c00 && code <= 0x0c7f) return "Telugu"
  if (code >= 0x0030 && code <= 0x0039) return "digit"
  return "punctuation/other"
}

export function VocabSheet({
  tokenizerId,
  vocabSize,
  mergeCount,
  triggerLabel = "Browse the vocabulary",
  description,
  files = ["tokenizer.json", "vocab.json", "merges.txt", "metrics.json"],
}: VocabSheetProps) {
  const [open, setOpen] = useState(false)
  const [vocab, setVocab] = useState<Record<string, number> | null>(null)
  const [query, setQuery] = useState("")
  const loading = open && vocab === null

  useEffect(() => {
    if (!open || vocab) return
    let cancelled = false
    fetch(`/tokenizers/${tokenizerId}/vocab.json`)
      .then((response) => response.json())
      .then((data: Record<string, number>) => {
        if (!cancelled) setVocab(data)
      })
    return () => {
      cancelled = true
    }
  }, [open, tokenizerId, vocab])

  const rows = useMemo(() => {
    if (!vocab) return []
    const entries = Object.entries(vocab).sort((a, b) => a[1] - b[1])
    if (!query.trim()) return entries
    const needle = query.trim().toLowerCase()
    return entries.filter(([token]) => token.toLowerCase().includes(needle))
  }, [vocab, query])

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          {triggerLabel}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{tokenizerId}</SheetTitle>
          <SheetDescription>
            {description ??
              `${vocabSize.toLocaleString()} vocabulary entries · ${mergeCount.toLocaleString()} merge rules. Every token here is reachable by real BPE merges — nothing in this list is padding.`}
          </SheetDescription>
        </SheetHeader>

        <div className="px-8">
          <div className="relative">
            <HugeiconsIcon
              icon={Search01Icon}
              size={14}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
            />
            <input
              className="h-9 w-full rounded-lg border bg-background pl-8 pr-3 text-sm outline-none ring-ring/20 focus:ring-2"
              placeholder="Search tokens (e.g. ▁India, స్థి, 000)"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {loading
              ? "Loading vocabulary…"
              : `${rows.length.toLocaleString()} match${rows.length === 1 ? "" : "es"}${
                  rows.length > RENDER_CAP ? ` — showing first ${RENDER_CAP}, refine your search` : ""
                }`}
          </p>
        </div>

        <ScrollArea className="mt-2 h-full flex-1 px-8">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Token</TableHead>
                <TableHead>Script</TableHead>
                <TableHead className="text-right">ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.slice(0, RENDER_CAP).map(([token, id]) => (
                <TableRow key={id}>
                  <TableCell className="max-w-0 truncate font-mono">
                    {token.replaceAll("▁", "␣") || <span className="text-muted-foreground">(empty)</span>}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{scriptOf(token)}</TableCell>
                  <TableCell className="text-right font-mono text-xs text-muted-foreground">#{id}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>

        <SheetFooter className="flex-row flex-wrap gap-2">
          {files.map((file) => (
            <a
              key={file}
              className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-semibold text-foreground hover:bg-muted"
              href={`/tokenizers/${tokenizerId}/${file}`}
              download
            >
              <HugeiconsIcon icon={Download01Icon} size={13} />
              {file}
            </a>
          ))}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
