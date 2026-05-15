import {
  BasicMarkdownSyntaxKind,
  findCodeBlockRanges,
  findHeadingSyntaxRange,
  findInlineSyntaxRanges,
  type BasicMarkdownSyntaxRange,
  type CodeBlockRange,
} from "@codechaser-kr/obsidian-markdown-parser";
import { type Extension, type Range } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  type ViewUpdate,
  ViewPlugin,
} from "@codemirror/view";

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
  const codeBlocks = findCodeBlockRanges(view.state.doc.toString());
  const decorations: Array<Range<Decoration>> = [];
  const scannedLineFroms = new Set<number>();

  for (const visibleRange of view.visibleRanges) {
    let line = view.state.doc.lineAt(visibleRange.from);

    while (line.from <= visibleRange.to) {
      if (!scannedLineFroms.has(line.from)) {
        scannedLineFroms.add(line.from);

        if (!hasCodeBlockOverlap(codeBlocks, line.from, line.to)) {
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

function createHeadingDecoration(level: number) {
  return Decoration.line({
    attributes: {
      "data-ose-heading-level": String(level),
    },
    class: `markdown-heading markdown-heading-${level}`,
  });
}

function getBasicSyntaxDecorations(lineText: string, lineOffset: number) {
  const decorations: Array<Range<Decoration>> = [];
  const heading = findHeadingSyntaxRange(lineText, lineOffset);

  if (heading) {
    decorations.push(
      createHeadingDecoration(heading.level).range(heading.from),
    );
  }

  for (const range of findInlineSyntaxRanges(lineText, lineOffset)) {
    decorations.push(
      BASIC_SYNTAX_DECORATIONS[range.kind].range(range.from, range.to),
    );
  }

  return decorations;
}

function hasCodeBlockOverlap(
  codeBlocks: readonly Pick<CodeBlockRange, "from" | "to">[],
  from: number,
  to: number,
) {
  return codeBlocks.some(
    (codeBlock) => from < codeBlock.to && to > codeBlock.from,
  );
}

export const basicSyntaxExtension = (): Extension =>
  ViewPlugin.fromClass(BasicSyntaxView, {
    decorations: (plugin) => plugin.decorations,
  });
export type { BasicMarkdownSyntaxRange };
