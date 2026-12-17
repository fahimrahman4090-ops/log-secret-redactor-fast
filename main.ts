// Log Secret Redactor — Keys, Emails, Cards Masked Fast.
//
// Entry for the make.fun bounty: mask API keys, emails and card
// numbers in a log file, in the brief's exact order, leaving every
// other byte exactly as it was.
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

// Brief patterns, in application order; masks are the brief's too.
const REDACTIONS: ReadonlyArray<readonly [RegExp, string]> = [
  [/(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g, "[KEY]"],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[EMAIL]"],
  [/\b(?:\d{4}[- ]?){3}\d{4}\b/g, "[CARD]"],
];

// Exported shape kept minimal: the gate runs main() once, top-level.
function redact(text: string): string {
  // Sequential replaces: each pass sees the previous pass's output,
  // which is what makes overlapping secrets resolve like the brief.
  let clean = text;
  for (const [pattern, mask] of REDACTIONS) {
    clean = clean.replace(pattern, mask);
  }
  return clean;
}

function main(): void {
  const name = readdirSync("/input")[0];
  const id = name.endsWith(".in") ? name.slice(0, -3) : name;
  const text = readFileSync(`/input/${name}`, "latin1");
  mkdirSync("/output", { recursive: true });
  writeFileSync(`/output/${id}.out`, redact(text), "latin1");
}

main();
