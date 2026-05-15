import {
  findCodeBlockRanges,
  findListLineRanges,
  findQuoteLineRanges,
  ListMarkdownSyntaxKind,
  type CodeBlockRange,
  type ListLineRange,
  type QuoteLineRange,
} from "@codechaser-kr/obsidian-markdown-parser";
import { type Extension, type Range } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  type ViewUpdate,
  ViewPlugin,
} from "@codemirror/view";

class BlockSyntaxView {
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

function buildCodeBlockDecorations(
  codeBlock: CodeBlockRange,
  view: EditorView,
) {
  const decorations: Array<Range<Decoration>> = [];
  const openingLine = view.state.doc.lineAt(codeBlock.openingFrom);
  const closingLine = view.state.doc.lineAt(codeBlock.closingFrom);

  decorations.push(
    Decoration.line({
      attributes: {
        "data-ose-code-language": codeBlock.language,
      },
      class: "markdown-code-block markdown-code-block-opening",
    }).range(openingLine.from),
  );

  for (
    let lineNumber = openingLine.number + 1;
    lineNumber < closingLine.number;
    lineNumber += 1
  ) {
    decorations.push(
      Decoration.line({
        class: "markdown-code-block markdown-code-block-body",
      }).range(view.state.doc.line(lineNumber).from),
    );
  }

  if (closingLine.number !== openingLine.number) {
    decorations.push(
      Decoration.line({
        class: "markdown-code-block markdown-code-block-closing",
      }).range(closingLine.from),
    );
  }

  return decorations;
}

function buildDecorations(view: EditorView) {
  const decorations: Array<Range<Decoration>> = [];
  const markdown = view.state.doc.toString();

  for (const codeBlock of findCodeBlockRanges(markdown)) {
    if (!isRangeVisible(view, codeBlock.from, codeBlock.to)) {
      continue;
    }

    decorations.push(...buildCodeBlockDecorations(codeBlock, view));
  }

  for (const quote of findQuoteLineRanges(markdown)) {
    if (!isRangeVisible(view, quote.from, quote.to)) {
      continue;
    }

    decorations.push(...buildQuoteDecorations(quote));
  }

  for (const list of findListLineRanges(markdown)) {
    if (!isRangeVisible(view, list.from, list.to)) {
      continue;
    }

    decorations.push(...buildListDecorations(list));
  }

  return Decoration.set(decorations, true);
}

function buildListDecorations(list: ListLineRange) {
  return [
    Decoration.line({
      attributes: {
        "data-ose-list-depth": String(list.depth),
        "data-ose-list-kind":
          list.kind === ListMarkdownSyntaxKind.ORDERED
            ? "ordered"
            : "unordered",
      },
      class: [
        "markdown-list",
        `markdown-list-${list.depth}`,
        list.kind === ListMarkdownSyntaxKind.ORDERED
          ? "markdown-list-ordered"
          : "markdown-list-unordered",
      ].join(" "),
    }).range(list.from),
    Decoration.mark({
      class: "markdown-list-marker",
    }).range(list.markerFrom, list.markerTo),
  ];
}

function buildQuoteDecorations(quote: QuoteLineRange) {
  return [
    Decoration.line({
      attributes: {
        "data-ose-quote-depth": String(quote.depth),
      },
      class: `markdown-quote markdown-quote-${quote.depth}`,
    }).range(quote.from),
    Decoration.mark({
      class: "markdown-quote-marker",
    }).range(quote.markerFrom, quote.markerTo),
  ];
}

function isRangeVisible(view: EditorView, from: number, to: number) {
  return view.visibleRanges.some(
    (range) => from <= range.to && to >= range.from,
  );
}

export const blockSyntaxExtension = (): Extension =>
  ViewPlugin.fromClass(BlockSyntaxView, {
    decorations: (plugin) => plugin.decorations,
  });
