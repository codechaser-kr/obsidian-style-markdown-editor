const ListMarkdownSyntaxKind = {
  ORDERED: "ORDERED",
  UNORDERED: "UNORDERED",
} as const;

type ListMarkdownSyntaxKind =
  (typeof ListMarkdownSyntaxKind)[keyof typeof ListMarkdownSyntaxKind];

export type { ListMarkdownSyntaxKind };
export default ListMarkdownSyntaxKind;
