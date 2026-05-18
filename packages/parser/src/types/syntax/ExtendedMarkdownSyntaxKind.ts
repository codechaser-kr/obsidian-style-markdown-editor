const ExtendedMarkdownSyntaxKind = {
  EXTERNAL_LINK: "EXTERNAL_LINK",
  FOOTNOTE_DEFINITION: "FOOTNOTE_DEFINITION",
  FOOTNOTE_INLINE: "FOOTNOTE_INLINE",
  FOOTNOTE_REFERENCE: "FOOTNOTE_REFERENCE",
  HORIZONTAL_RULE: "HORIZONTAL_RULE",
  INTERNAL_LINK: "INTERNAL_LINK",
  MATH_BLOCK: "MATH_BLOCK",
  MATH_INLINE: "MATH_INLINE",
  TAG: "TAG",
} as const;

type ExtendedMarkdownSyntaxKind =
  (typeof ExtendedMarkdownSyntaxKind)[keyof typeof ExtendedMarkdownSyntaxKind];

export type { ExtendedMarkdownSyntaxKind };
export default ExtendedMarkdownSyntaxKind;
