const InternalLinkFormat = {
  MARKDOWN: "MARKDOWN",
  WIKI: "WIKI",
} as const;

type InternalLinkFormat =
  (typeof InternalLinkFormat)[keyof typeof InternalLinkFormat];

export type { InternalLinkFormat };
export default InternalLinkFormat;
