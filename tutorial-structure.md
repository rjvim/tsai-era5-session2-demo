# Week 2 Tokenizer Tutorial Structure

This app is one continuous assignment page. It should not be split into lessons or chapter navigation.

## Priority Order

1. Result
2. Live tokenizer
3. Proof that the target was achieved, with all three downloadable tokenizers
4. BrahmicTokenizer reference

## What The Page Must Prove

- We trained a shared 10K vocabulary tokenizer.
- We measured the assignment score.
- We produced real tokenizer artifacts.
- We can encode text into words, token pieces, and token IDs.
- We know the difference between this POC and BrahmicTokenizer-131K.

## Three Tokenizers

- `final-4lang`: main submission, score `11,808.76`
- `hindi-microscope`: smaller proof, score `26,440.57`
- `score-hack`: highest sweep score, score `44,748.56`

Each tokenizer should expose:

- `tokenizer.json`
- `vocab.json`
- `merges.txt`
- `metrics.json`

## Tone

Use beginner-friendly language, but keep the technical nouns:

- tokenizer
- vocabulary
- merges
- token IDs
- fertility
- X spread
- Metaspace
- BPE

The page should say clearly when a number is a real result and when a claim is only about this small assignment corpus.
