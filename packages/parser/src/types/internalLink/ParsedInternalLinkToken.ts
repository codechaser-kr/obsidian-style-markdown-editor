import type { ParsedInternalLink } from "./ParsedInternalLink";

type ParsedInternalLinkToken = ParsedInternalLink & {
  from: number;
  to: number;
};

export type { ParsedInternalLinkToken };
