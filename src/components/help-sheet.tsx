import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Button } from "@/components/ui/button"

export function HelpSheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className="absolute inset-0 bg-foreground/20 backdrop-blur-[2px]"
        aria-label="Close help"
        onClick={() => onOpenChange(false)}
      />
      <aside className="absolute bottom-4 left-4 right-4 max-h-[calc(100svh-2rem)] overflow-y-auto rounded-3xl border border-border bg-background p-5 shadow-2xl sm:bottom-4 sm:left-auto sm:right-4 sm:top-4 sm:max-w-md">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Assignment guide
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-normal">
              Tokenizer POC tutorial
            </h2>
          </div>
          <Button
            variant="outline"
            size="icon-sm"
            className="rounded-2xl"
            aria-label="Close help"
            onClick={() => onOpenChange(false)}
          >
            <HugeiconsIcon icon={Cancel01Icon} size={16} />
          </Button>
        </div>

        <div className="mt-5 space-y-4 text-sm leading-relaxed text-muted-foreground">
          <p>
            This app is the Week 2 tokenizer assignment proof. Read it top to bottom:
            result, live tokenizer, downloadable artifacts, then the BrahmicTokenizer
            reference.
          </p>

          <div className="rounded-2xl border bg-muted/60 p-4">
            <p className="font-semibold text-foreground">How to read it</p>
            <div className="mt-3 space-y-3">
              <div>
                <p className="font-semibold text-foreground">Result</p>
                <p>The final score, formula, language spread, and fertility tax.</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Tokenizer</p>
                <p>Type text, choose a run, and see words become tokens and token IDs.</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Artifacts</p>
                <p>Download tokenizer.json, vocab.json, merges.txt, and metrics.json.</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Reference</p>
                <p>What the production BrahmicTokenizer teaches and what this POC is not.</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-muted/60 p-4">
            <p className="font-semibold text-foreground">The three runs</p>
            <ul className="mt-3 space-y-2">
              <li>Final 4-language POC: the actual submission tokenizer.</li>
              <li>Hindi microscope: the smaller experiment that made the idea obvious.</li>
              <li>Highest sweep score: the hacky run that beats the number but worsens fertility.</li>
            </ul>
          </div>

          <p>
            The sun/moon button switches theme. All tokenizer files are public static
            downloads inside this app.
          </p>
        </div>
      </aside>
    </div>
  )
}
