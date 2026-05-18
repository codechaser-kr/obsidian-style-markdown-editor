const BasicMarkdownSourceRangeKind = {
  CODE: "CODE",
  EMPHASIS: "EMPHASIS",
  HEADING: "HEADING",
} as const;

type BasicMarkdownSourceRangeKind =
  (typeof BasicMarkdownSourceRangeKind)[keyof typeof BasicMarkdownSourceRangeKind];

export type { BasicMarkdownSourceRangeKind };
export default BasicMarkdownSourceRangeKind;
