import { readFileSync, writeFileSync } from "node:fs";
import { normalizeWhitespace, sortLinkRefs, wrapLines } from "./format.js";

interface CliOptions {
  width: number;
  inPlace: boolean;
  files: string[];
}

function parseArgs(argv: string[]): CliOptions {
  let width = 80;
  let inPlace = false;
  const files: string[] = [];

  for (let index = 2; index < argv.length; index += 1) {
    const arg = argv[index] ?? "";

    if (arg === "--in-place") {
      inPlace = true;
      continue;
    }

    if (arg === "--width") {
      const next = argv[index + 1];
      if (next === undefined) {
        throw new Error("--width requires a numeric argument");
      }
      width = parseWidth(next);
      index += 1;
      continue;
    }

    if (arg.startsWith("--width=")) {
      width = parseWidth(arg.slice("--width=".length));
      continue;
    }

    if (!arg.startsWith("--")) {
      files.push(arg);
    }
  }

  return { width, inPlace, files };
}

function parseWidth(value: string): number {
  const trimmed = value.trim();
  const width = Number(trimmed);
  if (trimmed.length === 0 || !Number.isFinite(width)) {
    throw new Error("--width requires a numeric argument");
  }
  return width;
}

function formatMarkdown(text: string, width: number): string {
  const normalized = normalizeWhitespace(text);
  const sorted = sortLinkRefs(normalized);
  const wrapped = wrapLines(sorted, width);
  return wrapped.endsWith("\n") ? wrapped : `${wrapped}\n`;
}

function processFile(path: string, options: CliOptions): string {
  const original = readFileSync(path, "utf8");
  const formatted = formatMarkdown(original, options.width);

  if (options.inPlace) {
    writeFileSync(path, formatted, "utf8");
    return formatted;
  }

  return formatted;
}

function main(argv: string[]): void {
  const options = parseArgs(argv);

  if (options.files.length === 0) {
    console.error("tidy-md: no input files specified");
    process.exit(1);
  }

  const outputs = options.files.map((file) => processFile(file, options));
  const combined = outputs.join("");
  process.stdout.write(combined);
}

try {
  main(process.argv);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`tidy-md: ${message}`);
  process.exit(1);
}
