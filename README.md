# TSAI ERA V5 Session 2 Tokenizer Demo

One-page Next.js tutorial for the Week 2 tokenizer assignment.

The page shows:

- Final assignment score: `11,808.76`
- Live tokenizer lab for three saved tokenizer artifacts
- Download buttons for `tokenizer.json`, `vocab.json`, `merges.txt`, and `metrics.json`
- A short BrahmicTokenizer reference section with source links

## Run locally

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

## Build

```bash
pnpm typecheck
pnpm build
```

## Tokenizer artifacts

Artifacts are committed under `public/tokenizers/`:

- `final-4lang`: English, Hindi, Telugu, Marathi, 10K vocab, final submission POC
- `hindi-microscope`: English + Hindi experiment
- `score-hack`: highest sweep score experiment
