import fs from "node:fs"
import path from "node:path"

export type TokenizerName = "faithful"

type LoadedTokenizer = {
  vocab: Map<string, number>
  reverseVocab: Map<number, string>
  merges: Array<[string, string]>
  vocabSize: number
  mergeCount: number
}

const cache = new Map<TokenizerName, LoadedTokenizer>()

// A faithful unit is one contiguous letter/mark/number run, or one lone
// punctuation/symbol character -- the assignment's own fertility
// denominator. Mirrors tokenizer-core/scripts/evaluate_tokenizer.py's
// `regex` (Python) pattern; JS's native \p{} Unicode property escapes
// (ES2018+) cover the same ground without a third-party dependency.
const FAITHFUL_UNIT_RE = /[\p{L}\p{M}\p{N}]+|[\p{P}\p{S}]/gu

function artifactDir(name: TokenizerName) {
  return path.join(process.cwd(), "public", "tokenizers", name)
}

// NFKC only -- no manual whitespace collapsing. The trained tokenizer's
// Metaspace pre-tokenizer owns whitespace segmentation on its own terms
// (each literal space is its own boundary marker, consecutive spaces are
// NOT collapsed); doing it again here would silently diverge this
// reimplementation's encode behavior from the real tokenizer.json.
function normalize(text: string) {
  return text.normalize("NFKC")
}

function loadTokenizer(name: TokenizerName): LoadedTokenizer {
  const cached = cache.get(name)
  if (cached) return cached

  const dir = artifactDir(name)
  // Read merges from tokenizer.json's own "model.merges" array, NOT the
  // plain-text merges.txt: this corpus contains multi-newline runs as
  // learned tokens (e.g. "\n\n", from Markdown paragraph breaks), and a
  // merge pair like ["\n", "\n"] is unrepresentable in a "left right"
  // newline-delimited text file -- it silently corrupts line-based
  // parsing. tokenizer.json's JSON array has no such ambiguity.
  const data = JSON.parse(fs.readFileSync(path.join(dir, "tokenizer.json"), "utf8")) as {
    model: { vocab: Record<string, number>; merges: Array<[string, string] | string> }
  }
  const merges = data.model.merges.map((m): [string, string] =>
    Array.isArray(m) ? [m[0], m[1]] : (m.split(" ") as [string, string])
  )

  const vocab = new Map(Object.entries(data.model.vocab))
  const reverseVocab = new Map(Array.from(vocab, ([token, id]) => [id, token] as const))

  const loaded = {
    vocab,
    reverseVocab,
    merges,
    vocabSize: vocab.size,
    mergeCount: merges.length,
  }
  cache.set(name, loaded)
  return loaded
}

function mergePieces(pieces: string[], left: string, right: string) {
  const next: string[] = []
  for (let i = 0; i < pieces.length; i += 1) {
    if (i < pieces.length - 1 && pieces[i] === left && pieces[i + 1] === right) {
      next.push(left + right)
      i += 1
    } else {
      next.push(pieces[i])
    }
  }
  return next
}

function encodeWord(word: string, merges: Array<[string, string]>) {
  let pieces = Array.from(word)
  for (const [left, right] of merges) {
    if (pieces.length < 2) break
    pieces = mergePieces(pieces, left, right)
  }
  return pieces
}

export function encodeWithTokenizer(name: TokenizerName, input: string) {
  const tokenizer = loadTokenizer(name)
  const text = normalize(input)
  const words = text ? text.split(/\s+/).filter(Boolean) : []
  // prepend_scheme="always" guarantees at least one leading boundary
  // marker -- it does not stack an extra one on top of a real leading
  // space. Only synthesize the prefix when the text doesn't already
  // start with one.
  const metaspaceText = text.startsWith(" ")
    ? text.replaceAll(" ", "▁")
    : `▁${text.replaceAll(" ", "▁")}`
  const chunks = metaspaceText.match(/▁[^▁]*/g) ?? []
  const tokens = chunks.flatMap((chunk) => encodeWord(chunk, tokenizer.merges))
  const unk = tokenizer.vocab.get("<unk>") ?? 0
  const ids = tokens.map((token) => tokenizer.vocab.get(token) ?? unk)
  const unkCount = ids.filter((id) => id === unk).length

  const faithfulUnits = (text.match(FAITHFUL_UNIT_RE) ?? []).length

  return {
    tokenizer: name,
    input,
    normalized: text,
    words,
    wordCount: words.length,
    tokens,
    ids,
    tokenCount: tokens.length,
    unkCount,
    faithfulUnits,
    fertility: faithfulUnits ? tokens.length / faithfulUnits : 0,
    vocabSize: tokenizer.vocabSize,
    mergeCount: tokenizer.mergeCount,
  }
}

// Mirrors the real Metaspace decoder: replace every "▁" with a literal
// space, except the very first token -- if it starts with "▁", that one
// marker is a synthetic word-boundary added at encode time
// (prepend_scheme="always"), not part of the original text, so it's
// dropped rather than turned into a space. Verified token-for-token
// against `Tokenizer.from_file(...).decode(ids, skip_special_tokens=False)`
// on the real tokenizer.json for both plain and whitespace-heavy samples.
export function decodeWithTokenizer(name: TokenizerName, ids: number[]) {
  const tokenizer = loadTokenizer(name)
  const tokens = ids.map((id) => tokenizer.reverseVocab.get(id) ?? "<unk>")
  const pieces = tokens.map((token, index) => {
    if (index === 0 && token.startsWith("▁")) {
      return token.slice(1).replaceAll("▁", " ")
    }
    return token.replaceAll("▁", " ")
  })
  return pieces.join("")
}

function stripWhitespace(text: string) {
  return text.replace(/\s+/gu, "")
}

export function roundtripWithTokenizer(name: TokenizerName, input: string) {
  const encoded = encodeWithTokenizer(name, input)
  const decoded = decodeWithTokenizer(name, encoded.ids)
  const faithful = encoded.unkCount === 0 && stripWhitespace(decoded) === stripWhitespace(encoded.normalized)
  return { ...encoded, decoded, faithful }
}
