const MarkdownSourceRangeKind = {
  CODE: "CODE",
  EMPHASIS: "EMPHASIS",
  HEADING: "HEADING",
} as const;

type MarkdownSourceRangeKind =
  (typeof MarkdownSourceRangeKind)[keyof typeof MarkdownSourceRangeKind];

export type { MarkdownSourceRangeKind };
export default MarkdownSourceRangeKind;
