import {
  ExtendedMarkdownSyntaxKind,
  type CodeBlockRange,
  type ExtendedMarkdownSyntaxRange,
} from "@/types";

import { findCodeBlockRanges } from "../block-syntax";
import {
  findWikiInternalLinks,
  parseMarkdownInternalLink,
} from "../internal-link";
import { findTags } from "../tag";

interface LineInfo {
  from: number;
  text: string;
  to: number;
}

const BLOCK_MATH_LINE_PATTERN = /^ {0,3}\$\$\s*$/;
const EXTERNAL_LINK_PATTERN = /\[([^\]\n]+)\]\(([^)\n]+)\)/g;
const HORIZONTAL_RULE_LINE_PATTERN =
  /^( {0,3})(?:(?:-\s*){3,}|(?:_\s*){3,}|(?:\*\s*){3,})$/;
const INLINE_MATH_PATTERN = /(?<!\\)(?<!\$)\$(?!\$)([^\n$]+?)(?<!\\)\$(?!\$)/g;

function compareExtendedSyntaxRanges(
  left: Pick<ExtendedMarkdownSyntaxRange, "from" | "to">,
  right: Pick<ExtendedMarkdownSyntaxRange, "from" | "to">,
) {
  return left.from - right.from || right.to - left.to;
}

function findBlockMathRanges(
  lines: readonly LineInfo[],
  codeBlocks: readonly CodeBlockRange[],
) {
  const ranges: ExtendedMarkdownSyntaxRange[] = [];
  let index = 0;

  while (index < lines.length) {
    const openingLine = lines[index]!;

    if (
      hasRangeOverlap(codeBlocks, openingLine.from, openingLine.to) ||
      !BLOCK_MATH_LINE_PATTERN.test(openingLine.text)
    ) {
      index += 1;
      continue;
    }

    let closingLine: LineInfo | null = null;

    for (let nextIndex = index + 1; nextIndex < lines.length; nextIndex += 1) {
      const nextLine = lines[nextIndex]!;

      if (BLOCK_MATH_LINE_PATTERN.test(nextLine.text)) {
        closingLine = nextLine;
        index = nextIndex + 1;
        break;
      }
    }

    if (!closingLine) {
      index += 1;
      continue;
    }

    ranges.push({
      from: openingLine.from,
      kind: ExtendedMarkdownSyntaxKind.MATH_BLOCK,
      to: closingLine.to,
    });
  }

  return ranges;
}

function findExternalAndMarkdownInternalLinkRanges(
  markdown: string,
  codeBlocks: readonly CodeBlockRange[],
) {
  const ranges: ExtendedMarkdownSyntaxRange[] = [];

  EXTERNAL_LINK_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = EXTERNAL_LINK_PATTERN.exec(markdown)) !== null) {
    const source = match[0] ?? "";
    const rawDestination = match[2] ?? "";
    const previousChar = match.index > 0 ? markdown[match.index - 1] : "";
    const from = match.index;
    const to = from + source.length;

    if (
      previousChar === "!" ||
      hasRangeOverlap(codeBlocks, from, to) ||
      !source
    ) {
      continue;
    }

    ranges.push({
      from,
      kind: parseMarkdownInternalLink(match[1] ?? "", rawDestination, source)
        ? ExtendedMarkdownSyntaxKind.INTERNAL_LINK
        : ExtendedMarkdownSyntaxKind.EXTERNAL_LINK,
      to,
    });
  }

  return ranges;
}

function findHorizontalRuleRanges(
  lines: readonly LineInfo[],
  codeBlocks: readonly CodeBlockRange[],
) {
  const ranges: ExtendedMarkdownSyntaxRange[] = [];

  for (const line of lines) {
    if (
      hasRangeOverlap(codeBlocks, line.from, line.to) ||
      !HORIZONTAL_RULE_LINE_PATTERN.test(line.text)
    ) {
      continue;
    }

    ranges.push({
      from: line.from,
      kind: ExtendedMarkdownSyntaxKind.HORIZONTAL_RULE,
      to: line.to,
    });
  }

  return ranges;
}

function findInlineMathRanges(
  markdown: string,
  codeBlocks: readonly CodeBlockRange[],
) {
  const ranges: ExtendedMarkdownSyntaxRange[] = [];

  INLINE_MATH_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = INLINE_MATH_PATTERN.exec(markdown)) !== null) {
    const source = match[0] ?? "";
    const from = match.index;
    const to = from + source.length;

    if (!source || hasRangeOverlap(codeBlocks, from, to)) {
      continue;
    }

    ranges.push({
      from,
      kind: ExtendedMarkdownSyntaxKind.MATH_INLINE,
      to,
    });
  }

  return ranges;
}

function findTagRanges(
  markdown: string,
  codeBlocks: readonly CodeBlockRange[],
) {
  return findTags(markdown)
    .filter((tag) => !hasRangeOverlap(codeBlocks, tag.from, tag.to))
    .map<ExtendedMarkdownSyntaxRange>((tag) => ({
      from: tag.from,
      kind: ExtendedMarkdownSyntaxKind.TAG,
      to: tag.to,
    }));
}

function findWikiInternalLinkRanges(
  markdown: string,
  codeBlocks: readonly CodeBlockRange[],
) {
  return findWikiInternalLinks(markdown)
    .filter((link) => !hasRangeOverlap(codeBlocks, link.from, link.to))
    .map<ExtendedMarkdownSyntaxRange>((link) => ({
      from: link.from,
      kind: ExtendedMarkdownSyntaxKind.INTERNAL_LINK,
      to: link.to,
    }));
}

function getLineInfos(markdown: string) {
  const lines: LineInfo[] = [];
  const parts = markdown.split("\n");
  let from = 0;

  for (let index = 0; index < parts.length; index += 1) {
    const text = parts[index] ?? "";
    const to = from + text.length;

    lines.push({
      from,
      text,
      to,
    });

    from = to + 1;
  }

  return lines;
}

function hasRangeOverlap(
  ranges: readonly Pick<ExtendedMarkdownSyntaxRange, "from" | "to">[],
  from: number,
  to: number,
) {
  return ranges.some((range) => from < range.to && to > range.from);
}

export function findExtendedSyntaxRanges(markdown: string) {
  const codeBlocks = findCodeBlockRanges(markdown);
  const lines = getLineInfos(markdown);

  return [
    ...findBlockMathRanges(lines, codeBlocks),
    ...findExternalAndMarkdownInternalLinkRanges(markdown, codeBlocks),
    ...findHorizontalRuleRanges(lines, codeBlocks),
    ...findInlineMathRanges(markdown, codeBlocks),
    ...findTagRanges(markdown, codeBlocks),
    ...findWikiInternalLinkRanges(markdown, codeBlocks),
  ].sort(compareExtendedSyntaxRanges);
}
