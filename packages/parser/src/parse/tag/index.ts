import type { ParsedTag } from "../../types";

const NUMERIC_TAG_PATTERN = buildNumericTagPattern();
const TAG_PATTERN = buildTagPattern();

function buildNumericTagPattern() {
  try {
    return new RegExp(String.raw`^\p{N}+$`, "u");
  } catch {
    return /^[0-9]+$/;
  }
}

function buildTagPattern() {
  try {
    return new RegExp(
      String.raw`(^|[^\p{L}\p{N}_/#-])#([\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*)`,
      "gu",
    );
  } catch {
    return /(^|[^A-Za-z0-9_/#-])#([A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*)/g;
  }
}

export function findTags(markdown: string): ParsedTag[] {
  const tags: ParsedTag[] = [];

  TAG_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TAG_PATTERN.exec(markdown)) !== null) {
    const prefix = match[1] ?? "";
    const tag = match[2] ?? "";
    if (!tag || NUMERIC_TAG_PATTERN.test(tag)) {
      continue;
    }

    const from = match.index + prefix.length;
    const to = from + tag.length + 1;
    const previousChar = from > 0 ? markdown.slice(from - 1, from) : "";
    if (previousChar === "\\") {
      continue;
    }

    tags.push({
      from,
      source: markdown.slice(from, to),
      tag,
      to,
    });
  }

  return tags;
}

export function parseTag(source: string): ParsedTag | null {
  const tags = findTags(source);
  return tags.length === 1 && tags[0]!.source === source ? tags[0]! : null;
}
