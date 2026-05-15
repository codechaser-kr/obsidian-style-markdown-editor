import {
  ListMarkdownSyntaxKind,
  type CodeBlockRange,
  type ListLineRange,
  type QuoteLineRange,
} from "@/types";

interface LineInfo {
  from: number;
  number: number;
  text: string;
  to: number;
}

const FENCE_LINE_PATTERN = /^( {0,3})(`{3,}|~{3,})(.*)$/;
const ORDERED_LIST_PATTERN =
  /^(?<indent>\s*)(?<marker>(?<number>\d+)(?<delimiter>[.)])(?<space>\s+))/;
const QUOTE_LINE_PATTERN = /^(?<leading> {0,3})(?<quotePrefix>(?:>\s*)+)/;
const TASK_LIST_PATTERN = /^\s*[-+*]\s+\[[ xX?\->!]\](?=\s|$)/;
const UNORDERED_LIST_PATTERN =
  /^(?<indent>\s*)(?<marker>(?<bullet>[-+*])(?<space>\s+))/;

function countIndentColumns(indent: string) {
  let columnCount = 0;

  for (const char of indent) {
    columnCount += char === "\t" ? 4 : 1;
  }

  return columnCount;
}

function getCodeBlockBodyFrom(lines: readonly LineInfo[], index: number) {
  return lines[index + 1]?.from ?? lines[index]?.to ?? 0;
}

function getCodeBlockBodyTo(closingLine: LineInfo | undefined) {
  return closingLine ? Math.max(closingLine.from - 1, 0) : 0;
}

function getLineInfos(markdown: string) {
  const lines: LineInfo[] = [];
  const parts = markdown.split("\n");
  let from = 0;

  for (let index = 0; index < parts.length; index += 1) {
    const text = parts[index] ?? "";
    const to = from + text.length;

    lines.push({
      from,
      number: index + 1,
      text,
      to,
    });

    from = to + 1;
  }

  return lines;
}

function hasRangeOverlap(
  ranges: readonly Pick<CodeBlockRange, "from" | "to">[],
  from: number,
  to: number,
) {
  return ranges.some((range) => from < range.to && to > range.from);
}

function isClosingFenceLine(lineText: string, marker: string) {
  const trimmed = lineText.trim();
  const fence = trimmed.match(/^(`{3,}|~{3,})/)?.[1] ?? "";

  return (
    fence.length >= marker.length &&
    fence[0] === marker[0] &&
    trimmed.slice(fence.length).trim() === ""
  );
}

export function findCodeBlockRanges(markdown: string) {
  const codeBlocks: CodeBlockRange[] = [];
  const lines = getLineInfos(markdown);
  let index = 0;

  while (index < lines.length) {
    const openingLine = lines[index]!;
    const openingMatch = FENCE_LINE_PATTERN.exec(openingLine.text);

    if (!openingMatch) {
      index += 1;
      continue;
    }

    const marker = openingMatch[2] ?? "";
    const language = (openingMatch[3] ?? "").trim();
    let closingIndex = index;

    for (let nextIndex = index + 1; nextIndex < lines.length; nextIndex += 1) {
      if (isClosingFenceLine(lines[nextIndex]!.text, marker)) {
        closingIndex = nextIndex;
        break;
      }
    }

    const closingLine = lines[closingIndex];
    const bodyFrom = getCodeBlockBodyFrom(lines, index);
    const bodyTo =
      closingIndex === index ? bodyFrom : getCodeBlockBodyTo(closingLine);

    codeBlocks.push({
      bodyFrom,
      bodyTo,
      closingFrom: closingLine?.from ?? openingLine.to,
      closingTo: closingLine?.to ?? openingLine.to,
      from: openingLine.from,
      language,
      openingFrom: openingLine.from,
      openingTo: openingLine.to,
      to: closingLine?.to ?? openingLine.to,
    });

    index = closingIndex + 1;
  }

  return codeBlocks;
}

export function findListLineRanges(markdown: string) {
  const codeBlocks = findCodeBlockRanges(markdown);
  const ranges: ListLineRange[] = [];

  for (const line of getLineInfos(markdown)) {
    if (hasRangeOverlap(codeBlocks, line.from, line.to)) {
      continue;
    }

    const unorderedMatch = UNORDERED_LIST_PATTERN.exec(line.text);
    const orderedMatch = ORDERED_LIST_PATTERN.exec(line.text);
    const match = unorderedMatch ?? orderedMatch;

    if (!match?.groups || TASK_LIST_PATTERN.test(line.text)) {
      continue;
    }

    const indent = match.groups.indent ?? "";
    const markerText = match.groups.marker ?? "";
    const markerFrom = line.from + indent.length;
    const markerTo = markerFrom + markerText.length;
    const kind = unorderedMatch
      ? ListMarkdownSyntaxKind.UNORDERED
      : ListMarkdownSyntaxKind.ORDERED;

    ranges.push({
      contentFrom: markerTo,
      depth: Math.floor(countIndentColumns(indent) / 2) + 1,
      from: line.from,
      kind,
      marker: match.groups.bullet ?? match.groups.number ?? "",
      markerFrom,
      markerText,
      markerTo,
      to: line.to,
    });
  }

  return ranges;
}

export function findQuoteLineRanges(markdown: string) {
  const codeBlocks = findCodeBlockRanges(markdown);
  const ranges: QuoteLineRange[] = [];

  for (const line of getLineInfos(markdown)) {
    if (hasRangeOverlap(codeBlocks, line.from, line.to)) {
      continue;
    }

    const match = QUOTE_LINE_PATTERN.exec(line.text);

    if (!match?.groups) {
      continue;
    }

    const leading = match.groups.leading ?? "";
    const quotePrefix = match.groups.quotePrefix ?? "";
    const markerFrom = line.from + leading.length;
    const markerTo = markerFrom + quotePrefix.length;

    ranges.push({
      contentFrom: markerTo,
      depth: [...quotePrefix].filter((char) => char === ">").length,
      from: line.from,
      markerFrom,
      markerTo,
      to: line.to,
    });
  }

  return ranges;
}
