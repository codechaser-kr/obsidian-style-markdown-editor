const InternalLinkSubpathType = {
  BLOCK: "BLOCK",
  BLOCK_SEARCH: "BLOCK_SEARCH",
  HEADING: "HEADING",
  HEADING_SEARCH: "HEADING_SEARCH",
} as const;

type InternalLinkSubpathType =
  | (typeof InternalLinkSubpathType)[keyof typeof InternalLinkSubpathType]
  | null;

export type { InternalLinkSubpathType };
export default InternalLinkSubpathType;
