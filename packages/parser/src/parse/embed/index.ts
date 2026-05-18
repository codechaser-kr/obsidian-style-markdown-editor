import {
  ObsidianEmbedKind,
  type ParsedEmbed,
  type ParsedEmbedToken,
} from "@/types";

import {
  findMarkdownSyntaxContextRanges,
  hasMarkdownSyntaxContextOverlap,
} from "../syntax-context";

type ObsidianEmbedKindValue =
  (typeof ObsidianEmbedKind)[keyof typeof ObsidianEmbedKind];

const AUDIO_EXTENSIONS = new Set(["aac", "flac", "m4a", "mp3", "ogg", "wav"]);
const EMBED_PATTERN = /!\[\[([^\]]+)\]\]/g;
const IMAGE_EXTENSIONS = new Set([
  "avif",
  "bmp",
  "gif",
  "jpeg",
  "jpg",
  "png",
  "svg",
  "webp",
]);

function getEmbedKind(targetPath: string): ObsidianEmbedKindValue {
  const extension = getFileExtension(targetPath);
  if (!extension || extension === "md") {
    return ObsidianEmbedKind.NOTE;
  }
  if (IMAGE_EXTENSIONS.has(extension)) {
    return ObsidianEmbedKind.IMAGE;
  }
  if (AUDIO_EXTENSIONS.has(extension)) {
    return ObsidianEmbedKind.AUDIO;
  }
  if (extension === "pdf") {
    return ObsidianEmbedKind.PDF;
  }
  return ObsidianEmbedKind.FILE;
}

function getFileExtension(targetPath: string) {
  const fileName = targetPath.split(/[\\/]/).pop() ?? "";
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex <= 0 || dotIndex === fileName.length - 1) {
    return "";
  }
  return fileName.slice(dotIndex + 1).toLowerCase();
}

function getTargetPathAndFragment(target: string) {
  const hashIndex = target.indexOf("#");
  if (hashIndex < 0) {
    return {
      fragment: "",
      targetPath: target.trim(),
    };
  }

  return {
    fragment: target.slice(hashIndex + 1).trim(),
    targetPath: target.slice(0, hashIndex).trim(),
  };
}

function parsePdfFragment(fragment: string) {
  if (!fragment.includes("=")) {
    return { pdfHeight: null, pdfPage: null };
  }

  const params = new URLSearchParams(fragment);
  return {
    pdfHeight: parsePositiveInteger(params.get("height") ?? ""),
    pdfPage: parsePositiveInteger(params.get("page") ?? ""),
  };
}

function parsePositiveInteger(value: string) {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function parseSizeOption(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return { height: null, isSizeOption: false, width: null };
  }

  const sizeMatch = /^(\d+)(?:x(\d+))?$/i.exec(trimmed);
  if (!sizeMatch) {
    return { height: null, isSizeOption: false, width: null };
  }

  const width = parsePositiveInteger(sizeMatch[1] ?? "");
  const height = parsePositiveInteger(sizeMatch[2] ?? "");
  if (!width) {
    return { height: null, isSizeOption: false, width: null };
  }

  return { height, isSizeOption: true, width };
}

export function findEmbeds(markdown: string): ParsedEmbedToken[] {
  const embeds: ParsedEmbedToken[] = [];
  const excludedRanges = findMarkdownSyntaxContextRanges(markdown, {
    includeInlineCode: true,
  });

  EMBED_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = EMBED_PATTERN.exec(markdown)) !== null) {
    const source = match[0] ?? "";
    const from = match.index;
    const to = from + source.length;
    const parsed = parseEmbedContent(match[1] ?? "", source);
    if (!parsed || hasMarkdownSyntaxContextOverlap(excludedRanges, from, to)) {
      continue;
    }

    embeds.push({
      ...parsed,
      from,
      to,
    });
  }

  return embeds;
}

export function parseEmbed(source: string): ParsedEmbed | null {
  const match = /^!\[\[([^\]]+)\]\]$/.exec(source.trim());
  if (!match) {
    return null;
  }

  return parseEmbedContent(match[1] ?? "", source.trim());
}

export function parseEmbedContent(
  rawContent: string,
  source = `![[${rawContent}]]`,
): ParsedEmbed | null {
  const normalizedContent = rawContent.replace(/\\+\|/g, "|");
  const separatorIndex = normalizedContent.indexOf("|");
  const targetSegment =
    separatorIndex >= 0
      ? normalizedContent.slice(0, separatorIndex)
      : normalizedContent;
  const optionSegment =
    separatorIndex >= 0 ? normalizedContent.slice(separatorIndex + 1) : "";
  const target = targetSegment.trim();
  if (!target) {
    return null;
  }

  const { fragment, targetPath } = getTargetPathAndFragment(target);
  const kind = getEmbedKind(targetPath);
  const { height, isSizeOption, width } = parseSizeOption(optionSegment);
  const label =
    isSizeOption || !optionSegment.trim() ? target : optionSegment.trim();
  const { pdfHeight, pdfPage } =
    kind === ObsidianEmbedKind.PDF
      ? parsePdfFragment(fragment)
      : { pdfHeight: null, pdfPage: null };

  return {
    content: rawContent,
    fragment,
    height,
    kind,
    label,
    pdfHeight,
    pdfPage,
    source,
    target,
    targetPath,
    width,
  };
}
