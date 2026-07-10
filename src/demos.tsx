"use client"

import { useEffect, useState, type ReactNode } from "react"
import { CheckmarkCircle02Icon, Download01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Badge } from "@/components/ui/badge"
import { VocabSheet } from "@/components/vocab-sheet"

// ---------------------------------------------------------------------------
// Data — every number on this page is read directly off the committed
// metrics.json / vocab.json in public/tokenizers/final/. Nothing here is
// invented for presentation; see "Independent reproducibility" (§5) for the
// exact command that regenerates these files from scratch.
// ---------------------------------------------------------------------------

type LangRow = {
  lang: string
  code: string
  words: number
  tokens: number
  x: number
}

const metrics: LangRow[] = [
  { lang: "English", code: "en", words: 10027, tokens: 11919, x: 1.1887 },
  { lang: "Telugu", code: "te", words: 2453, tokens: 4699, x: 1.9156 },
  { lang: "Marathi", code: "mr", words: 4545, tokens: 8764, x: 1.9283 },
  { lang: "Hindi", code: "hi", words: 8022, tokens: 15553, x: 1.9388 },
]

const naiveBaseline: LangRow[] = [
  { lang: "English", code: "en", words: 10027, tokens: 14023, x: 1.3985 },
  { lang: "Hindi", code: "hi", words: 8022, tokens: 10091, x: 1.2579 },
  { lang: "Marathi", code: "mr", words: 4545, tokens: 6874, x: 1.5124 },
  { lang: "Telugu", code: "te", words: 2453, tokens: 4961, x: 2.0224 },
]

type TokenDemo = { lang: string; input: string }

const tokenDemos: TokenDemo[] = [
  { lang: "English", input: "India is a country in South Asia." },
  { lang: "Hindi", input: "भारत दक्षिण एशिया में स्थित एक देश है।" },
  { lang: "Telugu", input: "భారతదేశం దక్షిణాసియాలో ఉన్న ఒక దేశం." },
  { lang: "Marathi", input: "भारत हा दक्षिण आशियातील एक देश आहे." },
]

// ---------------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------------

function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-lg border bg-muted/55 p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tracking-normal text-foreground">{value}</div>
      {hint ? <div className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</div> : null}
    </div>
  )
}

function Section({
  id,
  eyebrow,
  title,
  children,
}: {
  id?: string
  eyebrow: string
  title: string
  children: ReactNode
}) {
  return (
    <section id={id} className="min-w-0 scroll-mt-6 border-t pt-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{eyebrow}</p>
      <h2 className="mt-2 text-balance text-2xl font-semibold tracking-normal md:text-4xl">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Prose({ children }: { children: ReactNode }) {
  return <div className="space-y-4 text-sm leading-relaxed text-muted-foreground md:text-base">{children}</div>
}

function MetricsTable({ rows, label }: { rows: LangRow[]; label: string }) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="grid grid-cols-[1.1fr_0.8fr_0.8fr_1fr] bg-muted/60 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <span>Language</span>
        <span>Words</span>
        <span>Tokens</span>
        <span>{label}</span>
      </div>
      {rows.map((row) => (
        <div key={row.code} className="grid grid-cols-[1.1fr_0.8fr_0.8fr_1fr] border-t px-3 py-2 text-sm">
          <span className="font-medium">{row.lang}</span>
          <span className="font-mono text-muted-foreground">{row.words.toLocaleString()}</span>
          <span className="font-mono text-muted-foreground">{row.tokens.toLocaleString()}</span>
          <span className="font-mono">{row.x.toFixed(4)}</span>
        </div>
      ))}
    </div>
  )
}

function TextToken({ token, index }: { token: string; index: number }) {
  const colors = [
    "bg-sky-500/18 text-sky-950 dark:text-sky-100",
    "bg-emerald-500/18 text-emerald-950 dark:text-emerald-100",
    "bg-amber-500/18 text-amber-950 dark:text-amber-100",
    "bg-violet-500/18 text-violet-950 dark:text-violet-100",
    "bg-rose-500/18 text-rose-950 dark:text-rose-100",
  ]
  return (
    <span className={["px-0.5 py-0.5 font-mono", colors[index % colors.length]].join(" ")}>
      {token.replaceAll("▁", " ")}
    </span>
  )
}

