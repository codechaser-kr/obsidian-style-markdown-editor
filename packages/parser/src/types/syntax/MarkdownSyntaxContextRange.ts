import type { MarkdownSyntaxContextKind } from "./MarkdownSyntaxContextKind";

interface MarkdownSyntaxContextRange {
  from: number;
  kind: MarkdownSyntaxContextKind;
  to: number;
}

export type { MarkdownSyntaxContextRange };
