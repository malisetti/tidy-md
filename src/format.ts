const LINK_REF_PATTERN = /^\[([^\]]+)\]:\s+(\S+)(?:\s+"([^"]*)")?\s*$/;

export function normalizeWhitespace(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const cleaned = lines.map((line) => line.replace(/\t/g, " ").replace(/ +$/u, ""));
  const collapsed = cleaned.map((line) => line.replace(/ {2,}/gu, " "));
  return collapsed.join("\n").replace(/\n+$/u, (trailing) => (trailing.length > 0 ? "\n" : ""));
}

export function wrapLines(text: string, width: number): string {
  if (width < 1) {
    return text;
  }

  const lines = text.split("\n");
  const wrapped = lines.map((line) => wrapSingleLine(line, width));
  return wrapped.join("\n");
}

function wrapSingleLine(line: string, width: number): string {
  if (line.length <= width) {
    return line;
  }

  const words = line.split(" ").filter((word) => word.length > 0);
  if (words.length === 0) {
    return line;
  }

  const result: string[] = [];
  let current = "";

  for (const word of words) {
    if (current.length === 0) {
      current = word;
      continue;
    }

    const candidate = `${current} ${word}`;
    if (candidate.length <= width) {
      current = candidate;
    } else {
      result.push(current);
      current = word;
    }
  }

  if (current.length > 0) {
    result.push(current);
  }

  return result.join("\n");
}

export function sortLinkRefs(text: string): string {
  const lines = text.split("\n");
  const body: string[] = [];
  const refs: string[] = [];

  for (const line of lines) {
    if (LINK_REF_PATTERN.test(line)) {
      refs.push(line);
    } else {
      body.push(line);
    }
  }

  if (refs.length === 0) {
    return text;
  }

  refs.sort((left, right) => {
    const leftLabel = extractLinkLabel(left);
    const rightLabel = extractLinkLabel(right);
    return leftLabel.localeCompare(rightLabel);
  });

  const trimmedBody = trimTrailingEmpty(body);
  if (trimmedBody.length === 0) {
    return refs.join("\n");
  }

  const hadBlankBeforeRefs = body.length > trimmedBody.length;
  const separator = hadBlankBeforeRefs ? "\n\n" : "\n";
  return `${trimmedBody.join("\n")}${separator}${refs.join("\n")}`;
}

function extractLinkLabel(line: string): string {
  const match = LINK_REF_PATTERN.exec(line);
  return match?.[1] ?? line;
}

function trimTrailingEmpty(lines: string[]): string[] {
  const copy = [...lines];
  while (copy.length > 0 && copy[copy.length - 1] === "") {
    copy.pop();
  }
  return copy;
}
