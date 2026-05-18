import {
  BasicMarkdownSourceRangeKind,
  BasicMarkdownSyntaxKind,
  type BasicMarkdownSourceRange,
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

function addDelimitedSourceRanges(
  lineText: string,
  lineOffset: number,
  pattern: RegExp,
  kind: BasicMarkdownSourceRangeKind,
) {
  const ranges: BasicMarkdownSourceRange[] = [];

  pattern.lastIndex = 0;

  let match: RegExpExecArray | null;

  while ((match = pattern.exec(lineText))) {
    const marker = match[1] ?? "";
    const matchedText = match[0] ?? "";
    const matchIndex = match.index ?? 0;

    if (
      !marker ||
      !matchedText ||
      !isDelimitedSyntaxMatch(lineText, matchIndex, matchedText, marker)
    ) {
      pattern.lastIndex = matchIndex + 1;
      continue;
    }

    const sourceFrom = lineOffset + matchIndex;
    const sourceTo = sourceFrom + matchedText.length;
    const endMarkerFrom = sourceTo - marker.length;

    ranges.push(
      {
        kind,
        sourceFrom,
        sourceTo: sourceFrom + marker.length,
        syntaxFrom: sourceFrom,
        syntaxTo: sourceTo,
      },
      {
        kind,
        sourceFrom: endMarkerFrom,
        sourceTo,
        syntaxFrom: sourceFrom,
        syntaxTo: sourceTo,
      },
    );
  }

  return ranges;
}

function addDelimitedSyntaxRanges(
  lineText: string,
  lineOffset: number,
  pattern: RegExp,
  kind: BasicMarkdownSyntaxKind,
) {
  const ranges: BasicMarkdownSyntaxRange[] = [];

  pattern.lastIndex = 0;

  let match: RegExpExecArray | null;

  while ((match = pattern.exec(lineText))) {
    const matchedText = match[0] ?? "";
    const matchIndex = match.index ?? 0;

    if (!matchedText) {
      continue;
    }

    const marker = match[1] ?? "";

    if (!isDelimitedSyntaxMatch(lineText, matchIndex, matchedText, marker)) {
      pattern.lastIndex = matchIndex + 1;
      continue;
    }

    const from = lineOffset + matchIndex;

    ranges.push({
      from,
      kind,
      to: from + matchedText.length,
    });
  }

  return ranges;
}

function compareBasicSourceRanges(
  left: Pick<BasicMarkdownSourceRange, "sourceFrom" | "sourceTo">,
  right: Pick<BasicMarkdownSourceRange, "sourceFrom" | "sourceTo">,
) {
  return left.sourceFrom - right.sourceFrom || left.sourceTo - right.sourceTo;
}

function compareBasicSyntaxRanges(
  left: Pick<BasicMarkdownSyntaxRange, "from" | "to">,
  right: Pick<BasicMarkdownSyntaxRange, "from" | "to">,
) {
  return left.from - right.from || right.to - left.to;
}

function findDelimitedSourceRanges(
  lineText: string,
  lineOffset: number,
  patterns: readonly RegExp[],
  kind: BasicMarkdownSourceRangeKind,
) {
  return patterns.flatMap((pattern) =>
    addDelimitedSourceRanges(lineText, lineOffset, pattern, kind),
  );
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

function findEmphasisSourceRanges(lineText: string, lineOffset: number) {
  const acceptedSyntaxRanges: Array<
    Pick<BasicMarkdownSourceRange, "syntaxFrom" | "syntaxTo">
  > = [];
  const ranges: BasicMarkdownSourceRange[] = [];

  for (const pattern of [
    ...BOLD_ITALIC_PATTERNS,
    ...BOLD_PATTERNS,
    HIGHLIGHT_PATTERN,
    ...ITALIC_PATTERNS,
    STRIKETHROUGH_PATTERN,
  ]) {
    const patternRanges = addDelimitedSourceRanges(
      lineText,
      lineOffset,
      pattern,
      BasicMarkdownSourceRangeKind.EMPHASIS,
    );

    for (let index = 0; index < patternRanges.length; index += 2) {
      const openingRange = patternRanges[index];
      const closingRange = patternRanges[index + 1];

      if (!openingRange || !closingRange) {
        continue;
      }

      if (
        hasBlockingSourceSyntaxOverlap(
          acceptedSyntaxRanges,
          openingRange.syntaxFrom,
          openingRange.syntaxTo,
        )
      ) {
        continue;
      }

      acceptedSyntaxRanges.push({
        syntaxFrom: openingRange.syntaxFrom,
        syntaxTo: openingRange.syntaxTo,
      });
      ranges.push(openingRange, closingRange);
    }
  }

  return ranges;
}

function findHeadingSourceRanges(lineText: string, lineOffset: number) {
  const match = HEADING_PATTERN.exec(lineText);
  if (!match) {
    return [];
  }

  const leading = match[1] ?? "";
  const marks = match[2] ?? "";
  const spacing =
    lineText.slice(leading.length + marks.length).match(/^[ \t]*/)?.[0] ?? "";
  const content = lineText.slice(
    leading.length + marks.length + spacing.length,
  );

  if (!content) {
    return [];
  }

  const sourceFrom = lineOffset + leading.length;

  return [
    {
      kind: BasicMarkdownSourceRangeKind.HEADING,
      sourceFrom,
      sourceTo: sourceFrom + marks.length + spacing.length,
      syntaxFrom: lineOffset,
      syntaxTo: lineOffset + lineText.length,
    },
  ];
}

function hasBlockingSourceSyntaxOverlap(
  ranges: readonly Pick<BasicMarkdownSourceRange, "syntaxFrom" | "syntaxTo">[],
  syntaxFrom: number,
  syntaxTo: number,
) {
  return ranges.some((range) => {
    if (syntaxTo <= range.syntaxFrom || syntaxFrom >= range.syntaxTo) {
      return false;
    }

    return syntaxFrom <= range.syntaxFrom || syntaxTo >= range.syntaxTo;
  });
}

function hasBlockingSyntaxOverlap(
  ranges: readonly BasicMarkdownSyntaxRange[],
  candidate: BasicMarkdownSyntaxRange,
) {
  return ranges.some((range) => {
    if (candidate.to <= range.from || candidate.from >= range.to) {
      return false;
    }

    if (
      candidate.kind === BasicMarkdownSyntaxKind.INLINE_CODE ||
      range.kind === BasicMarkdownSyntaxKind.INLINE_CODE
    ) {
      return true;
    }

    return candidate.from <= range.from || candidate.to >= range.to;
  });
}

function isDelimitedSyntaxMatch(
  lineText: string,
  matchIndex: number,
  matchedText: string,
  marker: string,
) {
  const endMarkerIndex = matchIndex + matchedText.length - marker.length;

  return (
    isMarkdownDelimiterBoundary(lineText, matchIndex, endMarkerIndex, marker) &&
    !isMarkdownSyntaxEscaped(lineText, matchIndex) &&
    !isMarkdownSyntaxEscaped(lineText, endMarkerIndex)
  );
}

export function findBasicMarkdownSourceRangesInLine(
  lineText: string,
  lineOffset = 0,
) {
  return [
    ...findHeadingSourceRanges(lineText, lineOffset),
    ...findEmphasisSourceRanges(lineText, lineOffset),
    ...findDelimitedSourceRanges(
      lineText,
      lineOffset,
      [INLINE_CODE_PATTERN],
      BasicMarkdownSourceRangeKind.CODE,
    ),
  ].sort(compareBasicSourceRanges);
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

export function findInlineCodeSyntaxRanges(lineText: string, lineOffset = 0) {
  return findDelimitedSyntaxRanges(
    lineText,
    lineOffset,
    [INLINE_CODE_PATTERN],
    BasicMarkdownSyntaxKind.INLINE_CODE,
  );
}

export function findInlineSyntaxRanges(lineText: string, lineOffset = 0) {
  const acceptedRanges: BasicMarkdownSyntaxRange[] = [];
  const candidates = [
    ...findInlineCodeSyntaxRanges(lineText, lineOffset),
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
    if (hasBlockingSyntaxOverlap(acceptedRanges, candidate)) {
      continue;
    }

    acceptedRanges.push(candidate);
  }

  return acceptedRanges;
}
