import {
  InternalLinkFormat,
  InternalLinkSubpathType,
  type ParsedInternalLink,
  type ParsedInternalLinkToken,
} from "../../types";

type InternalLinkFormatValue =
  (typeof InternalLinkFormat)[keyof typeof InternalLinkFormat];

const wikiInternalLinkPattern = /\[\[([^\]]+)\]\]/g;

const decodeInternalLinkTarget = (target: string) => {
  try {
    return decodeURIComponent(target);
  } catch {
    return target;
  }
};

const decodeMarkdownPathPart = (
  format: InternalLinkFormatValue,
  target: string,
) =>
  format === InternalLinkFormat.MARKDOWN
    ? decodeInternalLinkTarget(target)
    : target;

const hasUriScheme = (value: string) => /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(value);

const parseMarkdownDestination = (rawDestination: string) => {
  const trimmed = rawDestination.trim();
  if (!trimmed) {
    return "";
  }

  if (trimmed.startsWith("<") && trimmed.endsWith(">")) {
    return trimmed.slice(1, -1).trim();
  }

  const destinationWithoutTitle = trimmed.match(/^(\S+)/);
  return destinationWithoutTitle?.[1] ?? "";
};

const parsePathTarget = (
  rawTarget: string,
  alias: string,
  format: InternalLinkFormatValue,
): Omit<ParsedInternalLink, "source"> => {
  if (rawTarget.startsWith("##")) {
    return {
      alias,
      format,
      path: "",
      rawTarget,
      subpath: decodeMarkdownPathPart(format, rawTarget.slice(2).trim()),
      subpathType: InternalLinkSubpathType.HEADING_SEARCH,
    };
  }

  if (rawTarget.startsWith("^^")) {
    return {
      alias,
      format,
      path: "",
      rawTarget,
      subpath: decodeMarkdownPathPart(format, rawTarget.slice(2).trim()),
      subpathType: InternalLinkSubpathType.BLOCK_SEARCH,
    };
  }

  const hashIndex = rawTarget.indexOf("#");
  if (hashIndex === -1) {
    return {
      alias,
      format,
      path: decodeMarkdownPathPart(format, rawTarget),
      rawTarget,
      subpath: "",
      subpathType: null,
    };
  }

  const path = decodeMarkdownPathPart(
    format,
    rawTarget.slice(0, hashIndex).trim(),
  );
  const rawSuffix = rawTarget.slice(hashIndex + 1).trim();
  const isBlockReference = rawSuffix.startsWith("^");
  const subpath = decodeMarkdownPathPart(
    format,
    isBlockReference ? rawSuffix.slice(1).trim() : rawSuffix,
  );

  return {
    alias,
    format,
    path,
    rawTarget,
    subpath,
    subpathType: isBlockReference
      ? InternalLinkSubpathType.BLOCK
      : InternalLinkSubpathType.HEADING,
  };
};

export const parseWikiInternalLinkContent = (
  rawContent: string,
  source = `[[${rawContent}]]`,
): ParsedInternalLink | null => {
  const separatorIndex = rawContent.indexOf("|");
  const rawTarget =
    separatorIndex >= 0
      ? rawContent.slice(0, separatorIndex).trim()
      : rawContent.trim();
  const alias =
    separatorIndex >= 0 ? rawContent.slice(separatorIndex + 1).trim() : "";

  if (!rawTarget) {
    return null;
  }

  return {
    ...parsePathTarget(rawTarget, alias, InternalLinkFormat.WIKI),
    source,
  };
};

export const parseMarkdownInternalLink = (
  label: string,
  rawDestination: string,
  source = `[${label}](${rawDestination})`,
): ParsedInternalLink | null => {
  const destination = parseMarkdownDestination(rawDestination);
  if (!destination || hasUriScheme(destination)) {
    return null;
  }

  return {
    ...parsePathTarget(destination, label.trim(), InternalLinkFormat.MARKDOWN),
    source,
  };
};

export const parseInternalLink = (
  source: string,
): ParsedInternalLink | null => {
  const trimmed = source.trim();
  const wikiMatch = /^\[\[([^\]]+)\]\]$/.exec(trimmed);
  if (wikiMatch) {
    return parseWikiInternalLinkContent(wikiMatch[1] ?? "", trimmed);
  }

  const markdownMatch = /^\[([^\]]*)\]\(([^)]*)\)$/.exec(trimmed);
  if (markdownMatch) {
    return parseMarkdownInternalLink(
      markdownMatch[1] ?? "",
      markdownMatch[2] ?? "",
      trimmed,
    );
  }

  return null;
};

export const findWikiInternalLinks = (
  markdown: string,
): ParsedInternalLinkToken[] => {
  const links: ParsedInternalLinkToken[] = [];

  wikiInternalLinkPattern.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = wikiInternalLinkPattern.exec(markdown)) !== null) {
    const source = match[0] ?? "";
    const parsed = parseWikiInternalLinkContent(match[1] ?? "", source);
    if (!parsed) {
      continue;
    }

    links.push({
      ...parsed,
      from: match.index,
      to: match.index + source.length,
    });
  }

  return links;
};
