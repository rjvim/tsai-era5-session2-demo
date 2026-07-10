#!/usr/bin/env python3
"""Standalone loader/encoder for the experimental atomic-hybrid tokenizer.

Self-contained: only needs vocab.json, merges.txt, and atomic_words.json
from outputs/experimental_hybrid/ (or public/tokenizers/experimental-hybrid/
in the web app). No dependency on train_atomic_hybrid.py or any other file
in this repo -- copy this one script plus those three JSON/txt files
anywhere and it works.

This tokenizer is NOT a plain HuggingFace BPE model (see
tokenizer-core/NOTES.md and the "Addendum" section of the web app for why),
so `tokenizers.Tokenizer.from_file(...)` will not load it. Use this instead.

Usage:
    python load_hybrid_tokenizer.py --dir outputs/experimental_hybrid "India is a country."
    python load_hybrid_tokenizer.py --dir outputs/experimental_hybrid --stdin < some_file.txt

Library usage:
    from load_hybrid_tokenizer import HybridTokenizer
    tok = HybridTokenizer.load("outputs/experimental_hybrid")
    tokens = tok.encode("India is a country in South Asia.")
    ids = tok.encode_ids(tokens)
    text = tok.decode(tokens)
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from pathlib import Path

WORD_RE = re.compile(r"\S+")


def normalize(text: str) -> str:
    text = unicodedata.normalize("NFC", text)
    return re.sub(r"\s+", " ", text).strip()


def _merge_pieces(pieces: list[str], left: str, right: str) -> list[str]:
    out: list[str] = []
    i = 0
    while i < len(pieces):
        if i < len(pieces) - 1 and pieces[i] == left and pieces[i + 1] == right:
            out.append(left + right)
            i += 2
        else:
            out.append(pieces[i])
            i += 1
    return out


class HybridTokenizer:
    def __init__(self, vocab: dict[str, int], merges: list[tuple[str, str]], atomic_words: set[str]):
        self.vocab = vocab
        self.merges = merges
        self.atomic_words = atomic_words
        self.id_to_token = {i: t for t, i in vocab.items()}
        self.unk_id = vocab.get("<unk>", 0)

    @classmethod
    def load(cls, directory: str | Path) -> "HybridTokenizer":
        directory = Path(directory)
        vocab = json.loads((directory / "vocab.json").read_text(encoding="utf-8"))
        merges = [
            tuple(line.split(" ", 1))
            for line in (directory / "merges.txt").read_text(encoding="utf-8").splitlines()
            if line
        ]
        atomic_words = set(json.loads((directory / "atomic_words.json").read_text(encoding="utf-8")))
        return cls(vocab, merges, atomic_words)

    def _encode_word(self, word: str) -> list[str]:
        token = f"▁{word}"
        if token in self.atomic_words:
            return [token]
        pieces = list(token)
        for left, right in self.merges:
            if len(pieces) < 2:
                break
            pieces = _merge_pieces(pieces, left, right)
        return pieces

    def encode(self, text: str) -> list[str]:
        text = normalize(text)
        tokens: list[str] = []
        for word in WORD_RE.findall(text):
            tokens.extend(self._encode_word(word))
        return tokens

    def encode_ids(self, tokens: list[str]) -> list[int]:
        return [self.vocab.get(tok, self.unk_id) for tok in tokens]

    def decode(self, tokens: list[str]) -> str:
        return "".join(tok.replace("▁", " ") for tok in tokens).strip()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dir", default="outputs/experimental_hybrid", help="tokenizer artifact directory")
    parser.add_argument("--stdin", action="store_true", help="read text from stdin instead of argv")
    parser.add_argument("text", nargs="*", help="text to tokenize")
    args = parser.parse_args()

    tok = HybridTokenizer.load(args.dir)
    text = sys.stdin.read() if args.stdin else " ".join(args.text)
    if not text.strip():
        parser.error("no input text (pass as an argument or use --stdin)")

    tokens = tok.encode(text)
    ids = tok.encode_ids(tokens)
    decoded = tok.decode(tokens)

    print(f"tokens ({len(tokens)}): {tokens}")
    print(f"ids: {ids}")
    print(f"decoded: {decoded}")
    print(f"roundtrip_ok: {decoded == normalize(text)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
