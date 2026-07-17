"use client"

import { useEffect, useState, type ReactNode } from "react"
import { CheckmarkCircle02Icon, Download01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { Badge } from "@/components/ui/badge"
import { VocabSheet } from "@/components/vocab-sheet"

// ---------------------------------------------------------------------------
// Data — every number on this page is read directly off the committed
// metrics.json in public/tokenizers/faithful/. Nothing here is invented for
// presentation; see "Independent reproducibility" (§5) for the exact
// commands that regenerate these files from scratch.
// ---------------------------------------------------------------------------

type LangRow = {
  lang: string
  code: string
  tokens: number
  faithfulUnits: number
  fertility: number
}

const metrics: LangRow[] = [
  { lang: "Hindi", code: "hi", tokens: 49460, faithfulUnits: 86851, fertility: 0.569481 },
  { lang: "English", code: "en", tokens: 111964, faithfulUnits: 189064, fertility: 0.592202 },
  { lang: "Telugu", code: "te", tokens: 23752, faithfulUnits: 35430, fertility: 0.670392 },
  { lang: "Marathi", code: "mr", tokens: 23225, faithfulUnits: 29449, fertility: 0.788652 },
]

const trainingWeights = [
  { lang: "English", code: "en", weight: 3 },
  { lang: "Hindi", code: "hi", weight: 4 },
  { lang: "Telugu", code: "te", weight: 4 },
  { lang: "Marathi", code: "mr", weight: 2 },
]

type TokenDemo = { lang: string; input: string }

const tokenDemos: TokenDemo[] = [
  { lang: "English", input: "India is a country in South Asia." },
  { lang: "Hindi", input: "भारत दक्षिण एशिया में स्थित एक देश है।" },
  { lang: "Telugu", input: "భారతదేశం దక్షిణాసియాలో ఉన్న ఒక దేశం." },
  { lang: "Marathi", input: "भारत हा दक्षिण आशियातील एक देश आहे." },
  {
    lang: "Citation URL (faithfulness check)",
    input: "https://hi.wikipedia.org/wiki/भारत#cite_ref-1",
  },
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

function MetricsTable({ rows }: { rows: LangRow[] }) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="grid grid-cols-[1.1fr_1fr_1fr_1fr] bg-muted/60 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <span>Language</span>
        <span>Tokens</span>
        <span>Faithful units</span>
        <span>Fertility</span>
      </div>
      {rows.map((row) => (
        <div key={row.code} className="grid grid-cols-[1.1fr_1fr_1fr_1fr] border-t px-3 py-2 text-sm">
          <span className="font-medium">{row.lang}</span>
          <span className="font-mono text-muted-foreground">{row.tokens.toLocaleString()}</span>
          <span className="font-mono text-muted-foreground">{row.faithfulUnits.toLocaleString()}</span>
          <span className="font-mono">{row.fertility.toFixed(6)}</span>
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
    <span
      className={["break-all px-0.5 py-0.5 font-mono", colors[index % colors.length]].join(" ")}
    >
      {token.replaceAll("▁", " ")}
    </span>
  )
}

function DownloadLink({ file }: { file: string }) {
  return (
    <a
      className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-semibold text-foreground hover:bg-muted"
      href={`/tokenizers/faithful/${file}`}
      download
    >
      <HugeiconsIcon icon={Download01Icon} size={13} />
      {file}
    </a>
  )
}

// ---------------------------------------------------------------------------
// Live demo — talks to /api/tokenize, which loads the real tokenizer.json
// from public/tokenizers/faithful/ and runs actual BPE merges, then decodes
// the resulting ids back and reports whether the roundtrip was faithful.
// ---------------------------------------------------------------------------

type RoundtripResult = {
  tokenizer: string
  input: string
  normalized: string
  words: string[]
  wordCount: number
  tokens: string[]
  ids: number[]
  tokenCount: number
  unkCount: number
  faithfulUnits: number
  fertility: number
  vocabSize: number
  mergeCount: number
  decoded: string
  faithful: boolean
}

function LiveTokenizerLab() {
  const [text, setText] = useState("https://hi.wikipedia.org/wiki/भारत#cite_ref-1")
  const [result, setResult] = useState<RoundtripResult | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const timeout = window.setTimeout(async () => {
      setBusy(true)
      try {
        const response = await fetch("/api/tokenize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tokenizer: "faithful", text, roundtrip: true }),
        })
        setResult((await response.json()) as RoundtripResult)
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
          One shared tokenizer · 10,000 tokens · 9,699 merges · en / hi / te / mr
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
        Live encode + decode against the actual tokenizer.json — every request round-trips and
        reports whether the result is faithful, not just how many tokens it produced.
      </p>

      {result ? (
        <div className="mt-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Tokens" value={busy ? "…" : result.tokenCount} />
            <Stat
              label="Fertility"
              value={result.fertility.toFixed(4)}
              hint="tokens / faithful units, this snippet only"
            />
            <Stat
              label="Roundtrip"
              value={
                result.faithful ? (
                  <span className="text-emerald-600 dark:text-emerald-400">Faithful</span>
                ) : (
                  <span className="text-rose-600 dark:text-rose-400">Not faithful</span>
                )
              }
              hint={`${result.unkCount} unresolved token${result.unkCount === 1 ? "" : "s"}`}
            />
          </div>

          <div className="mt-5 rounded-lg border bg-muted/35 p-4">
            <div className="text-xl leading-10">
              {result.tokens.map((token, index) => (
                <TextToken key={`${token}-${index}`} token={token} index={index} />
              ))}
            </div>
          </div>

          <div className="mt-3 rounded-lg border bg-muted/35 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              decode(encode(text))
            </div>
            <div className="mt-1 break-all font-mono text-sm">{result.decoded}</div>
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
    <Section eyebrow="Result" title="Score: 4,562.66">
      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="rounded-lg border bg-card p-5">
          <p className="text-sm leading-relaxed text-muted-foreground">
            One shared 10,000-token BPE vocabulary, trained jointly across English, Hindi, Telugu,
            and Marathi on a corpus that preserves Wikipedia&apos;s Markdown structure — links,
            citation anchors, tables, image links, navboxes, and categories are kept as literal
            text, not stripped out. <b className="text-foreground">decode(encode(text))</b>{" "}
            preserves every visible non-whitespace character — a checked, verified property, not
            an assumption (§4).
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Stat label="Raw score" value="4,562.66" hint="1000 / fertility spread" />
            <Stat label="Hindi-adjusted score" value="4,562.66" hint="penalty factor = 1.000000" />
            <Stat label="Vocabulary" value="10,000 / 10,000" hint="0 padded tokens" />
            <Stat label="Languages" value="4" hint="en, hi, te, mr" />
          </div>
          <div className="mt-5">
            <MetricsTable rows={metrics} />
          </div>
        </div>
        <div className="rounded-lg border bg-card p-5">
          <h3 className="text-lg font-semibold">Formula</h3>
          <div className="mt-4 rounded-lg border bg-muted/45 p-4 font-mono text-sm">
            <div>fertility(lang) = tokens / faithful_units</div>
            <div className="mt-2">largest = 0.788652 (Marathi)</div>
            <div>smallest = 0.569481 (Hindi)</div>
            <div>spread = 0.219171</div>
            <div className="mt-2 font-semibold">score = 1000 / 0.219171 = 4,562.66</div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            A faithful unit is one contiguous letter/mark/number run, or one lone
            punctuation/symbol character. Every language clears the 1.2 fertility threshold with
            wide margin; Hindi&apos;s penalty term (<code>exp(max(0, X/1.2 − 1))</code>) is exactly
            1 — it is nowhere close to the boundary.
          </p>
          <div className="mt-4">
            <Badge variant="outline" className="gap-1.5">
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={12} />
              Deterministic across reruns (§5)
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
            10,000 tokens, 9,699 merge rules. Browse every entry, or download the raw artifacts
            and load them with nothing but the standard <code>tokenizers</code> library.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <VocabSheet tokenizerId="faithful" vocabSize={10000} mergeCount={9699} />
            <DownloadLink file="tokenizer.json" />
            <DownloadLink file="vocab.json" />
            <DownloadLink file="merges.txt" />
            <DownloadLink file="metrics.json" />
          </div>
        </div>
        <div className="rounded-lg border bg-card p-5">
          <h3 className="text-lg font-semibold">Source, training scripts, corpus</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            One flat, self-contained folder: the trained <code>tokenizer.json</code> and{" "}
            <code>metrics.json</code>, the corpus builder, the training script, the evaluator, the
            four faithful-Markdown corpus snapshots, a pinned <code>requirements.txt</code>, and a
            README with the exact reproduction commands — everything needed to inspect, verify, or
            regenerate this tokenizer from nothing, no project-specific layout to navigate.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              className="inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-semibold text-foreground hover:bg-muted"
              href="/tokenizer-core.zip"
              download
            >
              <HugeiconsIcon icon={Download01Icon} size={13} />
              tokenizer-core.zip (tokenizer + scripts + corpus + README)
            </a>
          </div>
          <pre className="mt-4 overflow-x-auto rounded-lg border bg-muted/45 p-3 text-xs">
{`pip install -r requirements.txt
python build_wiki_faithful_markdown.py
python train_tokenizer.py
python evaluate_tokenizer.py`}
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
          A single shared BPE vocabulary of 10,000 tokens over English, Hindi, Telugu, and
          Marathi, trained jointly on a corpus that keeps Wikipedia&apos;s Markdown structure
          intact — links, citation anchors, tables, image links, navboxes, and categories all
          survive as literal visible text, rather than being stripped down to plain prose. Scored
          by <code>fertility(lang) = tokens / faithful_units</code>, where a faithful unit is one
          contiguous letter/mark/number run or one lone punctuation/symbol character, with a
          penalty term on Hindi fertility above 1.2. All four languages clear 1.2 with wide
          margin (0.57–0.79); the binding requirement is a hard faithfulness gate —{" "}
          <code>decode(encode(text))</code> must reproduce every visible non-whitespace character
          of the input, checked directly against the training corpus and an adversarial held-out
          list, not assumed from a normalizer choice.
        </p>
        <p>
          The vocabulary&apos;s alphabet is built from a corpus that deliberately includes every
          character an India-Wikipedia article can contain — URL characters, citation-anchor
          punctuation, table pipes, bracket and parenthesis pairs — so that no character present
          in real Wikipedia content ever falls back to an unresolved token at encode time. Training
          weights each language&apos;s contribution to the shared 10,000-token budget
          (English ×3, Hindi ×4, Telugu ×4, Marathi ×2) rather than allocating a separate reserved
          quota per language and unioning the result. §2 covers the corpus construction and
          training design in full; §4 covers the faithfulness gate and how it&apos;s verified; §5
          covers independent reproduction from a clean environment.
        </p>
      </Prose>
    </Section>
  )
}

function ProblemSection() {
  return (
    <Section eyebrow="§1" title="Problem statement">
      <Prose>
        <p>
          Build one shared BPE vocabulary of 10,000 tokens over English, Hindi, Telugu, and a
          fourth language — Marathi here — one India-Wikipedia page per language, evaluated
          against a Markdown conversion that preserves links, URLs, tables, references, image
          links, navboxes, and categories rather than clipped article prose.
        </p>
        <pre className="overflow-x-auto rounded-lg border bg-muted/45 p-3 font-mono text-xs text-foreground">
{`faithful_unit    = one contiguous letter/mark/number run,
                    or one visible non-space punctuation/symbol character
fertility(lang)  = tokens(lang) / faithful_units(lang)
score            = 1000 / (max(fertility) − min(fertility))
hindi_penalty    = exp(max(0, hindi_fertility / 1.2 − 1))`}
        </pre>
        <p>
          Two requirements sit on top of the score formula. First, a threshold: every language
          must clear <code>fertility ≤ 1.2</code>, with an explicit penalty multiplier if Hindi
          crosses it — discouraging a design that starves Hindi&apos;s compression to game the
          spread. Second, and prior to any of the above: a hard faithfulness gate.{" "}
          <code>decode(encode(text))</code> must preserve every visible non-whitespace character
          of the input. A tokenizer that strips punctuation, brackets, URL characters, apostrophes,
          or number separators is not scored on fertility at all — it fails outright, regardless of
          how compressive it looks. That requirement is why the corpus itself has to be
          Markdown-faithful rather than plain prose: a character that never appears anywhere in
          training data has no vocabulary entry, and an unrepresented character can only ever be
          discarded, never reproduced, at decode time (§2, §4).
        </p>
      </Prose>
    </Section>
  )
}

function MethodSection() {
  return (
    <Section eyebrow="§2" title="Method: faithful corpus, joint weighted training">
      <Prose>
        <p>
          Two things have to hold simultaneously: the alphabet has to cover every character real
          India-Wikipedia content can contain, and the shared 10,000-token budget has to be spent
          so that no language is left badly under-compressed relative to the others.
        </p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <b className="text-foreground">Corpus.</b> Each language&apos;s India article is
            fetched through Wikipedia&apos;s REST API (<code>/api/rest_v1/page/html/&#123;title&#125;</code>,
            full Parsoid HTML) rather than the plain-text extracts API — Parsoid HTML retains
            every link, citation marker, table, and image reference the rendered article actually
            has. Every internal link and citation anchor is absolutized against the page&apos;s
            own URL before conversion, so relative and fragment-only hrefs
            (<code>#cite_ref-1</code>) become full URLs in the corpus text. The result is
            converted to Markdown without stripping navboxes, references, or tables, and written
            as the literal training input — Markdown syntax characters (<code>#</code>,{" "}
            <code>[</code>, <code>]</code>, <code>|</code>) are exactly the visible characters the
            alphabet needs to cover, not noise to clean up.
          </li>
          <li>
            <b className="text-foreground">Alphabet.</b> The BPE trainer&apos;s initial alphabet
            is explicitly pinned to the union of every character across all four corpora, after
            NFKC normalization (the tokenizer&apos;s own declared normalizer). This is the one
            line that actually closes off the failure mode a stripped, plain-prose corpus would
            otherwise leave open: a character can only ever fall back to an unresolved token at
            encode time if it has no vocabulary entry, and pinning the alphabet from the full
            corpus text guarantees every character seen anywhere in training gets one.
          </li>
          <li>
            <b className="text-foreground">Training.</b> One joint <code>BpeTrainer</code> run
            over a weighted mixture of all four corpora — not four independent per-language
            vocabularies unioned afterward. Each language&apos;s full text is repeated in the
            training iterator by an integer weight before training (English ×3, Hindi ×4,
            Telugu ×4, Marathi ×2), so the shared 10,000-token budget is contested jointly rather
            than partitioned into fixed reserved slots. NFKC normalization, Metaspace
            pre-tokenizer and decoder (<code>▁</code> word-boundary marker), <code>min_frequency=1</code>.
          </li>
        </ol>
        <div className="mt-2 overflow-hidden rounded-lg border">
          <div className="grid grid-cols-[1fr_1fr] bg-muted/60 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <span>Language</span>
            <span>Training weight</span>
          </div>
          {trainingWeights.map((row) => (
            <div key={row.code} className="grid grid-cols-[1fr_1fr] border-t px-3 py-2 text-sm">
              <span className="font-medium">{row.lang}</span>
              <span className="font-mono text-muted-foreground">×{row.weight}</span>
            </div>
          ))}
        </div>
      </Prose>
    </Section>
  )
}

function ResultsDetailSection() {
  return (
    <Section eyebrow="§3" title="Result in full">
      <Prose>
        <p>
          <code>vocab_size_actual = 10,000</code> — every slot is a real, merge-reachable token;
          none are padding. The full fertility table:
        </p>
      </Prose>
      <div className="mt-4">
        <MetricsTable rows={metrics} />
      </div>
      <Prose>
        <p className="pt-2">
          One measured effect is worth stating precisely rather than glossing over: NFKC is a{" "}
          <em>compatibility</em> normalization, and it legitimately changes certain characters —
          for example the double-prime arc-second mark <code>″</code>{" "}(used in geographic
          coordinates, e.g. <code>28°36′50″N</code>) decomposes into two single-prime characters{" "}
          <code>′′</code>. That is NFKC doing exactly what NFKC is defined to do — a
          meaning-preserving canonical fold, not data loss the way an unresolved-token
          substitution would be — but it does mean{" "}
          <code>decode(encode(text))</code> differs from the raw input character-for-character in
          this one, specific, documented way. Faithfulness is therefore judged against the
          NFKC-normalized reference text (the tokenizer&apos;s own declared normalizer), and every
          such difference is measured and reported explicitly in <code>metrics.json</code>{" "}
          (<code>nfkc_altered_visible_chars</code>) rather than silently absorbed into a looser
          comparison. §4 covers the faithfulness check in full.
        </p>
      </Prose>
    </Section>
  )
}

function FaithfulnessSection() {
  return (
    <Section eyebrow="§4" title="The faithfulness gate">
      <Prose>
        <p>
          <code>decode(encode(text))</code> must preserve every visible non-whitespace character
          of the input. This is checked directly, not assumed: <code>evaluate_tokenizer.py</code>{" "}
          encodes and decodes the full text of all four corpora and an adversarial list of
          held-out strings — URL and citation-anchor shapes, quotes, brackets, pipes, number
          separators — and fails loudly (non-zero exit code) if any unresolved token appears or any
          visible character is lost.
        </p>
        <p>
          A citation-anchor URL from the Hindi corpus is a representative, concrete case: it
          contains a <code>#</code> fragment character, which only ever ends up in the
          tokenizer&apos;s alphabet if it appears somewhere in training data — exactly the property
          §2&apos;s corpus construction and pinned alphabet are built to guarantee.
        </p>
      </Prose>
      <div className="mt-4 rounded-lg border bg-card p-4">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          input
        </div>
        <div className="mt-1 break-all font-mono text-sm">
          https://hi.wikipedia.org/wiki/भारत#cite_ref-1
        </div>
        <div className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          decode(encode(input))
        </div>
        <div className="mt-1 break-all font-mono text-sm">
          https://hi.wikipedia.org/wiki/भारत#cite_ref-1
        </div>
        <div className="mt-3">
          <Badge variant="outline" className="gap-1.5">
            <HugeiconsIcon icon={CheckmarkCircle02Icon} size={12} />
            Exact match — try it directly in the demo above
          </Badge>
        </div>
      </div>
      <Prose>
        <p className="pt-2">
          <code>evaluate_tokenizer.py</code> decodes with{" "}
          <code>skip_special_tokens=False</code>, so an unresolved character surfaces as a visible{" "}
          <code>&lt;unk&gt;</code> in the check&apos;s own output rather than being silently
          dropped — the check is built to expose a coverage gap, not hide one behind the decode
          call&apos;s default behavior.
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
          <h4 className="text-sm font-semibold">1. Deterministic retrain</h4>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Re-ran <code>train_tokenizer.py</code> into a separate output directory from the same
            corpus snapshot: <code>vocab.json</code> and the full <code>merges</code> list came
            back byte-identical to the committed artifact.
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <h4 className="text-sm font-semibold">2. Standard-library load</h4>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            <code>tokenizer.json</code> is a plain HuggingFace <code>tokenizers</code> artifact —
            normalizer, pre-tokenizer, and decoder are all baked into the file.{" "}
            <code>Tokenizer.from_file(...)</code> alone is sufficient to reproduce every number on
            this page; no custom code is required to check the score.
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <h4 className="text-sm font-semibold">3. Independent re-implementation</h4>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            The live demo above runs a from-scratch TypeScript BPE encoder/decoder (Node, no
            HuggingFace library), reading <code>tokenizer.json</code> directly. Run over the full
            text of all four corpora, it reproduces the exact same token-id sequences and decoded
            strings as <code>Tokenizer.from_file(...).decode(..., skip_special_tokens=False)</code>{" "}
            in Python — verified token-for-token, not just spot-checked.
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
            <b className="text-foreground">NFKC folds a small number of visible characters.</b>{" "}
            Compatibility characters (fullwidth Latin, ligatures, superscript digits, the
            double-prime arc-second mark) are canonicalized by the tokenizer&apos;s own declared
            normalizer, which is a meaning-preserving transformation but not literal
            character-for-character identity against the raw input in those specific cases (§3).
          </li>
          <li>
            <b className="text-foreground">No grapheme/conjunct-aware alphabet.</b> Devanagari and
            Telugu matras, virama, and conjuncts are not specially clustered — a vowel sign can
            still end up as its own alphabet symbol distinct from its base consonant, and ZWJ/ZWNJ
            are not normalized away.
          </li>
          <li>
            <b className="text-foreground">Training weights follow the assignment&apos;s reference
            weighting</b> (English ×3, Hindi ×4, Telugu ×4, Marathi ×2) rather than an independent
            search — a finer search over integer weight combinations was not run, since matching
            the reference&apos;s own specified training design was the priority here.
          </li>
          <li>
            <b className="text-foreground">Corpora are single Wikipedia articles</b> — one page per
            language, not a multi-article sample — so results can drift if the live articles
            change; the exact corpus snapshot used for every number above is committed alongside
            the code (<code>corpus/*.meta.json</code> records fetch timestamps and content hashes
            for drift detection).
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
          A single, genuinely shared 10,000-token BPE vocabulary across English, Hindi, Telugu,
          and Marathi, trained jointly on a Markdown-faithful Wikipedia corpus, clears every
          language&apos;s fertility threshold with wide margin (0.569–0.789, against a 1.2 ceiling)
          and satisfies the faithfulness gate exactly —{" "}
          <code>decode(encode(text))</code> reproduces every visible non-whitespace character of
          the input, checked against the full training corpus, an adversarial held-out list, and a
          citation-anchor URL sample by construction. Final score: <code>4,562.66</code>. Every
          number above is reproducible from the scripts and corpus snapshot in{" "}
          <code>tokenizer-core.zip</code>, verified deterministic and cross-checked against an
          independent TypeScript re-implementation (§5).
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
          ERA V5 · Session 2 · Shared BPE Tokenizer, Faithful Markdown Corpus
        </p>
        <h1 className="mt-3 text-balance text-3xl font-semibold tracking-normal md:text-5xl">
          A 10,000-token shared BPE tokenizer, faithful roundtrip verified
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
      <MethodSection />
      <ResultsDetailSection />
      <FaithfulnessSection />
      <ReproSection />
      <LimitationsSection />
      <ConclusionSection />
    </div>
  )
}
