# Content Audit

Current app shape: one page, top to bottom.

## 1. Result

The first section leads with the final assignment result:

- Score: `11,808.76`
- Vocabulary: `10,000`
- Languages: English, Hindi, Telugu, Marathi
- Training rule: `min_frequency=3`
- Formula: `score = 1000 / (largest X - smallest X)`
- Fertility tax: `2.4921 / 1.4617 = 1.7049x`

Purpose: show the outcome first, then explain the evidence.

## 2. Tokenizer

The live lab lets the viewer choose one of three tokenizers:

- Final 4-language POC
- Hindi microscope
- Highest sweep score

It accepts typed text, has an Examples dropdown, and shows:

- Words
- Token pieces
- Token IDs
- Token count
- Word count
- Fertility for the current text
- X for the current text
- Unique IDs
- Vocab and merge count

Purpose: prove that "tokenizer" means a real artifact that turns text into tokens and IDs.

## 3. Was This Achieved?

The third section compares all three saved tokenizer artifacts:

- Final 4-language POC: actual submission run
- Hindi microscope: smaller experiment that made the idea clear
- Highest sweep score: hacky sweep winner that scores high but worsens fertility

Each card has direct download buttons for:

- `tokenizer.json`
- `vocab.json`
- `merges.txt`
- `metrics.json`

Purpose: make the assignment evidence downloadable, not just described.

## 4. BrahmicTokenizer Reference

The final section explains BrahmicTokenizer-131K as the production reference:

- Large real tokenizer release
- Vocabulary, merge list, verification scripts, fertility evaluation
- Production-grade, not just an assignment POC

It links to:

- GitHub
- arXiv paper
- Hugging Face artifact

Purpose: be honest. Our 10K POC beats the assignment score on this tiny corpus; it is not a general replacement for BrahmicTokenizer.
