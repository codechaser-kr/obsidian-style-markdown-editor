import {
  BasicMarkdownSyntaxKind,
  type BasicMarkdownSyntaxRange,
  type HeadingSyntaxRange,
} from "@/types";

import {
  isMarkdownDelimiterBoundary,
  isMarkdownSyntaxEscaped,
} from "../markdown-escape";

const BOLD_ITALIC_PATTERNS = [
  /(\*\*\*)(?!\s)([^\n]*?\S)\1/g,
  /(___)(?!\s)([^\n]*?\S)\1/g,
] as const;
const BOLD_PATTERNS = [
  /(\*\*)(?!\s)([^\n]*?\S)\1/g,
  /(__)(?!\s)([^\n]*?\S)\1/g,
] as const;
const HEADING_PATTERN = /^( {0,3})(#{1,6})(?=\s|$)/;
const HIGHLIGHT_PATTERN = /(==)(?!\s)([^\n]*?\S)\1/g;
const INLINE_CODE_PATTERN = /(`+)([^`\n]+?)\1/g;
const ITALIC_PATTERNS = [
  /(\*)(?![\s*])([^\n]*?\S)\1/g,
  /(_)(?![\s_])([^\n]*?\S)\1/g,
] as const;
const STRIKETHROUGH_PATTERN = /(~~)(?!\s)([^\n]*?\S)\1/g;

function addDelimitedSyntaxRanges(
  lineText: string,
  lineOffset: number,
  pattern: RegExp,
  kind: BasicMarkdownSyntaxKind,
) {
  const ranges: BasicMarkdownSyntaxRange[] = [];

  pattern.lastIndex = 0;

  for (const match of lineText.matchAll(pattern)) {
    const matchedText = match[0] ?? "";
    const matchIndex = match.index ?? 0;

    if (!matchedText) {
      continue;
    }

    const from = lineOffset + matchIndex;
    const marker = match[1] ?? "";
    const endMarkerIndex = matchIndex + matchedText.length - marker.length;

    if (
      !isMarkdownDelimiterBoundary(
        lineText,
        matchIndex,
        endMarkerIndex,
        marker,
      ) ||
      isMarkdownSyntaxEscaped(lineText, matchIndex) ||
      isMarkdownSyntaxEscaped(lineText, endMarkerIndex)
    ) {
      continue;
    }

    ranges.push({
      from,
      kind,
      to: from + matchedText.length,
    });
  }

  return ranges;
}

function compareBasicSyntaxRanges(
  left: Pick<BasicMarkdownSyntaxRange, "from" | "to">,
  right: Pick<BasicMarkdownSyntaxRange, "from" | "to">,
) {
  return left.from - right.from || right.to - left.to;
}

function findDelimitedSyntaxRanges(
  lineText: string,
  lineOffset: number,
  patterns: readonly RegExp[],
  kind: BasicMarkdownSyntaxKind,
) {
  return patterns.flatMap((pattern) =>
    addDelimitedSyntaxRanges(lineText, lineOffset, pattern, kind),
  );
}

function hasSyntaxOverlap(
  ranges: readonly Pick<BasicMarkdownSyntaxRange, "from" | "to">[],
  from: number,
  to: number,
) {
  return ranges.some((range) => from < range.to && to > range.from);
}

export function findHeadingSyntaxRange(
  lineText: string,
  lineOffset = 0,
): HeadingSyntaxRange | null {
  const match = HEADING_PATTERN.exec(lineText);

  if (!match) {
    return null;
  }

  const level = (match[2] ?? "").length;

  return {
    from: lineOffset,
    level,
    to: lineOffset + lineText.length,
  };
}

export function findInlineSyntaxRanges(lineText: string, lineOffset = 0) {
  const acceptedRanges: BasicMarkdownSyntaxRange[] = [];
  const candidates = [
    ...findDelimitedSyntaxRanges(
      lineText,
      lineOffset,
      [INLINE_CODE_PATTERN],
      BasicMarkdownSyntaxKind.INLINE_CODE,
    ),
    ...findDelimitedSyntaxRanges(
      lineText,
      lineOffset,
      BOLD_ITALIC_PATTERNS,
      BasicMarkdownSyntaxKind.BOLD_ITALIC,
    ),
    ...findDelimitedSyntaxRanges(
      lineText,
      lineOffset,
      BOLD_PATTERNS,
      BasicMarkdownSyntaxKind.BOLD,
    ),
    ...findDelimitedSyntaxRanges(
      lineText,
      lineOffset,
      [HIGHLIGHT_PATTERN],
      BasicMarkdownSyntaxKind.HIGHLIGHT,
    ),
    ...findDelimitedSyntaxRanges(
      lineText,
      lineOffset,
      ITALIC_PATTERNS,
      BasicMarkdownSyntaxKind.ITALIC,
    ),
    ...findDelimitedSyntaxRanges(
      lineText,
      lineOffset,
      [STRIKETHROUGH_PATTERN],
      BasicMarkdownSyntaxKind.STRIKETHROUGH,
    ),
  ].sort(compareBasicSyntaxRanges);

  for (const candidate of candidates) {
    if (hasSyntaxOverlap(acceptedRanges, candidate.from, candidate.to)) {
      continue;
    }

    acceptedRanges.push(candidate);
  }

  return acceptedRanges;
}
