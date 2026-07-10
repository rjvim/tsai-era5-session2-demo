"use client"

import { useEffect, useState, type ReactNode } from "react"
import {
  CheckmarkCircle02Icon,
  CodeIcon,
  Download01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

type TokenDemo = {
  lang: string
  input: string
}

type EncodeResult = {
  tokenizer: string
  normalized: string
  words: string[]
  wordCount: number
  tokens: string[]
  ids: number[]
  tokenCount: number
  uniqueCount: number
  x: number
  fertility: number
  vocabSize: number
  mergeCount: number
}

type TokenizerChoice = {
  id: string
  label: string
  short: string
  description: string
  score: string
  fertilityTax: string
  mergeCount: string
  role: string
}

const finalMetrics = [
  { lang: "English", x: 0.122977, fertility: 1.6763, tokens: 16808, unique: 2067 },
  { lang: "Hindi", x: 0.165359, fertility: 1.4617, tokens: 11726, unique: 1939 },
  { lang: "Telugu", x: 0.173237, fertility: 2.4921, tokens: 6113, unique: 1059 },
  { lang: "Marathi", x: 0.20766, fertility: 1.8383, tokens: 8355, unique: 1735 },
]

const tokenizerChoices: TokenizerChoice[] = [
  {
    id: "final-4lang",
    label: "Final 4-language POC",
    short: "Final",
    description: "English, Hindi, Telugu, Marathi · min_frequency=3",
    score: "11,808.76",
    fertilityTax: "1.7049x",
    mergeCount: "5,678",
    role: "Main submission tokenizer",
  },
  {
    id: "hindi-microscope",
    label: "Hindi microscope",
    short: "Microscope",
    description: "English + Hindi only · clean first proof",
    score: "26,440.57",
    fertilityTax: "1.0488x",
    mergeCount: "9,807",
    role: "Small proof that Metaspace helps",
  },
  {
    id: "score-hack",
    label: "Highest sweep score",
    short: "Score hack",
    description: "Four languages · min_frequency=20",
    score: "44,748.56",
    fertilityTax: "1.9182x",
    mergeCount: "931",
    role: "Caution: score can be pushed too far",
  },
]

const tokenDemos: TokenDemo[] = [
  { lang: "English", input: "India is a country in South Asia." },
  { lang: "Hindi", input: "भारत दक्षिण एशिया में स्थित एक देश है।" },
  { lang: "Telugu", input: "భారతదేశం దక్షిణాసియాలో ఉన్న ఒక దేశం." },
  { lang: "Marathi", input: "भारत हा दक्षिण आशियातील एक देश आहे." },
]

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
  eyebrow,
  title,
  children,
}: {
  eyebrow: string
  title: string
  children: ReactNode
}) {
  return (
    <section className="scroll-mt-6 border-t pt-8 first:border-t-0 first:pt-0">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{eyebrow}</p>
      <h2 className="mt-2 text-balance text-2xl font-semibold tracking-normal md:text-4xl">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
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

function WordPill({ word }: { word: string }) {
  return (
    <span className="inline-flex min-h-7 items-center rounded-md border bg-muted/45 px-2 py-1 text-xs">
      {word}
    </span>
  )
}

function DownloadLink({ tokenizer, file }: { tokenizer: string; file: string }) {
  return (
    <a
      className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-semibold text-foreground hover:bg-muted"
      href={`/tokenizers/${tokenizer}/${file}`}
      download
    >
      <HugeiconsIcon icon={Download01Icon} size={13} />
      {file}
    </a>
  )
}

function LiveTokenizerLab() {
  const [tokenizer, setTokenizer] = useState("final-4lang")
  const [text, setText] = useState("भारत हा दक्षिण आशियातील एक देश आहे.")
  const [result, setResult] = useState<EncodeResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [view, setView] = useState<"text" | "ids">("text")

  useEffect(() => {
    const timeout = window.setTimeout(async () => {
      setBusy(true)
      try {
        const response = await fetch("/api/tokenize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tokenizer, text }),
        })
        setResult((await response.json()) as EncodeResult)
      } finally {
        setBusy(false)
      }
    }, 180)
    return () => window.clearTimeout(timeout)
  }, [text, tokenizer])

  const active = tokenizerChoices.find((choice) => choice.id === tokenizer) ?? tokenizerChoices[0]

  return (
    <div className="rounded-lg border bg-card p-5">
      <div className="grid gap-2 rounded-lg border bg-muted p-1 lg:grid-cols-3">
        {tokenizerChoices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            className={[
              "rounded-md px-3 py-2 text-left transition-colors",
              tokenizer === choice.id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            ].join(" ")}
            onClick={() => setTokenizer(choice.id)}
          >
            <span className="block text-sm font-semibold">{choice.label}</span>
            <span className="mt-0.5 block text-xs">{choice.description}</span>
          </button>
        ))}
      </div>

      <textarea
        className="mt-4 min-h-24 w-full resize-y rounded-lg border bg-background p-3 text-base leading-relaxed outline-none ring-ring/20 focus:ring-2"
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-label="Text to tokenize"
      />

      <div className="mt-3 flex flex-wrap justify-between gap-3">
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
            Examples
          </option>
          {tokenDemos.map((demo) => (
            <option key={demo.lang} value={demo.lang}>
              {demo.lang}
            </option>
          ))}
        </select>
        <div className="flex rounded-lg border bg-muted p-1">
          <button
            type="button"
            className={[
              "rounded-md px-3 py-1.5 text-xs font-semibold",
              view === "text" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
            ].join(" ")}
            onClick={() => setView("text")}
          >
            Text
          </button>
          <button
            type="button"
            className={[
              "rounded-md px-3 py-1.5 text-xs font-semibold",
              view === "ids" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground",
            ].join(" ")}
            onClick={() => setView("ids")}
          >
            Token IDs
          </button>
        </div>
      </div>

      {result ? (
        <div className="mt-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Tokens" value={busy ? "..." : result.tokenCount} />
            <Stat label="Words" value={result.wordCount} />
            <Stat label="Fertility" value={result.fertility.toFixed(4)} hint="tokens / words" />
          </div>

          <div className="mt-5 rounded-lg border bg-muted/35 p-4">
            {view === "text" ? (
              <div className="text-xl leading-10">
                {result.tokens.map((token, index) => (
                  <TextToken key={`${token}-${index}`} token={token} index={index} />
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {result.ids.map((id, index) => (
                  <span
                    key={`${id}-${index}`}
                    className="inline-flex min-h-7 items-center rounded-md border bg-background px-2 py-1 font-mono text-xs"
                  >
                    {id}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 grid items-start gap-4 lg:grid-cols-[1fr_360px]">
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Words
              </div>
              <div className="flex flex-wrap gap-2">
                {result.words.map((word, index) => (
                  <WordPill key={`${word}-${index}`} word={word} />
                ))}
              </div>
            </div>
            <div className="rounded-lg border bg-background p-3 text-xs leading-relaxed text-muted-foreground">
              <div className="font-semibold text-foreground">{active.role}</div>
              <div className="mt-2">
                X for this text: <span className="font-mono text-foreground">{result.x.toFixed(4)}</span>
              </div>
              <div>
                Unique IDs: <span className="font-mono text-foreground">{result.uniqueCount}</span>
              </div>
              <div>
                Vocab / merges: <span className="font-mono text-foreground">{result.vocabSize} / {result.mergeCount}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <DownloadLink tokenizer={result.tokenizer} file="tokenizer.json" />
                <DownloadLink tokenizer={result.tokenizer} file="merges.txt" />
                <DownloadLink tokenizer={result.tokenizer} file="vocab.json" />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function ResultSection() {
  return (
    <Section eyebrow="Result" title="Final score: 11,808.76">
      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="rounded-lg border bg-card p-5">
          <p className="text-sm leading-relaxed text-muted-foreground">
            The final submission tokenizer uses one shared 10,000-entry vocabulary for English,
            Hindi, Telugu, and Marathi. The fourth language is Marathi because it shares
            Devanagari structure with Hindi, so the tokenizer can reuse some pieces.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Stat label="Final score" value="11,808.76" hint="1000 / X spread" />
            <Stat label="Vocabulary" value="10,000" hint="required limit" />
            <Stat label="Languages" value="4" hint="en, hi, te, mr" />
            <Stat label="Training rule" value="min 3" hint="learn repeated pieces" />
          </div>
          <div className="mt-5 overflow-hidden rounded-lg border">
            <div className="grid grid-cols-[1.1fr_1fr_1fr] bg-muted/60 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span>Language</span>
              <span>X</span>
              <span>Fertility</span>
            </div>
            {finalMetrics.map((row) => (
              <div
                key={row.lang}
                className="grid grid-cols-[1.1fr_1fr_1fr] border-t px-3 py-2 text-sm"
              >
                <span className="font-medium">{row.lang}</span>
                <span className="font-mono">{row.x.toFixed(6)}</span>
                <span className="font-mono">{row.fertility.toFixed(4)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border bg-card p-5">
          <h3 className="text-lg font-semibold">Final formula</h3>
          <div className="mt-4 rounded-lg border bg-muted/45 p-4 font-mono text-sm">
            <div>largest X = 0.207660</div>
            <div>smallest X = 0.122977</div>
            <div>spread = 0.084683</div>
            <div className="mt-2 font-semibold">score = 1000 / spread</div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Fertility tax also matters: <b className="text-foreground">2.4921 / 1.4617 = 1.7049x</b>.
          </p>
        </div>
      </div>
    </Section>
  )
}

function TokenizerSection() {
  return (
    <Section eyebrow="Tokenizer" title="Type text and see the tokenizer cut it">
      <LiveTokenizerLab />
    </Section>
  )
}

function AchievementSection() {
  return (
    <Section eyebrow="Was this achieved?" title="Three tokenizer runs explain the result">
      <div className="grid gap-4 lg:grid-cols-3">
        {tokenizerChoices.map((choice) => (
          <div key={choice.id} className="rounded-lg border bg-card p-5">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">{choice.label}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{choice.description}</p>
              </div>
              <HugeiconsIcon icon={choice.id === "score-hack" ? CodeIcon : CheckmarkCircle02Icon} size={20} />
            </div>
            <div className="grid gap-2">
              <Stat label="Score" value={choice.score} />
              <Stat label="Fertility tax" value={choice.fertilityTax} />
              <Stat label="Merges" value={choice.mergeCount} />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <DownloadLink tokenizer={choice.id} file="tokenizer.json" />
              <DownloadLink tokenizer={choice.id} file="merges.txt" />
              <DownloadLink tokenizer={choice.id} file="vocab.json" />
              <DownloadLink tokenizer={choice.id} file="metrics.json" />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-lg border bg-muted/45 p-4 text-sm leading-relaxed text-muted-foreground">
        The final run is the submission. The microscope run explains the idea in a smaller
        setting. The score-hack run shows the formula can be pushed further, but the
        tokenizer becomes less attractive because fertility gets worse.
      </div>
    </Section>
  )
}

function BrahmicSection() {
  return (
    <Section eyebrow="Reference" title="What BrahmicTokenizer taught us">
      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="rounded-lg border bg-card p-5">
          <p className="text-sm leading-relaxed text-muted-foreground">
            BrahmicTokenizer-131K is the production-grade reference: a real tokenizer release
            with a large vocabulary, merge list, verification scripts, and fertility
            evaluation. We did not bundle it live because its artifact is large. We used it
            as the design reference.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Stat label="Vocabulary" value="131,072" />
            <Stat label="Merge entries" value="301,398" />
            <Stat label="Mean Brahmic fertility" value="2.84" />
            <Stat label="Comparator fertility" value="4.87" hint="Tekken/Sarvam-m" />
          </div>
        </div>
        <div className="rounded-lg border bg-card p-5">
          <h3 className="text-lg font-semibold">Links</h3>
          <div className="mt-4 grid gap-2">
            <a className="rounded-md border px-3 py-2 text-sm font-semibold hover:bg-muted" href="https://github.com/theschoolofai/BrahmicTokenizer-131K" target="_blank" rel="noreferrer">
              GitHub repo
            </a>
            <a className="rounded-md border px-3 py-2 text-sm font-semibold hover:bg-muted" href="https://arxiv.org/abs/2605.29379" target="_blank" rel="noreferrer">
              Paper
            </a>
            <a className="rounded-md border px-3 py-2 text-sm font-semibold hover:bg-muted" href="https://huggingface.co/theschoolofai/BrahmicTokenizer-131K" target="_blank" rel="noreferrer">
              Hugging Face artifact
            </a>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Careful claim: our 10K tokenizer beats the assignment score on this tiny dataset.
            It is not generally better than BrahmicTokenizer.
          </p>
        </div>
      </div>
    </Section>
  )
}

export function TokenizerTutorialPage() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 p-4 pb-28 md:p-6">
      <header className="border-b pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          ERA V5 · Session 2
        </p>
        <h1 className="mt-3 text-balance text-3xl font-semibold tracking-normal md:text-5xl">
          Tokenizer assignment POC
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">
          A result-first walkthrough: final score, live tokenizer, downloadable files, and
          what we borrowed from BrahmicTokenizer.
        </p>
      </header>
      <ResultSection />
      <TokenizerSection />
      <AchievementSection />
      <BrahmicSection />
    </div>
  )
}
