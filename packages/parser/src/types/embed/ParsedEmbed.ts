import type { ObsidianEmbedKind } from "./ObsidianEmbedKind";

interface ParsedEmbed {
  content: string;
  fragment: string;
  height: number | null;
  kind: ObsidianEmbedKind;
  label: string;
  pdfHeight: number | null;
  pdfPage: number | null;
  source: string;
  target: string;
  targetPath: string;
  width: number | null;
}

export type { ParsedEmbed };