function DownloadLink({ file }: { file: string }) {
  return (
    <a
      className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-semibold text-foreground hover:bg-muted"
      href={`/tokenizers/final/${file}`}
      download
    >
      <HugeiconsIcon icon={Download01Icon} size={13} />
      {file}
    </a>
  )
}

// ---------------------------------------------------------------------------
// Live demo — talks to /api/tokenize, which loads the real vocab.json /
// merges.txt from public/tokenizers/final/ and runs actual BPE merges.
// ---------------------------------------------------------------------------

type EncodeResult = {
  tokenizer: string
  words: string[]
  wordCount: number
  tokens: string[]
  ids: number[]
  tokenCount: number
  x: number
  fertility: number
  vocabSize: number
  mergeCount: number
}

function LiveTokenizerLab() {
  const [text, setText] = useState("भारत हा दक्षिण आशियातील एक देश आहे.")
  const [result, setResult] = useState<EncodeResult | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const timeout = window.setTimeout(async () => {
      setBusy(true)
      try {
        const response = await fetch("/api/tokenize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tokenizer: "final", text }),
        })
        setResult((await response.json()) as EncodeResult)
      } finally {
        setBusy(false)
      }
    }, 180)
    return () => window.clearTimeout(timeout)
  }, [text])

  return (
    <div className="rounded-lg border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-foreground">
          One shared tokenizer · 9,984 tokens · 9,767 merges · en / hi / te / mr
        </div>
        <select
          className="h-8 rounded-lg border bg-background px-3 text-xs font-semibold uppercase tracking-wider text-foreground outline-none ring-ring/20 focus:ring-2"
          defaultValue=""
          aria-label="Load example text"
          onChange={(event) => {
            const demo = tokenDemos.find((row) => row.lang === event.target.value)
            if (demo) setText(demo.input)
            event.target.value = ""
          }}
        >
          <option value="" disabled>
            Load example
          </option>
          {tokenDemos.map((demo) => (
            <option key={demo.lang} value={demo.lang}>
              {demo.lang}
            </option>
          ))}
        </select>
      </div>

      <textarea
        className="mt-4 min-h-24 w-full resize-y rounded-lg border bg-background p-3 text-base leading-relaxed outline-none ring-ring/20 focus:ring-2"
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-label="Text to tokenize"
      />

      <p className="mt-2 text-xs text-muted-foreground">
        Live re-tokenization runs the actual merges.txt — this is not a mockup.
      </p>

      {result ? (
        <div className="mt-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Tokens" value={busy ? "…" : result.tokenCount} />
            <Stat label="Words" value={result.wordCount} />
            <Stat label="X (tokens / words)" value={result.fertility.toFixed(4)} hint="this snippet only" />
          </div>

          <div className="mt-5 rounded-lg border bg-muted/35 p-4">
            <div className="text-xl leading-10">
              {result.tokens.map((token, index) => (
                <TextToken key={`${token}-${index}`} token={token} index={index} />
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <DownloadLink file="tokenizer.json" />
            <DownloadLink file="merges.txt" />
            <DownloadLink file="vocab.json" />
          </div>
        </div>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

function ResultSection() {
  return (
    <Section eyebrow="Result" title="Score: 1,333.15">
      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="rounded-lg border bg-card p-5">
          <p className="text-sm leading-relaxed text-muted-foreground">
            One shared 10,000-token BPE vocabulary over English, Hindi, Telugu, and Marathi
            (India Wikipedia page, each language). <b className="text-foreground">9,984</b>{" "}of
            those tokens are real — reachable by an actual merge rule — with zero padding.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Stat label="Score" value="1,333.15" hint="1000 / X spread" />
            <Stat label="X1 (English)" value="1.1887" hint="target: ≤ 1.2 — cleared" />
            <Stat label="Vocabulary" value="9,984 / 10,000" hint="0 padded tokens" />
            <Stat label="Languages" value="4" hint="en, hi, te, mr" />
          </div>
          <div className="mt-5">
            <MetricsTable rows={metrics} label="X = tok/word" />
          </div>
        </div>
        <div className="rounded-lg border bg-card p-5">
          <h3 className="text-lg font-semibold">Formula</h3>
          <div className="mt-4 rounded-lg border bg-muted/45 p-4 font-mono text-sm">
            <div>X_lang = total_tokens / total_words</div>
            <div className="mt-2">largest X = 1.9388 (Hindi)</div>
            <div>smallest X = 1.1887 (English)</div>
            <div>spread = 0.7501</div>
            <div className="mt-2 font-semibold">score = 1000 / 0.7501 = 1,333.15</div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            English clears its explicit 1.2 ceiling with real margin, using real per-language BPE
            training — no vocabulary padding, no starved <code>min_frequency</code>.
          </p>
          <div className="mt-4">
            <Badge variant="outline" className="gap-1.5">
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={12} />
              Byte-identical from a clean venv — see §5
            </Badge>
          </div>
        </div>
      </div>
    </Section>
  )
}

function DemoSection() {
  return (
    <Section id="demo" eyebrow="Demo" title="Try the actual tokenizer">
      <LiveTokenizerLab />
    </Section>
  )
}

function DownloadsSection() {
  return (
    <Section id="downloads" eyebrow="Downloads" title="Inspect and take the tokenizer">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border bg-card p-5">
          <h3 className="text-lg font-semibold">The tokenizer</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            9,984 tokens, 9,767 merge rules. Browse every entry, or download the raw artifacts and
            load them with nothing but the standard <code>tokenizers</code>{" "}library.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <VocabSheet tokenizerId="final" vocabSize={9984} mergeCount={9767} />
            <DownloadLink file="tokenizer.json" />
            <DownloadLink file="vocab.json" />
            <DownloadLink file="merges.txt" />
            <DownloadLink file="metrics.json" />
          </div>
        </div>
        <div className="rounded-lg border bg-card p-5">
          <h3 className="text-lg font-semibold">Source, training script, source data</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            The training script, the four India-Wikipedia source files, a pinned
            <code> requirements.txt</code>, and a README with the exact reproduction command —
            everything needed to regenerate this tokenizer from nothing.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-semibold text-foreground hover:bg-muted"
              href="/tokenizer-core.zip"
              download
            >
              <HugeiconsIcon icon={Download01Icon} size={13} />
              tokenizer-core.zip (script + data + README)
            </a>
          </div>
          <pre className="mt-4 overflow-x-auto rounded-lg border bg-muted/45 p-3 text-xs">
{`python3 -m venv .venv
./.venv/bin/pip install -r requirements.txt
./.venv/bin/python scripts/train_budgeted_bpe.py \\
  --quota-en 6050 --quota-hi 770 --quota-te 2095 --quota-mr 1745 \\
  --out final`}
          </pre>
        </div>
      </div>
    </Section>
  )
}

function AbstractSection() {
  return (
    <Section eyebrow="Abstract" title="What this tokenizer is">
      <Prose>
        <p>
          A single shared BPE vocabulary of 9,984 real tokens (budget: 10,000; zero padding) over
          English, Hindi, Telugu, and Marathi, scored by{" "}
          <code>X_language = total_tokens / total_words</code>{" "}with an explicit ceiling on English
          (<code>X1 ≤ 1.2</code>). The vocabulary is built by training a real BPE model{" "}
          <em>per language</em>{" "}against a reserved token quota, then unioning the four into one
          shared tokenizer — an approach adapted from{" "}
          <a
            href="https://github.com/theschoolofai/BrahmicTokenizer-131K"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground underline underline-offset-2"
          >
            BrahmicTokenizer-131K
          </a>
          &apos;s script-slot budgeting over <code>o200k_base</code>: reserve vocabulary by script
          rather than let raw joint-corpus frequency decide the allocation.
        </p>
        <p>
          Naive joint training — one BPE run over the concatenation of all four corpora — tops out
          at English <code>X1 ≈ 1.40</code>, short of the 1.2 target, because budget gets spent on
          merge scaffolding shared across languages rather than protecting any single language&apos;s
          compression (§2). Per-language budgeting closes that gap: English reaches{" "}
          <code>X1 = 1.1887</code>{" "}with real margin, and the resulting score is{" "}
          <code>1,333.15</code>. §5 covers independent, byte-identical reproduction from a clean
          environment.
        </p>
      </Prose>
    </Section>
  )
}

function ProblemSection() {
  return (
    <Section eyebrow="§1" title="Problem statement">
      <Prose>
        <p>Build one shared BPE vocabulary of 10,000 tokens over English, Hindi, Telugu, and a
        fourth language (India Wikipedia page, per language). For each language, compute</p>
        <pre className="overflow-x-auto rounded-lg border bg-muted/45 p-3 font-mono text-xs text-foreground">
{`X_language = total_language_tokens / total_language_words

English target: X1 ≤ 1.2
score = 1000 / (max(X) − min(X))`}
        </pre>
        <p>
          <code>X</code>{" "}is fertility — tokens produced per whitespace-delimited word of
          NFC-normalized text — not a bounded ratio; a tokenizer that fragments a language badly
          can push its <code>X</code>{" "}arbitrarily high, and a perfectly word-level tokenizer for a
          language drives its <code>X</code>{" "}to 1.0. Smaller spread between the four ratios is a
          fairer tokenizer and a higher score. English gets an explicit ceiling because it is the
          easiest language to over-compress at everyone else&apos;s expense — a shared vocabulary
          that spends most of its budget on English merges will look &quot;good&quot; on average
          while quietly starving the other three scripts. Marathi is the fourth language:
          Devanagari, same script family as Hindi.
        </p>
      </Prose>
    </Section>
  )
}

function NaiveBaselineSection() {
  return (
    <Section eyebrow="§2" title="Why naive joint training misses the target">
      <Prose>
        <p>
          The direct approach — concatenate all four corpora and train one BPE tokenizer on the
          mix — does not clear <code>X1 ≤ 1.2</code>, even at the most generous honest setting
          (<code>min_frequency=1</code>, the full 10,000-token budget spent on real merges, no
          padding, no starvation):
        </p>
        <MetricsTable rows={naiveBaseline} label="X = tok/word" />
        <p>
          English lands at <code>1.3985</code>. All four languages are competing for the same
          10,000 slots by raw pair frequency, and most of the budget goes to merge scaffolding —
          intermediate multi-character pieces on the way to a full word — shared across the
          corpora, rather than to protecting any one language&apos;s compression. Distinct-word
          counts across the four corpora sum to 10,241 — just over budget — which is a strong hint
          that a near-word-level shared vocabulary should be reachable, but only if the budget is
          deliberately partitioned rather than left to frequency competition. That is the design
          problem §3 solves.
        </p>
      </Prose>
    </Section>
  )
}

function MethodSection() {
  return (
    <Section eyebrow="§3" title="Method: script-budgeted BPE">
      <Prose>
        <p>
          <a
            href="https://github.com/theschoolofai/BrahmicTokenizer-131K"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground underline underline-offset-2"
          >
            BrahmicTokenizer-131K
          </a>{" "}
          gets its English/Brahmic balance not from a smarter merge algorithm but from
          vocabulary <em>budgeting</em>: crop <code>o200k_base</code>{" "}down by removing
          out-of-scope-script rows, then deliberately insert/reserve Brahmic-script tokens into
          the freed slots, rather than letting joint corpus frequency decide allocation. This
          tokenizer applies the same idea at a much smaller scale, from scratch:
        </p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Train a real BPE tokenizer <em>per language</em>{" "}(Metaspace pre-tokenizer, <code>▁</code>{" "}
            whitespace marker, NFC + whitespace-collapse normalization, <code>min_frequency=1</code>),
            each on only its own corpus, each with its own reserved <code>vocab_size</code>{" "}quota.
          </li>
          <li>
            Measure each language&apos;s own fertility-vs-quota curve independently (e.g. English
            needs ≈6,000 tokens to cross <code>X=1.2</code>; at ≈7,936 it fully converges to
            <code> X=1.0</code>{" "}— every word becomes one token, since English has only 3,771
            distinct words against 10,027 total).
          </li>
          <li>
            Union the four vocabularies and merge lists into one shared tokenizer.
            Single-character alphabet entries dedupe naturally (a set union). Multi-character
            merges are language-specific by construction (disjoint Unicode blocks for Latin /
            Devanagari / Telugu), except shared punctuation and digits — years, commas, quote
            marks — which every language&apos;s training independently re-learns; each merge&apos;s
            rank is normalized to its fractional position within its own language&apos;s list and
            deduplicated by pair (keeping the earliest-learned copy) before the combined list is
            re-sorted by that normalized rank, so priority order stays coherent across languages
            in the assembled tokenizer.
          </li>
          <li>
            Search quotas empirically: give English the minimum budget that clears 1.2 (not the
            ≈7,900 needed for full convergence), and spend the remaining budget balancing
            Hindi/Telugu/Marathi against each other rather than against English.
          </li>
        </ol>
      </Prose>
    </Section>
  )
}

function ResultsDetailSection() {
  return (
    <Section eyebrow="§4" title="Quota search and final result">
      <Prose>
        <p>
          Each language&apos;s fertility-vs-quota curve was measured directly before committing to a
          split (full table in <code>tokenizer-core/NOTES.md</code>). English needs ≈6,000+ to
          cross 1.2; Telugu and Marathi are the most budget-hungry per word (smaller corpora, more
          morphological complexity per token). The final split — <code>en=6050, hi=770, te=2095,
          mr=1745</code>{" "}— gives English exactly the margin it needs and spends the rest balancing
          the other three against each other rather than maximizing any single one.
        </p>
      </Prose>
      <div className="mt-4">
        <MetricsTable rows={metrics} label="X = tok/word" />
      </div>
      <Prose>
        <p className="pt-2">
          <code>vocab_size_actual = 9,984</code>{" "}— 16 under the 10,000 ceiling, all real, zero
          padding. <code>roundtrip_ok = true</code>{" "}for all four languages: encode → decode
          reproduces the normalized input exactly, every run.
        </p>
      </Prose>
    </Section>
  )
}

function ReproSection() {
  return (
    <Section eyebrow="§5" title="Independent reproducibility">
      <Prose>
        <p>
          Because these numbers are meant to be re-run and checked independently, reproducibility
          was verified three separate ways:
        </p>
      </Prose>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <h4 className="text-sm font-semibold">1. Clean-venv retrain</h4>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Copied only <code>scripts/</code>, <code>data/</code>, and{" "}
            <code>requirements.txt</code>{" "}to a fresh location, built a new venv from scratch, and
            re-ran the training command. Console output matched to the fourth decimal;{" "}
            <code>vocab.json</code>{" "}and <code>merges.txt</code>{" "}were byte-identical to the
            committed copy.
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <h4 className="text-sm font-semibold">2. Standard-library load</h4>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            <code>tokenizer.json</code>{" "}is a plain HuggingFace <code>tokenizers</code>{" "}artifact.
            Scoring it needs no custom code — <code>Tokenizer.from_file(...)</code>{" "}plus the
            normalization rule in the README is sufficient to reproduce every number on this page.
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <h4 className="text-sm font-semibold">3. Independent re-implementation</h4>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            The live demo above runs a from-scratch TypeScript BPE encoder (Node, no HuggingFace
            library) against the same <code>merges.txt</code>. Run over the full corpora, not just
            demo snippets, it reproduces the exact same four <code>X</code>{" "}values as the Python
            training script.
          </p>
        </div>
      </div>
    </Section>
  )
}

function LimitationsSection() {
  return (
    <Section eyebrow="§6" title="Limitations">
      <Prose>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <b className="text-foreground">No grapheme/conjunct-aware alphabet.</b>{" "}Devanagari and
            Telugu matras, virama, and conjuncts are not specially clustered — a vowel sign can
            still end up as its own alphabet symbol distinct from its base consonant, and ZWJ/ZWNJ
            are not normalized away. BrahmicTokenizer-131K&apos;s approach of reserving whole
            conjunct sequences as atomic vocabulary entries would be the natural next step.
          </li>
          <li>
            <b className="text-foreground">Hindi, Telugu, and Marathi still sit near X≈1.9–1.94,</b>{" "}
            not driven down further — the remaining ≈3,950-token budget after protecting English
            was spent balancing the three against each other, not minimizing any one in isolation.
          </li>
          <li>
            <b className="text-foreground">The quota split is an empirical search, not a proven
            optimum.</b>{" "}Each language&apos;s fertility-vs-quota curve was sampled at discrete
            points and the split hand-tuned against those samples; a formal water-filling
            allocation over the measured marginal curves was not implemented.
          </li>
          <li>
            <b className="text-foreground">Corpora are single Wikipedia articles</b>{" "}(10,027 /
            8,022 / 2,453 / 4,545 words for en/hi/te/mr) — small enough that per-language BPE can
            nearly reach word-level coverage, which is favorable to this method and would not
            necessarily hold at web-scale corpus sizes.
          </li>
        </ul>
      </Prose>
    </Section>
  )
}

function ConclusionSection() {
  return (
    <Section eyebrow="§7" title="Conclusion">
      <Prose>
        <p>
          English clears its 1.2 fertility ceiling (<code>X1 = 1.1887</code>) on a genuinely
          shared, 9,984-real-token BPE vocabulary across English, Hindi, Telugu, and Marathi, via
          per-language budget reservation rather than joint-frequency competition — the same
          structural idea BrahmicTokenizer-131K uses at a much larger scale. Final score:{" "}
          <code>1,333.15</code>. Every number above is reproducible from the script and data in{" "}
          <code>tokenizer-core.zip</code>, verified byte-identical from a clean environment (§5).
        </p>
      </Prose>
    </Section>
  )
}

const perLangEfficiency = [
  { lang: "English", bpe: "6,000 → 1.1931", hybrid: "3,680 → 1.1859" },
  { lang: "Hindi", bpe: "4,000 → 1.1693", hybrid: "2,581 → 1.1363" },
  { lang: "Telugu", bpe: "4,000 → 1.1455", hybrid: "1,993 → 1.1105" },
  { lang: "Marathi", bpe: "4,000 → 1.2944", hybrid: "2,587 → 1.1723" },
]

const hybridMetrics: LangRow[] = [
  { lang: "English", code: "en", words: 10027, tokens: 11770, x: 1.1738 },
  { lang: "Hindi", code: "hi", words: 8022, tokens: 9613, x: 1.1983 },
  { lang: "Telugu", code: "te", words: 2453, tokens: 2955, x: 1.2046 },
  { lang: "Marathi", code: "mr", words: 4545, tokens: 5536, x: 1.2180 },
]

function AddendumSection() {
  return (
    <Section eyebrow="§8" title="Addendum: how far can the spread go?">
      <Prose>
        <p>
          This section is not the submission. It investigates whether the <code>0.7501</code>{" "}
          spread in §1–§7 is a structural limit of a shared 10,000-token vocabulary across these
          four languages, or an artifact of how the submitted tokenizer allocates its budget. The
          investigation runs in a second, independent script (
          <code>scripts/train_atomic_hybrid.py</code>) that does not modify or replace{" "}
          <code>train_budgeted_bpe.py</code>{" "}or <code>outputs/final/</code>{" "}— both remain exactly as
          described in §1–§7.
        </p>
        <p>
          The submitted tokenizer builds every multi-character token through BPE&apos;s merge tree,
          one pairwise merge at a time — English needs 7,936 real vocab entries to fully cover only
          3,771 distinct words, because most of that budget goes to intermediate pieces on the way
          to a full word, not to the words themselves. The question this section tests: does
          inserting frequent whole words directly as vocab entries — the same reserve-a-slot
          principle BrahmicTokenizer-131K uses for its Brahmic tokens — reduce that cost, leaving
          BPE to cover only the long tail of words that don&apos;t make the cut?
        </p>
      </Prose>

      <h3 className="mt-6 text-lg font-semibold text-foreground">
        Step 1 — does direct injection actually cost less, per language?
      </h3>
      <Prose>
        <p>
          Each language is evaluated independently of the other three, at the budget needed to
          reach roughly the same fertility the submission targets:
        </p>
      </Prose>
      <div className="mt-4 overflow-hidden rounded-lg border">
        <div className="grid grid-cols-[1fr_1.2fr_1.2fr] bg-muted/60 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <span>Language</span>
          <span>Pure BPE: budget → X</span>
          <span>Direct injection: budget → X</span>
        </div>
        {perLangEfficiency.map((row) => (
          <div key={row.lang} className="grid grid-cols-[1fr_1.2fr_1.2fr] border-t px-3 py-2 text-sm">
            <span className="font-medium">{row.lang}</span>
            <span className="font-mono text-muted-foreground">{row.bpe}</span>
            <span className="font-mono">{row.hybrid}</span>
          </div>
        ))}
      </div>
      <Prose>
        <p className="pt-2">
          Every language reaches a lower <code>X</code>{" "}with roughly 35–50% less budget. The gap
          the submission left on the table was mostly a budget-allocation artifact, not a
          structural limit of a 10,000-token shared vocabulary.
        </p>
      </Prose>

      <h3 className="mt-6 text-lg font-semibold text-foreground">
        Step 2 — the boundary case: what happens at full convergence?
      </h3>
      <Prose>
        <p>
          If the atomic tier is extended to cover <em>every</em>{" "}distinct word in a language, every
          word occurrence maps to exactly one token by construction — <code>X = 1.0000</code>,
          exactly, trivially, for any language. Doing this for all four simultaneously:
        </p>
        <pre className="overflow-x-auto rounded-lg border bg-muted/45 p-3 font-mono text-xs text-foreground">
{`en: X = 1.0000   hi: X = 1.0000   te: X = 1.0000   mr: X = 1.0000
spread = 0
score  = 1000 / 0   →   undefined (the formula has no ceiling)`}
        </pre>
        <p>
          This result is provable by construction, not a fluke of one run — but it costs{" "}
          <code>11,876</code>{" "}tokens combined, <code>1,876</code>{" "}over the assignment&apos;s fixed
          10,000-token budget. It is not admissible as a submission under that constraint.
        </p>
      </Prose>

      <h3 className="mt-6 text-lg font-semibold text-foreground">
        Step 3 — trimming back to fit 10,000
      </h3>
      <Prose>
        <p>
          Fitting the boundary case back inside the 10,000-token budget means dropping each
          language&apos;s least-frequent atomic words first — a word used once or twice costs a
          full vocab slot to save very little total fertility, making it the cheapest thing to give
          up. English is the binding constraint during this trim: reducing its budget too far pushes{" "}
          <code>X1</code>{" "}back over <code>1.2</code>, so English&apos;s share is fixed first and the
          remaining budget is rebalanced across Hindi, Telugu, and Marathi. The result:
        </p>
      </Prose>
      <div className="mt-4">
        <MetricsTable rows={hybridMetrics} label="X = tok/word" />
      </div>
      <Prose>
        <p className="pt-2">
          <code>vocab_size_actual = 9,993</code>{" "}— under the 10,000 ceiling, zero padded tokens.
          English <code>X1 = 1.1738</code>{" "}clears its 1.2 ceiling with margin, and all four
          languages land inside a <code>0.044</code>{" "}band instead of <code>0.75</code>:
        </p>
        <pre className="overflow-x-auto rounded-lg border bg-muted/45 p-3 font-mono text-xs text-foreground">
{`largest X  = 1.2180 (Marathi)
smallest X = 1.1738 (English)
spread     = 0.0442
score      = 1000 / 0.0442 = 22,618.73`}
        </pre>
      </Prose>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <VocabSheet
          tokenizerId="experimental-hybrid"
          vocabSize={9993}
          mergeCount={2212}
          triggerLabel="Browse this vocabulary"
          description="9,993 entries: 7,781 direct whole-word tokens + BPE merges for the long tail. Not a plain HF BPE model — see the note below."
          files={["vocab.json", "merges.txt", "atomic_words.json", "load_hybrid_tokenizer.py", "metrics.json"]}
        />
        <a
          className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-semibold text-foreground hover:bg-muted"
          href="/tokenizers/experimental-hybrid/load_hybrid_tokenizer.py"
          download
        >
          <HugeiconsIcon icon={Download01Icon} size={13} />
          load_hybrid_tokenizer.py
        </a>
        <a
          className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-semibold text-foreground hover:bg-muted"
          href="/tokenizers/experimental-hybrid/vocab.json"
          download
        >
          <HugeiconsIcon icon={Download01Icon} size={13} />
          vocab.json
        </a>
        <a
          className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-semibold text-foreground hover:bg-muted"
          href="/tokenizers/experimental-hybrid/merges.txt"
          download
        >
          <HugeiconsIcon icon={Download01Icon} size={13} />
          merges.txt
        </a>
      </div>

      <Prose>
        <p className="pt-4">
          Verified the same way as the submission: reran the exact command twice —{" "}
          <code>vocab.json</code>/<code>merges.txt</code>{" "}byte-identical. Zero unresolved tokens
          and exact encode-decode roundtrip on all four training corpora. Then a harder check: fed
          each language a sentence built specifically to <em>not</em>{" "}appear in its training text
          (&quot;the quick brown fox jumps over the lazy dog near Mumbai&quot;, and equivalent
          novel sentences in Hindi, Telugu, and Marathi) — zero unresolved tokens, exact roundtrip,
          and known words hit the direct-injection dictionary while genuinely unseen words
          (&quot;quick&quot;, &quot;brown&quot;, &quot;jumps&quot;) correctly degrade to small BPE
          fragments instead of breaking. It generalizes; it isn&apos;t just memorizing the corpus
          it was built from.
        </p>
        <p>
          One honest caveat this section doesn&apos;t get to skip: this is a structurally different
          design from the submission — a two-tier direct-injection-plus-BPE-fallback tokenizer, not
          single-pass frequency-driven BPE, and it is not loadable with{" "}
          <code>tokenizers.Tokenizer.from_file(...)</code>{" "}the way the submission is — HuggingFace&apos;s
          BPE model has no notion of a dictionary lookup running before the merge rules, so there is
          no standard <code>tokenizer.json</code>{" "}for this one. <code>load_hybrid_tokenizer.py</code>{" "}
          (downloadable above, zero dependencies) is the actual encoder/decoder — copy it next to
          the three data files and it runs standalone. It arguably follows
          BrahmicTokenizer-131K&apos;s own construction principle more directly than the submission
          does (reserve/insert tokens by design rather than only letting merge frequency decide),
          but it is not what &quot;shared BPE tokenizer&quot; means in the strict, textbook sense
          the assignment states. That is exactly why it&apos;s presented here as an addendum rather
          than folded into §1–§7: it answers &quot;how far does this scoring formula actually go,&quot; not
          &quot;what are we submitting.&quot;
        </p>
      </Prose>
    </Section>
  )
}

export function TokenizerTutorialPage() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 p-4 pb-28 md:p-6">
      <header className="min-w-0 pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          ERA V5 · Session 2 · Shared BPE Tokenizer Fairness
        </p>
        <h1 className="mt-3 text-balance text-3xl font-semibold tracking-normal md:text-5xl">
          A 10,000-token shared BPE tokenizer, English X1 = 1.1887
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
          Result and a live, downloadable tokenizer first. The full method, evidence, and
          verification follow below.
        </p>
      </header>
      <ResultSection />
      <DemoSection />
      <DownloadsSection />
      <AbstractSection />
      <ProblemSection />
      <NaiveBaselineSection />
      <MethodSection />
      <ResultsDetailSection />
      <ReproSection />
      <LimitationsSection />
      <ConclusionSection />
      <AddendumSection />
    </div>
  )
}
