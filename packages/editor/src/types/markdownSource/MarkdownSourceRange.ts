import type { MarkdownSourceRangeKind } from "./MarkdownSourceRangeKind";

interface MarkdownSourceRange {
  kind: MarkdownSourceRangeKind;
  sourceFrom: number;
  sourceTo: number;
  syntaxFrom: number;
  syntaxTo: number;
}

export type { MarkdownSourceRange };
