import fs from "node:fs"
import path from "node:path"

export type TokenizerName = "final-4lang" | "hindi-microscope" | "score-hack"

type LoadedTokenizer = {
  vocab: Map<string, number>
  merges: Array<[string, string]>
  vocabSize: number
  mergeCount: number
}

const cache = new Map<TokenizerName, LoadedTokenizer>()

function artifactDir(name: TokenizerName) {
  return path.join(process.cwd(), "public", "tokenizers", name)
}

function normalize(text: string) {
  return text.normalize("NFC").replace(/\s+/g, " ").trim()
}

function loadTokenizer(name: TokenizerName): LoadedTokenizer {
  const cached = cache.get(name)
  if (cached) return cached

  const dir = artifactDir(name)
  const vocabObject = JSON.parse(fs.readFileSync(path.join(dir, "vocab.json"), "utf8")) as Record<
    string,
    number
  >
  const merges = fs
    .readFileSync(path.join(dir, "merges.txt"), "utf8")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [left, right] = line.split(" ")
      return [left, right] as [string, string]
    })

  const loaded = {
    vocab: new Map(Object.entries(vocabObject)),
    merges,
    vocabSize: Object.keys(vocabObject).length,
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
  const words = text ? text.split(/\s+/) : []
  const metaspaceText = `▁${text.replaceAll(" ", "▁")}`
  const chunks = metaspaceText.match(/▁[^▁]*/g) ?? []
  const tokens = chunks.flatMap((chunk) => encodeWord(chunk, tokenizer.merges))
  const unk = tokenizer.vocab.get("<unk>") ?? 0
  const ids = tokens.map((token) => tokenizer.vocab.get(token) ?? unk)
  const uniqueIds = new Set(ids)

  return {
    tokenizer: name,
    input,
    normalized: text,
    words,
    wordCount: words.length,
    tokens,
    ids,
    tokenCount: tokens.length,
    uniqueCount: uniqueIds.size,
    x: tokens.length ? uniqueIds.size / tokens.length : 0,
    fertility: words.length ? tokens.length / words.length : 0,
    vocabSize: tokenizer.vocabSize,
    mergeCount: tokenizer.mergeCount,
  }
}
