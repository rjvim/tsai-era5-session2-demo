# Agent Instructions

This repo is the TSAI ERA V5 Session 2 tokenizer assignment demo.

## Product Shape

- Keep it as one continuous page.
- Do not restore chapter navigation.
- Lead with the final score, then show the live tokenizer, then the downloadable artifacts, then BrahmicTokenizer.
- The app is a beginner-facing proof of concept, not a full Session 2 lecture.

## Content Rules

- Be explicit that the final submission is `final-4lang`, score `11,808.76`.
- Show all three tokenizer artifacts: `final-4lang`, `hindi-microscope`, and `score-hack`.
- Always distinguish assignment score from production tokenizer quality.
- Say "BrahmicTokenizer" exactly; do not rename it.
- Keep the BrahmicTokenizer section as reference material with links, not a live bundled tokenizer.

## UI Rules

- Keep controls compact.
- Use icons on utility actions, especially downloads and global controls.
- Keep download buttons visible for `tokenizer.json`, `vocab.json`, `merges.txt`, and `metrics.json`.
- Support light and dark theme.
- Do not add explanatory walls of text where a metric, token list, or artifact link can make the point.

## Technical Rules

- This is a Next.js app.
- Do not add a Vite `dist` deployment config.
- Tokenizer artifacts live under `public/tokenizers/`.
- Server-side encoding lives in `src/lib/server-tokenizer.ts`.
- The live tokenizer API route is `src/app/api/tokenize/route.ts`.
