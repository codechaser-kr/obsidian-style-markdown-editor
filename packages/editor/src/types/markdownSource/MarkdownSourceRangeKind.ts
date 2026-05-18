import { BasicMarkdownSourceRangeKind } from "@codechaser-kr/obsidian-markdown-parser";

const MarkdownSourceRangeKind = {
  ...BasicMarkdownSourceRangeKind,
  EMBED: "EMBED",
} as const;

type MarkdownSourceRangeKind =
  (typeof MarkdownSourceRangeKind)[keyof typeof MarkdownSourceRangeKind];

export type { MarkdownSourceRangeKind };
export default MarkdownSourceRangeKind;
