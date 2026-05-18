import type { BasicMarkdownSyntaxKind } from "./BasicMarkdownSyntaxKind";

interface BasicMarkdownSyntaxRange {
  from: number;
  kind: BasicMarkdownSyntaxKind;
  to: number;
}

export type { BasicMarkdownSyntaxRange };
