import type { ParsedTag } from "../../types";

const buildNumericTagPattern = () => {
  try {
    return new RegExp(String.raw`^\p{N}+$`, "u");
  } catch {
    return /^[0-9]+$/;
  }
};

const buildTagPattern = () => {
  try {
    return new RegExp(
      String.raw`(^|[^\p{L}\p{N}_/#-])#([\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*)`,
      "gu",
    );
  } catch {
    return /(^|[^A-Za-z0-9_/#-])#([A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*)/g;
  }
};

const numericTagPattern = buildNumericTagPattern();
const tagPattern = buildTagPattern();

export const findTags = (markdown: string): ParsedTag[] => {
  const tags: ParsedTag[] = [];

  tagPattern.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tagPattern.exec(markdown)) !== null) {
    const prefix = match[1] ?? "";
    const tag = match[2] ?? "";
    if (!tag || numericTagPattern.test(tag)) {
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
};

export const parseTag = (source: string): ParsedTag | null => {
  const tags = findTags(source);
  return tags.length === 1 && tags[0]!.source === source ? tags[0]! : null;
};
