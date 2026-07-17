import { NextResponse } from "next/server"

import { encodeWithTokenizer, roundtripWithTokenizer, type TokenizerName } from "@/lib/server-tokenizer"

const tokenizerNames = new Set(["faithful"])

export async function POST(request: Request) {
  const body = (await request.json()) as { tokenizer?: string; text?: string; roundtrip?: boolean }
  const tokenizer = body.tokenizer ?? "faithful"
  const text = body.text ?? ""

  if (!tokenizerNames.has(tokenizer)) {
    return NextResponse.json({ error: "unknown tokenizer" }, { status: 400 })
  }

  const name = tokenizer as TokenizerName
  const result = body.roundtrip
    ? roundtripWithTokenizer(name, text)
    : encodeWithTokenizer(name, text)

  return NextResponse.json(result)
}
