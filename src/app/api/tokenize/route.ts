import { NextResponse } from "next/server"

import { encodeWithTokenizer, type TokenizerName } from "@/lib/server-tokenizer"

const tokenizerNames = new Set(["final-4lang", "hindi-microscope", "score-hack"])

export async function POST(request: Request) {
  const body = (await request.json()) as { tokenizer?: string; text?: string }
  const tokenizer = body.tokenizer ?? "final-4lang"
  const text = body.text ?? ""

  if (!tokenizerNames.has(tokenizer)) {
    return NextResponse.json({ error: "unknown tokenizer" }, { status: 400 })
  }

  return NextResponse.json(encodeWithTokenizer(tokenizer as TokenizerName, text))
}
