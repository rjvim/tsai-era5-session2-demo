# Agent Instructions

This repo is the TSAI ERA V5 Session 2 tokenizer assignment demo.

## The submission

One tokenizer: `public/tokenizers/final/`, trained by
`../tokenizer-core/scripts/train_budgeted_bpe.py` (per-language
quota-budgeted BPE — train each language's own BPE against a reserved
vocab quota, then union into one shared vocabulary; see `src/demos.tsx`
§3 for the method, adapted from BrahmicTokenizer-131K's script-slot
budgeting over `o200k_base`).

`X_language = total_tokens / total_words` (fertility). English
`X1 = 1.1887` (target: ≤ 1.2 — cleared). Score `1,333.15`. Vocabulary
`9,984 / 10,000`, zero padded tokens. Do not introduce a bounded ratio
like `unique_tokens_used / total_tokens` — it can never exceed 1 and can
never satisfy the assignment's own English checkpoint (~1.2–1.6); this is
covered in `src/demos.tsx` §1–§2.

There is only one tokenizer version in this app. Do not add a "v1 vs v2"
or "before/after" comparison UI, and do not reintroduce old artifacts
(`final-4lang`, `hindi-microscope`, `score-hack`) as selectable options —
they were removed. The write-up (§2, §4) discusses rejected approaches
(naive joint training, a naive merge union) as design reasoning, not as
a history of past submissions.

## Product Shape

- Keep it as one continuous page. Do not restore chapter navigation.
- Order: final score → live tokenizer demo → downloadable artifacts →
  then the full write-up (abstract, problem statement, why naive joint
  training misses the target, method, union-step validation, results,
  independent reproducibility, limitations, conclusion).
- Audience is an expert reader (the tutor, who built BrahmicTokenizer-131K),
  not a beginner. Prefer complete, scientific-register prose over
  compressed bullet points once past the Result/Demo/Downloads section.
  Length is not a problem; an incomplete or imprecise account is.
- Frame every technical finding (e.g. the merge-rank collision in §4) as
  part of validating the delivered tokenizer, not as "a mistake we made" —
  no dramatized "defect in our own work" framing, no comparison scores
  from a prior/other version. State what was checked, what would have
  gone wrong, and how it was verified fixed, plainly and briefly.

## Content Rules

- Be explicit about the submission: score `1,333.15`, English
  `X1 = 1.1887`, vocab `9,984/10,000`, zero padding.
- Always distinguish assignment score from production tokenizer quality.
- Say "BrahmicTokenizer" (or "BrahmicTokenizer-131K") exactly; do not
  rename it. It is cited as the source of the script-budgeting method,
  not just listed as a reference link.
- Keep the BrahmicTokenizer references as citations with links, not a
  live bundled tokenizer (its artifact is too large to ship here).

## UI Rules

- Keep controls compact.
- Use icons on utility actions, especially downloads and global controls.
- Keep download buttons visible for `tokenizer.json`, `vocab.json`,
  `merges.txt`, and `metrics.json`.
- Use the shadcn `Sheet` component to browse the full vocabulary list
  (searchable) rather than dumping thousands of tokens inline.
- Support light and dark theme.

## Technical Rules

- This is a Next.js app.
- Do not add a Vite `dist` deployment config.
- The tokenizer artifact lives at `public/tokenizers/final/`
  (`tokenizer.json`, `vocab.json`, `merges.txt`, `metrics.json`), copied
  from `../tokenizer-core/outputs/final/` — if that folder is retrained,
  re-copy the four files here to keep the demo in sync.
- `public/tokenizer-core.zip` is the downloadable source bundle
  (script + data + README, no prebuilt outputs) — re-zip
  `../tokenizer-core` (excluding `outputs/`) if the training script or
  data changes.
- Server-side encoding lives in `src/lib/server-tokenizer.ts`.
  `TokenizerName` is a single-value type (`"final"`) — do not widen it
  back into a multi-version union.
- The live tokenizer API route is `src/app/api/tokenize/route.ts`.
- The vocabulary browser is `src/components/vocab-sheet.tsx`.
