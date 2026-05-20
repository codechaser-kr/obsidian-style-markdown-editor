import { hasMarkdownSyntaxContextOverlap } from "@codechaser-kr/obsidian-markdown-parser";
import {
  type ChangeDesc,
  type EditorState,
  StateEffect,
  StateField,
  type Transaction,
} from "@codemirror/state";

import { getMarkdownSyntaxContextRanges } from "../markdownSyntaxContext";
import type {
  ChangedLineRange,
  CollapsedHeadingRange,
  FoldPlaceholderRange,
  HeadingInfo,
  HeadingInfoUpdateResult,
  HeadingState,
} from "./types";

const HEADING_LINE_PATTERN = /^(?<leading> {0,3})(?<marks>#{1,6})(?<rest>.*)$/;

const headingStateField = StateField.define<HeadingState>({
  create: (state) => createHeadingState(state, new Set()),
  update: (value, transaction) => {
    const toggleEffects = transaction.effects.filter((effect) =>
      effect.is(toggleFoldEffect),
    );

    if (!transaction.docChanged && toggleEffects.length === 0) {
      return value;
    }

    const headingInfoUpdateResult = transaction.docChanged
      ? getHeadingInfosAfterDocChange(transaction, value.infos)
      : { changedRanges: [], infos: value.infos, strategy: "mapped" as const };
    const infos = headingInfoUpdateResult.infos;
    const foldedLineFroms = new Set<number>();
    const foldedLineFromsToUnfold = transaction.docChanged
      ? getFoldedLineFromsWithCollapsedEndInput(transaction, value)
      : new Set<number>();

    for (const lineFrom of value.foldedLineFroms) {
      foldedLineFroms.add(
        transaction.docChanged
          ? transaction.changes.mapPos(lineFrom)
          : lineFrom,
      );
    }

    for (const effect of toggleEffects) {
      if (!effect.is(toggleFoldEffect)) {
        continue;
      }

      if (foldedLineFroms.has(effect.value)) {
        foldedLineFroms.delete(effect.value);
      } else {
        foldedLineFroms.add(effect.value);
      }
    }

    for (const lineFrom of foldedLineFromsToUnfold) {
      foldedLineFroms.delete(transaction.changes.mapPos(lineFrom));
    }

    const infoByLineFrom = createHeadingInfoByLineFrom(infos);
    const inputUnfoldedRanges = getInputUnfoldedHeadingRanges(
      transaction,
      foldedLineFromsToUnfold,
      infoByLineFrom,
    );
    const normalizedFoldedLineFroms = normalizeFoldedLineFroms(
      foldedLineFroms,
      infoByLineFrom,
    );
    const collapsedRanges = buildCollapsedRanges(
      transaction.state,
      normalizedFoldedLineFroms,
      infoByLineFrom,
    );
    const placeholderRanges = buildFoldPlaceholderRanges(
      transaction.state,
      normalizedFoldedLineFroms,
      infoByLineFrom,
    );

    return {
      changedRanges: [
        ...headingInfoUpdateResult.changedRanges,
        ...inputUnfoldedRanges,
      ],
      collapsedRanges,
      foldedLineFroms: normalizedFoldedLineFroms,
      infoByLineFrom,
      infos,
      placeholderRangeByLineFrom: createRangeByLineFrom(placeholderRanges),
      placeholderRanges,
    };
  },
});
const toggleFoldEffect = StateEffect.define<number>();

function buildCollapsedRanges(
  state: EditorState,
  foldedLineFroms: ReadonlySet<number>,
  infoByLineFrom: ReadonlyMap<number, HeadingInfo>,
) {
  const ranges: CollapsedHeadingRange[] = [];

  for (const lineFrom of Array.from(foldedLineFroms).sort(
    (left, right) => left - right,
  )) {
    const info = infoByLineFrom.get(lineFrom);

    if (
      !info ||
      !info.isRoot ||
      !info.content ||
      info.collapseEndLineNumber <= info.lineNumber
    ) {
      continue;
    }

    ranges.push({
      from: state.doc.line(info.lineNumber + 1).from,
      lineFrom: info.from,
      to: state.doc.line(info.collapseEndLineNumber).to,
    });
  }

  return ranges;
}
function buildFoldPlaceholderRanges(
  state: EditorState,
  foldedLineFroms: ReadonlySet<number>,
  infoByLineFrom: ReadonlyMap<number, HeadingInfo>,
) {
  const ranges: FoldPlaceholderRange[] = [];

  for (const lineFrom of foldedLineFroms) {
    const info = infoByLineFrom.get(lineFrom);

    if (
      !info ||
      !info.isRoot ||
      !info.content ||
      info.collapseEndLineNumber <= info.lineNumber
    ) {
      continue;
    }

    ranges.push({
      from: state.doc.line(info.lineNumber + 1).from - 1,
      lineFrom: info.from,
      to: state.doc.line(info.collapseEndLineNumber).to,
    });
  }

  return ranges;
}
function canMapHeadingInfos(
  transaction: Transaction,
  infos: readonly HeadingInfo[],
) {
  let canMap = true;

  transaction.changes.iterChangedRanges((fromA, toA, fromB, toB) => {
    if (
      doesChangedRangeRequireHeadingRescan(
        transaction,
        infos,
        fromA,
        toA,
        fromB,
        toB,
      )
    ) {
      canMap = false;
    }
  });

  return canMap;
}
function createHeadingInfoByLineFrom(infos: readonly HeadingInfo[]) {
  return new Map(infos.map((info) => [info.from, info]));
}
function createHeadingState(
  state: EditorState,
  foldedLineFroms: ReadonlySet<number>,
  infos: readonly HeadingInfo[] = finalizeHeadingInfos(
    scanHeadingInfos(state),
    state.doc.lines,
  ),
): HeadingState {
  const infoByLineFrom = createHeadingInfoByLineFrom(infos);
  const normalizedFoldedLineFroms = normalizeFoldedLineFroms(
    foldedLineFroms,
    infoByLineFrom,
  );
  const collapsedRanges = buildCollapsedRanges(
    state,
    normalizedFoldedLineFroms,
    infoByLineFrom,
  );
  const placeholderRanges = buildFoldPlaceholderRanges(
    state,
    normalizedFoldedLineFroms,
    infoByLineFrom,
  );

  return {
    changedRanges: [],
    collapsedRanges,
    foldedLineFroms: normalizedFoldedLineFroms,
    infoByLineFrom,
    infos,
    placeholderRangeByLineFrom: createRangeByLineFrom(placeholderRanges),
    placeholderRanges,
  };
}
function createRangeByLineFrom<RangeValue extends { lineFrom: number }>(
  ranges: readonly RangeValue[],
) {
  return new Map(ranges.map((range) => [range.lineFrom, range]));
}
function doesChangedRangeRequireHeadingRescan(
  transaction: Transaction,
  infos: readonly HeadingInfo[],
  fromA: number,
  toA: number,
  fromB: number,
  toB: number,
) {
  const oldLineRange = getChangedLineRange(transaction.startState, fromA, toA);
  const newLineRange = getChangedLineRange(transaction.state, fromB, toB);

  return (
    isLineRangeTouchingHeadingInfo(oldLineRange, infos) ||
    hasHeadingStructuralToken(
      getLineRangeText(transaction.startState, oldLineRange),
    ) ||
    hasHeadingStructuralToken(getLineRangeText(transaction.state, newLineRange))
  );
}
function finalizeHeadingInfos(
  infos: HeadingInfo[],
  lastLineNumber: number,
): HeadingInfo[] {
  const nextHeadingByLevel: Array<HeadingInfo | null> = Array.from(
    { length: 6 },
    () => null,
  );

  for (let index = infos.length - 1; index >= 0; index -= 1) {
    const info = infos[index]!;
    const levelIndex = info.level - 1;
    let nextBoundary: HeadingInfo | null = null;

    for (
      let candidateLevelIndex = 0;
      candidateLevelIndex <= levelIndex;
      candidateLevelIndex += 1
    ) {
      const candidate = nextHeadingByLevel[candidateLevelIndex];

      if (
        candidate &&
        (!nextBoundary || candidate.lineNumber < nextBoundary.lineNumber)
      ) {
        nextBoundary = candidate;
      }
    }

    info.collapseEndLineNumber = nextBoundary
      ? nextBoundary.lineNumber - 1
      : lastLineNumber;
    nextHeadingByLevel[levelIndex] = info;
  }

  return infos;
}
function findFirstHeadingIndexAtOrAfter(
  infos: readonly HeadingInfo[],
  position: number,
) {
  let high = infos.length;
  let low = 0;

  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const info = infos[middle]!;

    if (info.to < position) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  return low;
}
function getChangedLineRange(state: EditorState, from: number, to: number) {
  const safeFrom = Math.min(from, state.doc.length);
  const safeTo = Math.min(Math.max(to, from), state.doc.length);
  const fromLine = state.doc.lineAt(safeFrom);
  const toLine = state.doc.lineAt(safeTo);

  return {
    from: fromLine.from,
    to: toLine.to,
  };
}
function getChangedLineRanges(transaction: Transaction) {
  const ranges: ChangedLineRange[] = [];

  transaction.changes.iterChangedRanges((fromA, toA, fromB, toB) => {
    const oldStartLineNumber = transaction.startState.doc.lineAt(fromA).number;
    const oldEndLineNumber = transaction.startState.doc.lineAt(
      Math.max(fromA, toA - 1),
    ).number;
    const newStartLineNumber = transaction.state.doc.lineAt(fromB).number;
    const newEndLineNumber = transaction.state.doc.lineAt(
      Math.max(fromB, toB - 1),
    ).number;
    const previousRange = ranges[ranges.length - 1];

    if (
      previousRange &&
      oldStartLineNumber <= previousRange.oldEndLineNumber + 1 &&
      newStartLineNumber <= previousRange.newEndLineNumber + 1
    ) {
      previousRange.oldEndLineNumber = Math.max(
        previousRange.oldEndLineNumber,
        oldEndLineNumber,
      );
      previousRange.newEndLineNumber = Math.max(
        previousRange.newEndLineNumber,
        newEndLineNumber,
      );
      return;
    }

    ranges.push({
      newEndLineNumber,
      newStartLineNumber,
      oldEndLineNumber,
      oldStartLineNumber,
    });
  });

  return ranges;
}
function getChangedLineRangesInState(
  state: EditorState,
  changedLineRanges: readonly ChangedLineRange[],
) {
  return changedLineRanges.map((range) =>
    getLineRangeFromLineNumbers(
      state,
      range.newStartLineNumber,
      range.newEndLineNumber,
    ),
  );
}
function getFoldToggleRanges(
  state: EditorState,
  headingState: HeadingState,
  toggleEffects: readonly StateEffect<number>[],
) {
  const ranges: Array<Pick<HeadingInfo, "from" | "to">> = [];

  for (const effect of toggleEffects) {
    if (!effect.is(toggleFoldEffect)) {
      continue;
    }

    const info = headingState.infoByLineFrom.get(effect.value);

    if (info) {
      ranges.push(getSectionRangeFromHeading(state, info));
    }
  }

  return ranges;
}
function getFoldedLineFromsWithCollapsedEndInput(
  transaction: Transaction,
  headingState: HeadingState,
) {
  const lineFroms = new Set<number>();

  transaction.changes.iterChangedRanges((fromA, toA, fromB, toB) => {
    if (fromA !== toA || fromB === toB) {
      return;
    }

    for (const range of headingState.collapsedRanges) {
      if (fromA === range.to || fromA === range.to + 1) {
        lineFroms.add(range.lineFrom);
      }
    }
  });

  return lineFroms;
}
function getInputUnfoldedHeadingRanges(
  transaction: Transaction,
  lineFroms: ReadonlySet<number>,
  infoByLineFrom: ReadonlyMap<number, HeadingInfo>,
) {
  const ranges: Array<Pick<HeadingInfo, "from" | "to">> = [];

  for (const lineFrom of lineFroms) {
    const info = infoByLineFrom.get(transaction.changes.mapPos(lineFrom));

    if (info) {
      ranges.push(getSectionRangeFromHeading(transaction.state, info));
    }
  }

  return ranges;
}
function getHeadingByLineFrom(
  infoByLineFrom: ReadonlyMap<number, HeadingInfo>,
  lineFrom: number,
) {
  return infoByLineFrom.get(lineFrom) ?? null;
}
function getHeadingInfo(
  lineText: string,
  lineFrom: number,
  lineNumber: number,
): HeadingInfo | null {
  const match = HEADING_LINE_PATTERN.exec(lineText);

  if (!match?.groups) {
    return null;
  }

  const leading = match.groups.leading ?? "";
  const marks = match.groups.marks ?? "";
  const rest = match.groups.rest ?? "";

  if (rest && !/^[ \t]/.test(rest)) {
    return null;
  }

  const spacing = rest.match(/^[ \t]*/)?.[0] ?? "";
  const content = rest.slice(spacing.length);
  const formattingFrom = lineFrom + leading.length;
  const formattingTo = formattingFrom + marks.length + spacing.length;

  return {
    collapseEndLineNumber: lineNumber,
    content,
    contentFrom: formattingTo,
    formattingFrom,
    formattingTo,
    from: lineFrom,
    isRoot: leading.length === 0,
    leading,
    level: marks.length,
    lineNumber,
    to: lineFrom + lineText.length,
  };
}
function getHeadingInfosAfterDocChange(
  transaction: Transaction,
  infos: readonly HeadingInfo[],
): HeadingInfoUpdateResult {
  const changedLineRanges = getChangedLineRanges(transaction);

  if (hasCodeBlockBoundaryChange(transaction, changedLineRanges)) {
    return {
      changedRanges: [
        {
          from: 0,
          to: transaction.state.doc.length,
        },
      ],
      infos: finalizeHeadingInfos(
        scanHeadingInfos(transaction.state),
        transaction.state.doc.lines,
      ),
      strategy: "rescanned",
    };
  }

  if (!canMapHeadingInfos(transaction, infos)) {
    return {
      changedRanges: getChangedLineRangesInState(
        transaction.state,
        changedLineRanges,
      ),
      infos: updateHeadingInfos(
        infos,
        transaction.state,
        transaction.changes,
        changedLineRanges,
      ),
      strategy: "updated",
    };
  }

  return {
    changedRanges: [],
    infos: mapHeadingInfos(transaction, infos),
    strategy: "mapped",
  };
}
function getHeadingInfosInRanges(
  headingState: HeadingState,
  ranges: readonly Pick<HeadingInfo, "from" | "to">[],
) {
  const pushedLineFroms = new Set<number>();
  const infos: HeadingInfo[] = [];

  const pushInfo = (info: HeadingInfo) => {
    if (pushedLineFroms.has(info.from)) {
      return;
    }

    pushedLineFroms.add(info.from);
    infos.push(info);
  };

  for (const range of ranges) {
    for (const collapsedRange of headingState.collapsedRanges) {
      const info = headingState.infoByLineFrom.get(collapsedRange.lineFrom);

      if (!info) {
        continue;
      }

      if (collapsedRange.from <= range.to && collapsedRange.to >= range.from) {
        pushInfo(info);
      }
    }

    let index = findFirstHeadingIndexAtOrAfter(headingState.infos, range.from);

    while (index < headingState.infos.length) {
      const info = headingState.infos[index]!;

      if (info.from > range.to) {
        break;
      }

      if (info.to >= range.from) {
        pushInfo(info);
      }

      index += 1;
    }
  }

  return infos.sort((left, right) => left.from - right.from);
}
function getLineRangeFromHeading(info: HeadingInfo) {
  return {
    from: info.from,
    to: info.to,
  };
}
function getLineRangeFromLineNumbers(
  state: EditorState,
  startLineNumber: number,
  endLineNumber: number,
) {
  return {
    from: state.doc.line(startLineNumber).from,
    to: state.doc.line(endLineNumber).to,
  };
}
function getLineRangeText(
  state: EditorState,
  range: Pick<HeadingInfo, "from" | "to">,
) {
  return state.doc.sliceString(range.from, range.to);
}
function getSectionRangeFromHeading(state: EditorState, info: HeadingInfo) {
  if (info.collapseEndLineNumber <= info.lineNumber) {
    return getLineRangeFromHeading(info);
  }

  return {
    from: info.from,
    to: state.doc.line(info.collapseEndLineNumber).to,
  };
}
function hasCodeBlockBoundaryChange(
  transaction: Transaction,
  changedLineRanges: readonly ChangedLineRange[],
) {
  return changedLineRanges.some(
    (range) =>
      hasCodeBlockBoundaryToken(
        getLineRangeText(
          transaction.startState,
          getLineRangeFromLineNumbers(
            transaction.startState,
            range.oldStartLineNumber,
            range.oldEndLineNumber,
          ),
        ),
      ) ||
      hasCodeBlockBoundaryToken(
        getLineRangeText(
          transaction.state,
          getLineRangeFromLineNumbers(
            transaction.state,
            range.newStartLineNumber,
            range.newEndLineNumber,
          ),
        ),
      ),
  );
}
function hasCodeBlockBoundaryToken(text: string) {
  return /(^|\n) {0,3}(```|~~~)/.test(text);
}
function hasHeadingStructuralToken(text: string) {
  return /(^|\n) {0,3}#{1,6}(\s|$)|(^|\n) {0,3}(```|~~~)/.test(text);
}
function isLineRangeTouchingHeadingInfo(
  range: Pick<HeadingInfo, "from" | "to">,
  infos: readonly HeadingInfo[],
) {
  let index = findFirstHeadingIndexAtOrAfter(infos, range.from);

  while (index < infos.length) {
    const info = infos[index]!;

    if (info.from > range.to) {
      return false;
    }

    if (info.to >= range.from) {
      return true;
    }

    index += 1;
  }

  return false;
}
function mapHeadingInfo(
  info: HeadingInfo,
  changes: ChangeDesc,
  lineNumberOffset: number,
): HeadingInfo {
  return {
    ...info,
    contentFrom: changes.mapPos(info.contentFrom, -1),
    formattingFrom: changes.mapPos(info.formattingFrom, -1),
    formattingTo: changes.mapPos(info.formattingTo, 1),
    from: changes.mapPos(info.from, -1),
    lineNumber: info.lineNumber + lineNumberOffset,
    to: changes.mapPos(info.to, 1),
  };
}
function mapHeadingInfos(
  transaction: Transaction,
  infos: readonly HeadingInfo[],
) {
  const mappedInfos = infos.map((info) => {
    const from = transaction.changes.mapPos(info.from);
    const line = transaction.state.doc.lineAt(from);

    return {
      ...info,
      collapseEndLineNumber: line.number,
      contentFrom: transaction.changes.mapPos(info.contentFrom),
      formattingFrom: transaction.changes.mapPos(info.formattingFrom),
      formattingTo: transaction.changes.mapPos(info.formattingTo),
      from: line.from,
      lineNumber: line.number,
      to: line.to,
    };
  });

  return finalizeHeadingInfos(mappedInfos, transaction.state.doc.lines);
}
function normalizeFoldedLineFroms(
  foldedLineFroms: ReadonlySet<number>,
  infoByLineFrom: ReadonlyMap<number, HeadingInfo>,
) {
  const normalizedLineFroms = new Set<number>();

  for (const lineFrom of foldedLineFroms) {
    const info = infoByLineFrom.get(lineFrom);

    if (info && info.isRoot && info.content) {
      normalizedLineFroms.add(lineFrom);
    }
  }

  return normalizedLineFroms;
}
function scanHeadingInfos(
  state: EditorState,
  startLineNumber = 1,
  endLineNumber = state.doc.lines,
) {
  const excludedRanges = getMarkdownSyntaxContextRanges(state);
  const infos: HeadingInfo[] = [];
  const cursor = state.doc.iterLines(startLineNumber, endLineNumber + 1);
  let lineFrom = state.doc.line(startLineNumber).from;

  for (
    let lineNumber = startLineNumber;
    !cursor.next().done;
    lineNumber += 1
  ) {
    const lineText = cursor.value;
    const lineTo = lineFrom + lineText.length;

    if (hasMarkdownSyntaxContextOverlap(excludedRanges, lineFrom, lineTo)) {
      lineFrom = lineTo + 1;
      continue;
    }

    const info = getHeadingInfo(lineText, lineFrom, lineNumber);

    if (info) {
      infos.push(info);
    }

    lineFrom = lineTo + 1;
  }

  return infos;
}
function updateHeadingInfos(
  previousInfos: readonly HeadingInfo[],
  nextState: EditorState,
  changes: ChangeDesc,
  changedLineRanges: readonly ChangedLineRange[],
) {
  if (changedLineRanges.length === 0) {
    return finalizeHeadingInfos(
      previousInfos.map((info) => mapHeadingInfo(info, changes, 0)),
      nextState.doc.lines,
    );
  }

  const nextInfos: HeadingInfo[] = [];
  let infoIndex = 0;
  let lineNumberOffset = 0;

  for (const range of changedLineRanges) {
    while (
      infoIndex < previousInfos.length &&
      previousInfos[infoIndex]!.lineNumber < range.oldStartLineNumber
    ) {
      nextInfos.push(
        mapHeadingInfo(previousInfos[infoIndex]!, changes, lineNumberOffset),
      );
      infoIndex += 1;
    }

    while (
      infoIndex < previousInfos.length &&
      previousInfos[infoIndex]!.lineNumber <= range.oldEndLineNumber
    ) {
      infoIndex += 1;
    }

    nextInfos.push(
      ...scanHeadingInfos(
        nextState,
        range.newStartLineNumber,
        range.newEndLineNumber,
      ),
    );

    lineNumberOffset +=
      range.newEndLineNumber -
      range.newStartLineNumber -
      (range.oldEndLineNumber - range.oldStartLineNumber);
  }

  while (infoIndex < previousInfos.length) {
    nextInfos.push(
      mapHeadingInfo(previousInfos[infoIndex]!, changes, lineNumberOffset),
    );
    infoIndex += 1;
  }

  return finalizeHeadingInfos(nextInfos, nextState.doc.lines);
}

export {
  createHeadingState,
  getFoldToggleRanges,
  getHeadingByLineFrom,
  getHeadingInfosInRanges,
  headingStateField,
  toggleFoldEffect,
};
