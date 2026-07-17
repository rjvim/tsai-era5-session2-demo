# Agent Instructions

This repo is the TSAI ERA V5 Session 2 tokenizer assignment demo.

## The submission

One tokenizer: `public/tokenizers/faithful/`, trained by
`../tokenizer-core/scripts/train_tokenizer.py` (single joint `BpeTrainer`
over a weighted mixture of all four corpora — English ×3, Hindi ×4,
Telugu ×4, Marathi ×2 — not per-language quotas unioned afterward; see
`src/demos.tsx` §2 for the method). Corpus is built by
`../tokenizer-core/scripts/build_wiki_faithful_markdown.py`, which fetches
Wikipedia's REST API (full Parsoid HTML) and converts to Markdown without
stripping links, citation anchors, tables, image links, navboxes, or
categories — this is what the assignment's faithfulness requirement
depends on, since a character absent from training data can never be
reproduced at decode time.

`fertility(lang) = tokens / faithful_units` (a faithful unit is one
contiguous letter/mark/number run, or one lone punctuation/symbol
character). All four languages clear the 1.2 threshold with wide margin
(0.569–0.789). Raw score `4,562.66`; Hindi penalty factor `1.000000`
(Hindi is nowhere near the 1.2 boundary), so Hindi-adjusted score is also
`4,562.66`. Vocabulary `10,000 / 10,000`, zero padded tokens.

The binding requirement is the faithfulness gate: `decode(encode(text))`
must preserve every visible non-whitespace character of the input. This
is checked directly by `../tokenizer-core/scripts/evaluate_tokenizer.py`
(full-corpus roundtrip + an adversarial held-out list, decoded with
`skip_special_tokens=False` so an unresolved token surfaces visibly
instead of being silently dropped), not assumed. Do not present this gate
as satisfied without pointing at that check.

There is only one tokenizer version in this app. Do not add a "v1 vs v2"
or "before/after" comparison UI. The write-up (§2–§4) discusses design
choices (why alphabet coverage requires a Markdown-faithful corpus, why
joint weighted training rather than per-language quotas) as engineering
reasoning, not as a history of past submissions or prior grading
attempts — do not reference "the old build," "a previous submission," or
similar framing anywhere in the page content.

## Product Shape

- Keep it as one continuous page. Do not restore chapter navigation.
- Order: final score → live tokenizer demo (which also proves the
  roundtrip live) → downloadable artifacts → then the full write-up
  (abstract, problem statement, method, result in full, the faithfulness
  gate, independent reproducibility, limitations, conclusion).
- Audience is an expert reader (the tutor), not a beginner. Prefer
  complete, scientific-register prose over compressed bullet points once
  past the Result/Demo/Downloads section. Length is not a problem; an
  incomplete or imprecise account is.
- State what was checked and how it was verified, plainly — no
  dramatized "defect found" framing, no comparison scores from a prior or
  other version.

## Content Rules

- Be explicit about the submission: raw score `4,562.66`, Hindi-adjusted
  score `4,562.66` (penalty `1.000000`), vocab `10,000/10,000`, zero
  padding, all four fertility values in `[0.569, 0.789]`.
- Always distinguish assignment score from production tokenizer quality.
- The one documented, non-obvious property worth stating plainly: NFKC
  (the tokenizer's declared normalizer) legitimately folds a small class
  of compatibility characters (e.g. the double-prime arc-second mark
  `″` → `′′`) — faithfulness is judged against the NFKC-normalized
  reference text, and this is measured and reported explicitly in
  `metrics.json`, not glossed over.

## UI Rules

- Keep controls compact.
- Use icons on utility actions, especially downloads and global controls.
- Keep download buttons visible for `tokenizer.json`, `vocab.json`,
  `merges.txt`, and `metrics.json`.
- The live demo always requests `roundtrip: true` and shows the decoded
  output plus a faithful/not-faithful verdict, not just token count.
- Use the shadcn `Sheet` component to browse the full vocabulary list
  (searchable) rather than dumping thousands of tokens inline.
- Support light and dark theme.

## Technical Rules

- This is a Next.js app.
- Do not add a Vite `dist` deployment config.
- The tokenizer artifact lives at `public/tokenizers/faithful/`
  (`tokenizer.json`, `vocab.json`, `merges.txt`, `metrics.json`), copied
  from `../tokenizer-core/outputs/faithful/` — if that folder is
  retrained, re-copy the four files here to keep the demo in sync.
- `public/tokenizer-core.zip` is built from `../tokenizer-core/submission/`
  — a flat, self-contained folder (`tokenizer.json`, `metrics.json`, the
  three scripts, `corpus/`, `requirements.txt`, `README.md`, no nested
  `scripts/`/`outputs/` layout) that deliberately mirrors the instructor's
  own reference-solution folder structure, so the same commands
  (`python build_wiki_faithful_markdown.py`, `python train_tokenizer.py`,
  `python evaluate_tokenizer.py`, no flags) work with zero adaptation. If
  the tokenizer is retrained, re-copy `tokenizer.json`/`metrics.json` into
  `submission/` and re-zip `submission/` (not the whole `tokenizer-core/`
  dev tree — that still has the historical `scripts/`/`outputs/`/`data/`
  layout, which is not what ships to the grader).
- Server-side encoding lives in `src/lib/server-tokenizer.ts`.
  `TokenizerName` is a single-value type (`"faithful"`) — do not widen it
  back into a multi-version union. Merges are loaded from
  `tokenizer.json`'s own `model.merges` array, NOT a plain-text
  `merges.txt` — this corpus contains multi-newline runs as learned
  tokens (e.g. `"\n\n"`), and a merge pair like `["\n", "\n"]` is
  unrepresentable in a "left right"-per-line text file. Do not switch the
  loader back to parsing `merges.txt`.
- The Metaspace pre-tokenizer only treats a literal ASCII space as a
  word-boundary marker (not tabs or newlines), and `prepend_scheme="always"`
  only synthesizes a leading `▁` when the text doesn't already start with
  one — don't reintroduce an unconditional prefix, it double-counts
  leading whitespace.
- The live tokenizer API route is `src/app/api/tokenize/route.ts` — pass
  `roundtrip: true` to get `decoded`/`faithful` back alongside the encode
  result.
- The vocabulary browser is `src/components/vocab-sheet.tsx`.
