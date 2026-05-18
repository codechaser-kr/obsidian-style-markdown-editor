import {
  findMarkdownSyntaxContextRanges,
  hasMarkdownSyntaxContextOverlap,
  isMarkdownDelimiterBoundary,
  isMarkdownSyntaxEscaped,
} from "@codechaser-kr/obsidian-markdown-parser";
import {
  type Extension,
  RangeSetBuilder,
  type SelectionRange,
} from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  type ViewUpdate,
  ViewPlugin,
} from "@codemirror/view";

import { MarkdownSourceRangeKind, type MarkdownSourceRange } from "@/types";

class SourceVisibilityView {
  decorations: DecorationSet;

  constructor(view: EditorView) {
    this.decorations = buildDecorations(view);
  }

  update(update: ViewUpdate) {
    if (!update.docChanged && !update.selectionSet && !update.viewportChanged) {
      return;
    }

    this.decorations = buildDecorations(update.view);
  }
}

const CODE_PATTERN = /(`+)([^`\n]+?)\1/g;
const EMPHASIS_PATTERNS = [
  /(\*\*\*)(?!\s)([^\n]*?\S)\1/g,
  /(___)(?!\s)([^\n]*?\S)\1/g,
  /(\*\*)(?!\s)([^\n]*?\S)\1/g,
  /(__)(?!\s)([^\n]*?\S)\1/g,
  /(~~)(?!\s)([^\n]*?\S)\1/g,
  /(==)(?!\s)([^\n]*?\S)\1/g,
  /(\*)(?![\s*])([^\n]*?\S)\1/g,
  /(_)(?![\s_])([^\n]*?\S)\1/g,
] as const;
const HEADING_PATTERN = /^( {0,3})(#{1,6})(?=\s|$)/;

const HIDDEN_SOURCE_DECORATION = Decoration.mark({
  attributes: {
    "data-ose-source-hidden": "true",
  },
  class: "markdown-source-hidden",
});

const addDelimitedRanges = (
  lineText: string,
  lineOffset: number,
  pattern: RegExp,
  kind: MarkdownSourceRangeKind,
) => {
  const ranges: MarkdownSourceRange[] = [];

  pattern.lastIndex = 0;

  for (const match of lineText.matchAll(pattern)) {
    const marker = match[1] ?? "";
    const matchedText = match[0] ?? "";
    const matchIndex = match.index ?? 0;

    if (!marker || !matchedText) {
      continue;
    }

    const sourceFrom = lineOffset + matchIndex;
    const sourceTo = sourceFrom + matchedText.length;
    const endMarkerFrom = sourceTo - marker.length;
    const endMarkerIndex = endMarkerFrom - lineOffset;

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
};

const buildDecorations = (view: EditorView) => {
  const builder = new RangeSetBuilder<Decoration>();
  const ranges = findVisibleMarkdownSourceRanges(view);

  for (const range of ranges) {
    if (isMarkdownSourceRangeActive(range, view.state.selection.ranges)) {
      continue;
    }

    builder.add(range.sourceFrom, range.sourceTo, HIDDEN_SOURCE_DECORATION);
  }

  return builder.finish();
};

const compareMarkdownSourceRanges = (
  left: MarkdownSourceRange,
  right: MarkdownSourceRange,
) => left.sourceFrom - right.sourceFrom || left.sourceTo - right.sourceTo;

const findCodeSourceRanges = (lineText: string, lineOffset: number) =>
  addDelimitedRanges(
    lineText,
    lineOffset,
    CODE_PATTERN,
    MarkdownSourceRangeKind.CODE,
  );

const findEmphasisSourceRanges = (lineText: string, lineOffset: number) => {
  const acceptedSyntaxRanges: Array<
    Pick<MarkdownSourceRange, "syntaxFrom" | "syntaxTo">
  > = [];
  const ranges: MarkdownSourceRange[] = [];

  for (const pattern of EMPHASIS_PATTERNS) {
    const patternRanges = addDelimitedRanges(
      lineText,
      lineOffset,
      pattern,
      MarkdownSourceRangeKind.EMPHASIS,
    );

    for (let index = 0; index < patternRanges.length; index += 2) {
      const openingRange = patternRanges[index];
      const closingRange = patternRanges[index + 1];

      if (!openingRange || !closingRange) {
        continue;
      }

      if (
        hasSyntaxOverlap(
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
};

const findHeadingSourceRanges = (lineText: string, lineOffset: number) => {
  const match = HEADING_PATTERN.exec(lineText);
  if (!match) {
    return [];
  }

  const leading = match[1] ?? "";
  const marks = match[2] ?? "";
  const sourceFrom = lineOffset + leading.length;

  return [
    {
      kind: MarkdownSourceRangeKind.HEADING,
      sourceFrom,
      sourceTo: sourceFrom + marks.length,
      syntaxFrom: lineOffset,
      syntaxTo: lineOffset + lineText.length,
    },
  ];
};

const findVisibleMarkdownSourceRanges = (view: EditorView) => {
  const excludedRanges = findMarkdownSyntaxContextRanges(
    view.state.doc.toString(),
  );
  const scannedLineFroms = new Set<number>();
  const ranges: MarkdownSourceRange[] = [];

  for (const visibleRange of view.visibleRanges) {
    let line = view.state.doc.lineAt(visibleRange.from);

    while (line.from <= visibleRange.to) {
      if (!scannedLineFroms.has(line.from)) {
        scannedLineFroms.add(line.from);

        if (
          !hasMarkdownSyntaxContextOverlap(excludedRanges, line.from, line.to)
        ) {
          ranges.push(...findMarkdownSourceRangesInLine(line.text, line.from));
        }
      }

      if (line.to >= view.state.doc.length) {
        break;
      }

      line = view.state.doc.line(line.number + 1);
    }
  }

  return ranges.sort(compareMarkdownSourceRanges);
};

const hasSyntaxOverlap = (
  ranges: ReadonlyArray<Pick<MarkdownSourceRange, "syntaxFrom" | "syntaxTo">>,
  syntaxFrom: number,
  syntaxTo: number,
) =>
  ranges.some(
    (range) => syntaxFrom < range.syntaxTo && syntaxTo > range.syntaxFrom,
  );

export const findMarkdownSourceRangesInLine = (
  lineText: string,
  lineOffset = 0,
) =>
  [
    ...findHeadingSourceRanges(lineText, lineOffset),
    ...findEmphasisSourceRanges(lineText, lineOffset),
    ...findCodeSourceRanges(lineText, lineOffset),
  ].sort(compareMarkdownSourceRanges);

export const isMarkdownSourceRangeActive = (
  range: MarkdownSourceRange,
  selections: readonly SelectionRange[],
) =>
  selections.some((selection) => {
    if (selection.empty) {
      return (
        selection.from >= range.syntaxFrom && selection.from <= range.syntaxTo
      );
    }

    return selection.from < range.syntaxTo && selection.to > range.syntaxFrom;
  });

export const markdownSourceVisibilityExtension = (): Extension =>
  ViewPlugin.fromClass(SourceVisibilityView, {
    decorations: (plugin) => plugin.decorations,
  });
