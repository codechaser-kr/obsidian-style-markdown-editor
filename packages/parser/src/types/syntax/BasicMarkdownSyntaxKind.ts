const BasicMarkdownSyntaxKind = {
  BOLD: "BOLD",
  BOLD_ITALIC: "BOLD_ITALIC",
  HIGHLIGHT: "HIGHLIGHT",
  INLINE_CODE: "INLINE_CODE",
  ITALIC: "ITALIC",
  STRIKETHROUGH: "STRIKETHROUGH",
} as const;

type BasicMarkdownSyntaxKind =
  (typeof BasicMarkdownSyntaxKind)[keyof typeof BasicMarkdownSyntaxKind];

export type { BasicMarkdownSyntaxKind };
export default BasicMarkdownSyntaxKind;
