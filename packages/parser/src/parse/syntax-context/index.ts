import {
  BasicMarkdownSyntaxKind,
  MarkdownSyntaxContextKind,
  type MarkdownSyntaxContextRange,
} from "@/types";
import { getLineInfos } from "@/utils/line";

import { findInlineSyntaxRanges } from "../basic-syntax";
import { findCodeBlockRanges } from "../block-syntax";

interface FindMarkdownSyntaxContextRangesOptions {
  includeInlineCode?: boolean;
}

function compareMarkdownSyntaxContextRanges(
  left: Pick<MarkdownSyntaxContextRange, "from" | "to">,
  right: Pick<MarkdownSyntaxContextRange, "from" | "to">,
) {
  return left.from - right.from || right.to - left.to;
}

function findInlineCodeContextRanges(
  markdown: string,
  codeBlocks: ReadonlyArray<Pick<MarkdownSyntaxContextRange, "from" | "to">>,
) {
  const ranges: MarkdownSyntaxContextRange[] = [];

  for (const line of getLineInfos(markdown)) {
    if (hasMarkdownSyntaxContextOverlap(codeBlocks, line.from, line.to)) {
      continue;
    }

    for (const range of findInlineSyntaxRanges(line.text, line.from)) {
      if (range.kind !== BasicMarkdownSyntaxKind.INLINE_CODE) {
        continue;
      }

      ranges.push({
        from: range.from,
        kind: MarkdownSyntaxContextKind.INLINE_CODE,
        to: range.to,
      });
    }
  }

  return ranges;
}

export function findMarkdownSyntaxContextRanges(
  markdown: string,
  options: FindMarkdownSyntaxContextRangesOptions = {},
) {
  const codeBlockRanges = findCodeBlockRanges(markdown).map((range) => ({
    from: range.from,
    kind: MarkdownSyntaxContextKind.CODE_BLOCK,
    to: range.to,
  }));
  const inlineCodeRanges = options.includeInlineCode
    ? findInlineCodeContextRanges(markdown, codeBlockRanges)
    : [];

  return [...codeBlockRanges, ...inlineCodeRanges].sort(
    compareMarkdownSyntaxContextRanges,
  );
}

export function hasMarkdownSyntaxContextOverlap(
  ranges: readonly Pick<MarkdownSyntaxContextRange, "from" | "to">[],
  from: number,
  to: number,
) {
  return ranges.some((range) => from < range.to && to > range.from);
}
