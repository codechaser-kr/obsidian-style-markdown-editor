import {
  BasicMarkdownSourceRangeKind,
  findBasicMarkdownSourceRangesInLine,
  hasMarkdownSyntaxContextOverlap,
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

import type { MarkdownSourceRange } from "@/types";

import { getMarkdownSyntaxContextRanges } from "../markdownSyntaxContext";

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

const HIDDEN_SOURCE_DECORATION = Decoration.mark({
  attributes: {
    "data-markdown-editor-source-hidden": "true",
  },
  class: "markdown-source-hidden",
});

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

const findVisibleMarkdownSourceRanges = (view: EditorView) => {
  const excludedRanges = getMarkdownSyntaxContextRanges(view.state);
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

export const findMarkdownSourceRangesInLine = (
  lineText: string,
  lineOffset = 0,
): MarkdownSourceRange[] =>
  findBasicMarkdownSourceRangesInLine(lineText, lineOffset)
    .filter((range) => range.kind !== BasicMarkdownSourceRangeKind.HEADING)
    .map((range) => ({
      kind: range.kind,
      sourceFrom: range.sourceFrom,
      sourceTo: range.sourceTo,
      syntaxFrom: range.syntaxFrom,
      syntaxTo: range.syntaxTo,
    }));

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
