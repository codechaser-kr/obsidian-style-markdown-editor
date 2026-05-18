import type { ListMarkdownSyntaxKind } from "./ListMarkdownSyntaxKind";

interface ListLineRange {
  contentFrom: number;
  depth: number;
  from: number;
  kind: ListMarkdownSyntaxKind;
  marker: string;
  markerFrom: number;
  markerText: string;
  markerTo: number;
  to: number;
}

export type { ListLineRange };
