import {
  ObsidianEmbedKind,
  type ParsedEmbed,
  type ParsedEmbedToken,
} from "../../types";

type ObsidianEmbedKindValue =
  (typeof ObsidianEmbedKind)[keyof typeof ObsidianEmbedKind];

const audioExtensions = new Set(["aac", "flac", "m4a", "mp3", "ogg", "wav"]);
const embedPattern = /!\[\[([^\]]+)\]\]/g;
const imageExtensions = new Set([
  "avif",
  "bmp",
  "gif",
  "jpeg",
  "jpg",
  "png",
  "svg",
  "webp",
]);

const parsePositiveInteger = (value: string) => {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
};

const getEmbedKind = (targetPath: string): ObsidianEmbedKindValue => {
  const extension = getFileExtension(targetPath);
  if (!extension || extension === "md") {
    return ObsidianEmbedKind.NOTE;
  }
  if (imageExtensions.has(extension)) {
    return ObsidianEmbedKind.IMAGE;
  }
  if (audioExtensions.has(extension)) {
    return ObsidianEmbedKind.AUDIO;
  }
  if (extension === "pdf") {
    return ObsidianEmbedKind.PDF;
  }
  return ObsidianEmbedKind.FILE;
};

const getFileExtension = (targetPath: string) => {
  const fileName = targetPath.split(/[\\/]/).pop() ?? "";
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex <= 0 || dotIndex === fileName.length - 1) {
    return "";
  }
  return fileName.slice(dotIndex + 1).toLowerCase();
};

const getTargetPathAndFragment = (target: string) => {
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
};

const parsePdfFragment = (fragment: string) => {
  if (!fragment.includes("=")) {
    return { pdfHeight: null, pdfPage: null };
  }

  const params = new URLSearchParams(fragment);
  return {
    pdfHeight: parsePositiveInteger(params.get("height") ?? ""),
    pdfPage: parsePositiveInteger(params.get("page") ?? ""),
  };
};

const parseSizeOption = (value: string) => {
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
};

export const parseEmbedContent = (
  rawContent: string,
  source = `![[${rawContent}]]`,
): ParsedEmbed | null => {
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
};

export const parseEmbed = (source: string): ParsedEmbed | null => {
  const match = /^!\[\[([^\]]+)\]\]$/.exec(source.trim());
  if (!match) {
    return null;
  }

  return parseEmbedContent(match[1] ?? "", source.trim());
};

export const findEmbeds = (markdown: string): ParsedEmbedToken[] => {
  const embeds: ParsedEmbedToken[] = [];

  embedPattern.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = embedPattern.exec(markdown)) !== null) {
    const source = match[0] ?? "";
    const parsed = parseEmbedContent(match[1] ?? "", source);
    if (!parsed) {
      continue;
    }

    embeds.push({
      ...parsed,
      from: match.index,
      to: match.index + source.length,
    });
  }

  return embeds;
};
