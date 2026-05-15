import type { InternalLinkFormat } from "./InternalLinkFormat";
import type { InternalLinkSubpathType } from "./InternalLinkSubpathType";

interface ParsedInternalLink {
  alias: string;
  format: InternalLinkFormat;
  path: string;
  rawTarget: string;
  source: string;
  subpath: string;
  subpathType: InternalLinkSubpathType;
}

export type { ParsedInternalLink };
