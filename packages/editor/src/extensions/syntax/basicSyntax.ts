import {
  BasicMarkdownSyntaxKind,
  findHeadingSyntaxRange,
  findInlineSyntaxRanges,
  hasMarkdownSyntaxContextOverlap,
  type BasicMarkdownSyntaxRange,
} from "@codechaser-kr/obsidian-markdown-parser";
import { type Extension, type Range } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  type ViewUpdate,
  ViewPlugin,
} from "@codemirror/view";

import { getMarkdownSyntaxContextRanges } from "../markdownSyntaxContext";

class BasicSyntaxView {
  decorations: DecorationSet;

  constructor(view: EditorView) {
    this.decorations = buildDecorations(view);
  }

  update(update: ViewUpdate) {
    if (!update.docChanged && !update.viewportChanged) {
      return;
    }

    this.decorations = buildDecorations(update.view);
  }
}

const BASIC_SYNTAX_DECORATIONS = {
  [BasicMarkdownSyntaxKind.BOLD]: Decoration.mark({
    class: "markdown-bold",
  }),
  [BasicMarkdownSyntaxKind.BOLD_ITALIC]: Decoration.mark({
    class: "markdown-bold markdown-italic",
  }),
  [BasicMarkdownSyntaxKind.HIGHLIGHT]: Decoration.mark({
    class: "markdown-highlight",
  }),
  [BasicMarkdownSyntaxKind.INLINE_CODE]: Decoration.mark({
    class: "markdown-inline-code",
  }),
  [BasicMarkdownSyntaxKind.ITALIC]: Decoration.mark({
    class: "markdown-italic",
  }),
  [BasicMarkdownSyntaxKind.STRIKETHROUGH]: Decoration.mark({
    class: "markdown-strikethrough",
  }),
} satisfies Record<BasicMarkdownSyntaxKind, Decoration>;

function buildDecorations(view: EditorView) {
  const excludedRanges = getMarkdownSyntaxContextRanges(view.state);
  const decorations: Array<Range<Decoration>> = [];
  const scannedLineFroms = new Set<number>();

  for (const visibleRange of view.visibleRanges) {
    let line = view.state.doc.lineAt(visibleRange.from);

    while (line.from <= visibleRange.to) {
      if (!scannedLineFroms.has(line.from)) {
        scannedLineFroms.add(line.from);

        if (
          !hasMarkdownSyntaxContextOverlap(excludedRanges, line.from, line.to)
        ) {
          decorations.push(...getBasicSyntaxDecorations(line.text, line.from));
        }
      }

      if (line.to >= view.state.doc.length) {
        break;
      }

      line = view.state.doc.line(line.number + 1);
    }
  }

  return Decoration.set(decorations, true);
}

function createHeadingDecoration(level: number, isRootHeading: boolean) {
  return Decoration.line({
    attributes: {
      "data-markdown-editor-heading-level": String(level),
    },
    class: [
      "markdown-heading",
      `markdown-heading-${level}`,
      isRootHeading ? "markdown-heading-root" : "",
    ]
      .filter(Boolean)
      .join(" "),
  });
}

function createHeadingFormattingDecoration(level: number) {
  return Decoration.mark({
    class: [
      "cm-formatting",
      "cm-formatting-header",
      `cm-formatting-header-${level}`,
    ].join(" "),
  });
}

function findHeadingFormattingRange(lineText: string, lineOffset: number) {
  const match = /^( {0,3})(#{1,6})([ \t]*)/.exec(lineText);

  if (!match) {
    return null;
  }

  const leading = match[1] ?? "";
  const marks = match[2] ?? "";
  const spacing = match[3] ?? "";

  return {
    from: lineOffset + leading.length,
    to: lineOffset + leading.length + marks.length + spacing.length,
  };
}

function getBasicSyntaxDecorations(lineText: string, lineOffset: number) {
  const decorations: Array<Range<Decoration>> = [];
  const heading = findHeadingSyntaxRange(lineText, lineOffset);

  if (heading) {
    decorations.push(
      createHeadingDecoration(heading.level, lineText.startsWith("#")).range(
        heading.from,
      ),
    );

    const formattingRange = findHeadingFormattingRange(lineText, lineOffset);

    if (formattingRange) {
      decorations.push(
        createHeadingFormattingDecoration(heading.level).range(
          formattingRange.from,
          formattingRange.to,
        ),
      );
    }
  }

  for (const range of findInlineSyntaxRanges(lineText, lineOffset)) {
    decorations.push(
      BASIC_SYNTAX_DECORATIONS[range.kind].range(range.from, range.to),
    );
  }

  return decorations;
}

export const basicSyntaxExtension = (): Extension =>
  ViewPlugin.fromClass(BasicSyntaxView, {
    decorations: (plugin) => plugin.decorations,
  });
export type { BasicMarkdownSyntaxRange };
