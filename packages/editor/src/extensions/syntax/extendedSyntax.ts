import {
  ExtendedMarkdownSyntaxKind,
  findExtendedSyntaxRanges,
  type ExtendedMarkdownSyntaxRange,
} from "@codechaser-kr/obsidian-markdown-parser";
import { type Extension, type Range } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  type ViewUpdate,
  ViewPlugin,
} from "@codemirror/view";

class ExtendedSyntaxView {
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

const EXTENDED_MARK_DECORATIONS: Partial<
  Record<ExtendedMarkdownSyntaxKind, Decoration>
> = {
  [ExtendedMarkdownSyntaxKind.EXTERNAL_LINK]: Decoration.mark({
    class: "markdown-external-link",
  }),
  [ExtendedMarkdownSyntaxKind.INTERNAL_LINK]: Decoration.mark({
    class: "markdown-internal-link",
  }),
  [ExtendedMarkdownSyntaxKind.MATH_INLINE]: Decoration.mark({
    class: "markdown-math markdown-math-inline",
  }),
  [ExtendedMarkdownSyntaxKind.TAG]: Decoration.mark({
    class: "markdown-tag",
  }),
};

function buildBlockDecoration(range: ExtendedMarkdownSyntaxRange) {
  if (range.kind === ExtendedMarkdownSyntaxKind.HORIZONTAL_RULE) {
    return Decoration.line({
      class: "markdown-horizontal-rule",
    }).range(range.from);
  }

  if (range.kind === ExtendedMarkdownSyntaxKind.MATH_BLOCK) {
    return Decoration.line({
      class: "markdown-math markdown-math-block",
    }).range(range.from);
  }

  return null;
}

function buildDecorations(view: EditorView) {
  const decorations: Array<Range<Decoration>> = [];
  const markdown = view.state.doc.toString();

  for (const range of findExtendedSyntaxRanges(markdown)) {
    if (!isRangeVisible(view, range.from, range.to)) {
      continue;
    }

    const markDecoration = EXTENDED_MARK_DECORATIONS[range.kind];
    if (markDecoration) {
      decorations.push(markDecoration.range(range.from, range.to));
      continue;
    }

    const blockDecoration = buildBlockDecoration(range);
    if (blockDecoration) {
      decorations.push(blockDecoration);
    }
  }

  return Decoration.set(decorations, true);
}

function isRangeVisible(view: EditorView, from: number, to: number) {
  return view.visibleRanges.some(
    (range) => from <= range.to && to >= range.from,
  );
}

export const extendedSyntaxExtension = (): Extension =>
  ViewPlugin.fromClass(ExtendedSyntaxView, {
    decorations: (plugin) => plugin.decorations,
  });
