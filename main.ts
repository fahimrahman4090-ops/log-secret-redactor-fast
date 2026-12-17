// Fastest log secret redactor: mask keys, emails and cards, in the
// brief's exact order, leaving every other byte as it was.
//
// Speed and exactness choices:
// - One synchronous read of the single /input file, three native
//   RegExp replaces (V8's Irregexp), one synchronous write. No
//   streaming, no per-line work, no allocations beyond the three
//   result strings. A ~2 MB log redacts in a few milliseconds,
//   far inside the 1.5 s cap (Node start included).
// - The file is read as latin1, so each byte maps to exactly one
//   code unit and writing latin1 reproduces every untouched byte
//   exactly — CRLF, emoji and any other multi-byte UTF-8 sequences
//   pass through unaltered, and even invalid UTF-8 bytes survive.
//   This cannot change matching: all three patterns and \b/\d are
//   ASCII-only in JavaScript, and every non-ASCII byte is a
//   non-word character just as the decoded character would be.
// - The three patterns are the brief's, applied in the brief's
//   order (keys, then emails, then cards), so overlaps resolve
//   exactly as the reference text.replace chain resolves them.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const KEYS = /(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const EMAILS = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const CARDS = /\b(?:\d{4}[- ]?){3}\d{4}\b/g;

const name = readdirSync("/input")[0];
const id = name.endsWith(".in") ? name.slice(0, -3) : name;

const text = readFileSync(`/input/${name}`, "latin1");
const clean = text
  .replace(KEYS, "[KEY]")
  .replace(EMAILS, "[EMAIL]")
  .replace(CARDS, "[CARD]");

mkdirSync("/output", { recursive: true });
writeFileSync(`/output/${id}.out`, clean, "latin1");
