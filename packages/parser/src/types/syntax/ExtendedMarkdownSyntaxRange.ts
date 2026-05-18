import type { ExtendedMarkdownSyntaxKind } from "./ExtendedMarkdownSyntaxKind";

interface ExtendedMarkdownSyntaxRange {
  from: number;
  kind: ExtendedMarkdownSyntaxKind;
  to: number;
}

export type { ExtendedMarkdownSyntaxRange };
