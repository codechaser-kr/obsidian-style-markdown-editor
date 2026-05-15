import {
  findCodeBlockRanges,
  findEmbeds,
} from "@codechaser-kr/obsidian-markdown-parser";
import { type Extension, type Range } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  type ViewUpdate,
  ViewPlugin,
} from "@codemirror/view";

import type {
  MarkdownEditorActions,
  ResolveEmbedUrl,
  ResolvePdfData,
} from "@/types";
import MarkdownSourceRangeKind from "@/types/markdownSource/MarkdownSourceRangeKind";
import { hasRangeOverlap, isRangeVisible } from "@/utils/range";

import { EmbedWidget } from "./EmbedWidget";

interface EmbedExtensionOptions {
  getActions?: () => MarkdownEditorActions | undefined;
  resolveEmbedUrl?: ResolveEmbedUrl;
  resolvePdfData?: ResolvePdfData;
}

class EmbedView {
  decorations: DecorationSet;

  private readonly options: EmbedExtensionOptions;

  constructor(view: EditorView, options: EmbedExtensionOptions) {
    this.decorations = buildDecorations(view, options);
    this.options = options;
  }

  update(update: ViewUpdate) {
    if (!update.docChanged && !update.selectionSet && !update.viewportChanged) {
      return;
    }

    this.decorations = buildDecorations(update.view, this.options);
  }
}

function buildDecorations(view: EditorView, options: EmbedExtensionOptions) {
  const codeBlocks = findCodeBlockRanges(view.state.doc.toString());
  const decorations: Array<Range<Decoration>> = [];
  const markdown = view.state.doc.toString();

  for (const embed of findEmbeds(markdown)) {
    if (
      isEmbedActive(view, embed.from, embed.to) ||
      hasRangeOverlap(codeBlocks, embed.from, embed.to) ||
      !isRangeVisible(view.visibleRanges, embed.from, embed.to)
    ) {
      continue;
    }

    decorations.push(
      Decoration.replace({
        widget: new EmbedWidget({
          embed,
          getActions: options.getActions,
          resolveEmbedUrl: options.resolveEmbedUrl,
          resolvePdfData: options.resolvePdfData,
          sourceRange: {
            kind: MarkdownSourceRangeKind.EMBED,
            sourceFrom: embed.from,
            sourceTo: embed.to,
            syntaxFrom: embed.from,
            syntaxTo: embed.to,
          },
        }),
      }).range(embed.from, embed.to),
    );
  }

  return Decoration.set(decorations, true);
}

function isEmbedActive(view: EditorView, from: number, to: number) {
  return view.state.selection.ranges.some((range) => {
    if (range.empty) {
      return range.from > from && range.from < to;
    }

    return range.from < to && range.to > from;
  });
}

export const embedExtension = (options: EmbedExtensionOptions): Extension =>
  ViewPlugin.fromClass(
    class extends EmbedView {
      constructor(view: EditorView) {
        super(view, options);
      }
    },
    {
      decorations: (plugin) => plugin.decorations,
    },
  );
