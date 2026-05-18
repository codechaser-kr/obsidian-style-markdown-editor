const MarkdownSyntaxContextKind = {
  CODE_BLOCK: "CODE_BLOCK",
  INLINE_CODE: "INLINE_CODE",
} as const;

type MarkdownSyntaxContextKind =
  (typeof MarkdownSyntaxContextKind)[keyof typeof MarkdownSyntaxContextKind];

export type { MarkdownSyntaxContextKind };
export default MarkdownSyntaxContextKind;
