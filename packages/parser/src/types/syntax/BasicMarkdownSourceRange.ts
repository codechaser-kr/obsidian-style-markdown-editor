import type { BasicMarkdownSourceRangeKind } from "./BasicMarkdownSourceRangeKind";

interface BasicMarkdownSourceRange {
  kind: BasicMarkdownSourceRangeKind;
  sourceFrom: number;
  sourceTo: number;
  syntaxFrom: number;
  syntaxTo: number;
}

export type { BasicMarkdownSourceRange };
