// Your Phone at 3%: A One-Line Comedy Contest
// ---------------------------------------------------------------------------
// Entry program for the make.fun competition
//   u-caizhaoqing1028-hash-your-phone-at-3-a-one-line-1002542b
//
// The task: write one original funny sentence in English, at most 140
// characters, spoken by a phone whose battery has just hit 3% and is
// about to die. The line must land on the first read, feel fresh rather
// than generic, and sound like a device rather than a greeting card.
//
// The line chosen here turns on a very specific, very recognisable
// human habit: waking the phone again and again just to stare at the
// battery percentage, as if looking at it were the same as charging it.
// The phone does the maths its owner will not: every wake-up spends
// some of the last 3%, so the "concern" is literally what is killing it.
// The closing turn reframes that concern as a crime with extra steps,
// which gives the sentence its punch without needing any explanation.
//
// This program is deliberately plain everywhere except the joke itself:
//   * Node 22, no dependencies, no network, no clock, no randomness.
//   * The line is assembled from fixed fragments, so every run is
//     byte-for-byte deterministic.
//   * Before writing anything, the assembled line is validated against
//     the competition gate: 1 to 140 characters counted as Unicode
//     code points, a single line, not blank, and no padding at either
//     end that could waste characters or confuse the gate.
//   * The exact line is written with NO trailing newline to
//     $MAKEFUN_OUTPUT_DIR/entry.txt, falling back to /output/entry.txt
//     when the environment variable is not set, matching the harness.
//   * After writing, the file is re-read and compared byte for byte
//     with what was intended, so a partial or altered write fails
//     loudly instead of silently submitting the wrong text.
//   * Finally the line is echoed to stdout followed by one newline,
//     which makes local runs easy to eyeball without affecting the
//     judged file, whose bytes stay exactly the line and nothing else.
// ---------------------------------------------------------------------------

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The gate limits, taken straight from the competition rules.
const MIN_CHARACTERS = 1;
const MAX_CHARACTERS = 140;

// The joke, kept as named fragments so the structure is obvious:
// an opening that states the battery level and the owner's habit,
// then the turn that reframes that habit as the cause of death.
const OPENING = "I've got 3% left and you've woken me up 6 times just to check";
const SEPARATOR = " — ";
const TURN = "that's not concern, that's a murder with extra steps.";

// Assemble the single sentence from its fragments. Keeping assembly in
// one tiny function means there is exactly one place where the final
// text is formed, and validation always sees the real output.
function assembleLine(): string {
  return OPENING + SEPARATOR + TURN;
}

// Count characters the way the gate does: Unicode code points, not
// UTF-16 code units and not bytes. Spreading a string iterates code
// points, so an em dash or an emoji would each count as one.
function countCodePoints(text: string): number {
  return [...text].length;
}

// Validate the line against every gate condition we can check locally.
// Throwing here is deliberate: a broken line should stop the program
// before anything is written, never produce a quietly invalid entry.
function validateLine(line: string): void {
  const count = countCodePoints(line);
  if (count < MIN_CHARACTERS) {
    throw new Error("entry line is empty");
  }
  if (count > MAX_CHARACTERS) {
    throw new Error(`entry line is ${count} characters, over the 140 limit`);
  }
  if (line.trim().length === 0) {
    throw new Error("entry line is only white space");
  }
  if (line !== line.trim()) {
    throw new Error("entry line has padding at one end");
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry line must be a single line");
  }
  if (line.includes("\t")) {
    throw new Error("entry line must not contain tabs");
  }
  if (!line.includes("3%")) {
    throw new Error("entry line must mention the 3% battery");
  }
}

// Decide where the judged file goes. The harness sets
// MAKEFUN_OUTPUT_DIR; local runs may set it too. Without it, the
// competition convention is /output/entry.txt.
function outputDirectory(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv.trim().length > 0) {
    return fromEnv;
  }
  return "/output";
}

// Write the line exactly as judged: UTF-8 bytes of the line itself,
// with no trailing newline appended. The directory is created first
// so a fresh output folder never causes a spurious failure.
function writeEntry(directory: string, line: string): string {
  mkdirSync(directory, { recursive: true });
  const target = join(directory, "entry.txt");
  writeFileSync(target, line, "utf8");
  return target;
}

// Re-read the file and verify it holds exactly the intended bytes.
// Comparing Buffers catches encoding surprises, truncation, and any
// stray newline that a text comparison might forgive.
function verifyEntry(target: string, line: string): void {
  const onDisk = readFileSync(target);
  const intended = Buffer.from(line, "utf8");
  if (!onDisk.equals(intended)) {
    throw new Error(
      `entry.txt mismatch: wrote ${intended.length} bytes, ` +
        `read back ${onDisk.length} bytes`,
    );
  }
  if (onDisk.length > 0 && onDisk[onDisk.length - 1] === 0x0a) {
    throw new Error("entry.txt must not end with a newline");
  }
}

// Main flow: assemble, validate, write, verify, echo. Each step is a
// separate function above so the order of operations reads plainly
// and any failure points at the step that actually broke.
function main(): void {
  const line = assembleLine();
  validateLine(line);
  const directory = outputDirectory();
  const target = writeEntry(directory, line);
  verifyEntry(target, line);
  process.stdout.write(line + "\n");
}

main();
