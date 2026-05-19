import { hasMarkdownSyntaxContextOverlap } from "@codechaser-kr/obsidian-markdown-parser";
import {
  type ChangeDesc,
  EditorSelection,
  type EditorState,
  type Extension,
  type Range,
  StateEffect,
  StateField,
  type Transaction,
} from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  ViewPlugin,
} from "@codemirror/view";

import { getMarkdownSyntaxContextRanges } from "../markdownSyntaxContext";
import {
  FoldIndicatorWidget,
  FoldPlaceholderWidget,
  HiddenHeadingPrefixWidget,
} from "./widgets";

interface ChangedLineRange {
  newEndLineNumber: number;
  newStartLineNumber: number;
  oldEndLineNumber: number;
  oldStartLineNumber: number;
}
interface CollapsedHeadingRange {
  from: number;
  lineFrom: number;
  to: number;
}
interface FoldPlaceholderRange {
  from: number;
  lineFrom: number;
  to: number;
}
interface HeadingInfo {
  collapseEndLineNumber: number;
  content: string;
  contentFrom: number;
  formattingFrom: number;
  formattingTo: number;
  from: number;
  isRoot: boolean;
  leading: string;
  level: number;
  lineNumber: number;
  to: number;
}
interface HeadingInfoUpdateResult {
  changedRanges: readonly Pick<HeadingInfo, "from" | "to">[];
  infos: readonly HeadingInfo[];
  strategy: "mapped" | "rescanned" | "updated";
}
interface HeadingState {
  changedRanges: readonly Pick<HeadingInfo, "from" | "to">[];
  collapsedRanges: readonly CollapsedHeadingRange[];
  foldedLineFroms: ReadonlySet<number>;
  infoByLineFrom: ReadonlyMap<number, HeadingInfo>;
  infos: readonly HeadingInfo[];
  placeholderRangeByLineFrom: ReadonlyMap<number, FoldPlaceholderRange>;
  placeholderRanges: readonly FoldPlaceholderRange[];
}
interface HeadingUiState {
  hasFocus: boolean;
  suppressActiveSelection: boolean;
}

const DEFAULT_HEADING_UI_STATE: HeadingUiState = {
  hasFocus: false,
  suppressActiveSelection: false,
};
const HEADING_LINE_PATTERN = /^(?<leading> {0,3})(?<marks>#{1,6})(?<rest>.*)$/;

const foldingEventHandlers = EditorView.domEventHandlers({
  blur: (_event, view) => {
    queueMicrotask(() => {
      setHeadingFocus(view, false);
    });

    return false;
  },
  mousedown: (event, view) => {
    if (event.button === 0) {
      setHeadingSuppressActiveSelection(view, true);
      view.plugin(headingMouseSelectionPlugin)?.start();
    }

    const lineFrom = getFoldLineFrom(event.target, view);

    if (lineFrom === null) {
      return false;
    }

    event.preventDefault();

    return true;
  },
  mouseup: (_event, view) => {
    setHeadingSuppressActiveSelection(view, false);
    view.plugin(headingMouseSelectionPlugin)?.stop();

    return false;
  },
  focus: (_event, view) => {
    queueMicrotask(() => {
      setHeadingFocus(view, true);
    });

    return false;
  },
  click: (event, view) => {
    const lineFrom = getFoldLineFrom(event.target, view);

    if (lineFrom === null) {
      return false;
    }

    event.preventDefault();
    view.dispatch({
      effects: toggleFoldEffect.of(lineFrom),
    });

    return true;
  },
  keydown: (event, view) => {
    const lineFrom = getFoldLineFrom(event.target, view);

    if (lineFrom === null) {
      return false;
    }

    if (isPlaceholderTarget(event.target) && isPrintableInputKey(event)) {
      const headingInfo = getHeadingByLineFrom(
        view.state.field(headingStateField).infoByLineFrom,
        lineFrom,
      );

      if (!headingInfo) {
        return false;
      }

      view.dispatch({
        changes: {
          from: headingInfo.to,
          insert: event.key,
        },
        scrollIntoView: true,
        selection: EditorSelection.cursor(headingInfo.to + event.key.length),
      });
      event.preventDefault();

      return true;
    }

    return false;
  },
});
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

    const infoByLineFrom = createHeadingInfoByLineFrom(infos);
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
      changedRanges: headingInfoUpdateResult.changedRanges,
      collapsedRanges,
      foldedLineFroms: normalizedFoldedLineFroms,
      infoByLineFrom,
      infos,
      placeholderRangeByLineFrom: createRangeByLineFrom(placeholderRanges),
      placeholderRanges,
    };
  },
});
const headingUiEffect = StateEffect.define<HeadingUiState>();
const headingUiField = StateField.define<HeadingUiState>({
  create: () => DEFAULT_HEADING_UI_STATE,
  update: (value, transaction) => {
    for (const effect of transaction.effects) {
      if (effect.is(headingUiEffect)) {
        return effect.value;
      }
    }

    return value;
  },
});
const headingDecorationsField = StateField.define<DecorationSet>({
  create: (state) => {
    const headingState = state.field(headingStateField);

    return buildDecorations(
      headingState,
      getActiveHeadingFroms(
        state,
        getHeadingUiState(state),
        headingState.infos,
      ),
    );
  },
  update: (value, transaction) => {
    const previousHeadingState =
      transaction.startState.field(headingStateField, false) ??
      createHeadingState(transaction.startState, new Set());
    const nextHeadingState = transaction.state.field(headingStateField, false);

    if (!nextHeadingState) {
      return Decoration.set([]);
    }

    const previousHeadingUiState = getHeadingUiState(transaction.startState);
    const nextHeadingUiState = getHeadingUiState(transaction.state);
    const toggleEffects = transaction.effects.filter((effect) =>
      effect.is(toggleFoldEffect),
    );
    const selectionChanged = transaction.selection !== undefined;
    const uiChanged = previousHeadingUiState !== nextHeadingUiState;

    if (
      !transaction.docChanged &&
      toggleEffects.length === 0 &&
      !selectionChanged &&
      !uiChanged
    ) {
      return value;
    }

    const previousActiveHeadingFroms = getActiveHeadingFroms(
      transaction.startState,
      previousHeadingUiState,
      previousHeadingState.infos,
    );
    const mappedPreviousActiveHeadingFroms = transaction.docChanged
      ? mapNumberSet(previousActiveHeadingFroms, transaction)
      : previousActiveHeadingFroms;
    const nextActiveHeadingFroms = getActiveHeadingFroms(
      transaction.state,
      nextHeadingUiState,
      nextHeadingState.infos,
    );
    const activeHeadingFromsChanged = !areNumberSetsEqual(
      nextActiveHeadingFroms,
      mappedPreviousActiveHeadingFroms,
    );

    if (
      !transaction.docChanged &&
      toggleEffects.length === 0 &&
      !activeHeadingFromsChanged &&
      !uiChanged
    ) {
      return value;
    }

    if (
      transaction.docChanged &&
      nextHeadingState.changedRanges.length === 0 &&
      toggleEffects.length === 0 &&
      !activeHeadingFromsChanged &&
      !uiChanged
    ) {
      return value.map(transaction.changes);
    }

    const mappedDecorations = transaction.docChanged
      ? value.map(transaction.changes)
      : value;
    const changedRanges = mergeLineRanges([
      ...nextHeadingState.changedRanges,
      ...getChangedActiveHeadingRanges(
        mappedPreviousActiveHeadingFroms,
        nextActiveHeadingFroms,
        nextHeadingState.infoByLineFrom,
      ),
      ...getFoldToggleRanges(
        transaction.state,
        nextHeadingState,
        toggleEffects,
      ),
    ]);

    if (changedRanges.length === 0) {
      return mappedDecorations;
    }

    return updateHeadingDecorations(
      mappedDecorations,
      nextHeadingState,
      nextActiveHeadingFroms,
      changedRanges,
    );
  },
  provide: (field) => EditorView.decorations.from(field),
});
const headingAtomicRangesField = StateField.define<DecorationSet>({
  create: (state) => buildAtomicRanges(state.field(headingStateField, false)),
  update: (value, transaction) => {
    const toggleEffects = transaction.effects.filter((effect) =>
      effect.is(toggleFoldEffect),
    );

    if (!transaction.docChanged && toggleEffects.length === 0) {
      return value;
    }

    return buildAtomicRanges(transaction.state.field(headingStateField, false));
  },
  provide: (field) =>
    EditorView.atomicRanges.from(field, (value) => () => value),
});
const hiddenHeadingPrefixWidget = new HiddenHeadingPrefixWidget();
const headingMouseSelectionPlugin = ViewPlugin.fromClass(
  class HeadingMouseSelectionView {
    private removeMouseUpListener: (() => void) | null = null;

    constructor(private readonly view: EditorView) {}

    destroy() {
      this.stop();
    }

    start() {
      this.stop();

      const handleMouseUp = () => {
        this.removeMouseUpListener = null;
        setHeadingSuppressActiveSelection(this.view, false);
      };

      window.addEventListener("mouseup", handleMouseUp, { once: true });
      this.removeMouseUpListener = () => {
        window.removeEventListener("mouseup", handleMouseUp);
        this.removeMouseUpListener = null;
      };
    }

    stop() {
      this.removeMouseUpListener?.();
    }
  },
);
const toggleFoldEffect = StateEffect.define<number>();

function areNumberSetsEqual(
  left: ReadonlySet<number>,
  right: ReadonlySet<number>,
) {
  if (left.size !== right.size) {
    return false;
  }

  for (const value of left) {
    if (!right.has(value)) {
      return false;
    }
  }

  return true;
}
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
function buildDecorations(
  headingState: HeadingState,
  activeHeadingFroms: ReadonlySet<number>,
) {
  const decorations = buildDecorationsForInfos(
    headingState.infos,
    headingState.foldedLineFroms,
    headingState.placeholderRangeByLineFrom,
    headingState.collapsedRanges,
    activeHeadingFroms,
  );

  return Decoration.set(decorations, true);
}
function buildDecorationsForInfos(
  infos: readonly HeadingInfo[],
  foldedLineFroms: ReadonlySet<number>,
  placeholderRangeByLineFrom: ReadonlyMap<number, FoldPlaceholderRange>,
  collapsedRanges: readonly Pick<HeadingInfo, "from" | "to">[],
  activeHeadingFroms: ReadonlySet<number>,
) {
  const decorations: Array<Range<Decoration>> = [];

  decorations.push(
    ...buildFoldingDecorations(
      infos,
      foldedLineFroms,
      placeholderRangeByLineFrom,
      collapsedRanges,
    ),
    ...buildHeadingSurfaceDecorations(
      infos,
      collapsedRanges,
      activeHeadingFroms,
    ),
  );

  return decorations;
}
function buildAtomicRanges(headingState: HeadingState | undefined) {
  if (!headingState) {
    return Decoration.none;
  }

  return Decoration.set(
    headingState.placeholderRanges.map((range) =>
      Decoration.replace({}).range(range.from, range.to),
    ),
    true,
  );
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
function buildFoldingDecorations(
  infos: readonly HeadingInfo[],
  foldedLineFroms: ReadonlySet<number>,
  placeholderRangeByLineFrom: ReadonlyMap<number, FoldPlaceholderRange>,
  collapsedRanges: readonly Pick<HeadingInfo, "from" | "to">[],
) {
  const decorations: Array<Range<Decoration>> = [];

  for (const info of infos) {
    if (isRangeInsideCollapsedRange(info.from, info.to, collapsedRanges)) {
      continue;
    }

    if (!info.isRoot || !info.content) {
      continue;
    }

    const isCollapsed = foldedLineFroms.has(info.from);
    const placeholderRange = placeholderRangeByLineFrom.get(info.from);

    decorations.push(
      Decoration.widget({
        side: -1,
        widget: new FoldIndicatorWidget(isCollapsed),
      }).range(info.from),
    );

    if (isCollapsed && placeholderRange) {
      decorations.push(
        Decoration.replace({
          widget: new FoldPlaceholderWidget(),
        }).range(placeholderRange.from, placeholderRange.to),
      );
    }
  }

  return decorations;
}
function buildHeadingSurfaceDecorations(
  infos: readonly HeadingInfo[],
  collapsedRanges: readonly Pick<HeadingInfo, "from" | "to">[],
  activeHeadingFroms: ReadonlySet<number>,
) {
  const decorations: Array<Range<Decoration>> = [];

  for (const info of infos) {
    if (isRangeInsideCollapsedRange(info.from, info.to, collapsedRanges)) {
      continue;
    }

    decorations.push(...getHeadingDecorations(info, activeHeadingFroms));
  }

  return decorations;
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
function createHeadingDecoration(
  level: number,
  isRootHeading: boolean,
  indentChars: number | null,
) {
  const attributes: Record<string, string> = {
    "data-heading-level": String(level),
    "data-markdown-editor-heading-level": String(level),
  };

  if (indentChars !== null) {
    attributes.style = `text-indent: -${indentChars}ch; padding-inline-start: ${indentChars}ch;`;
  }

  return Decoration.line({
    attributes,
    class: [
      isRootHeading ? "HyperMD-header" : "",
      isRootHeading ? `HyperMD-header-${level}` : "",
      "markdown-heading",
      `markdown-heading-${level}`,
      isRootHeading ? "markdown-heading-root" : "",
    ]
      .filter(Boolean)
      .join(" "),
  });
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
function createHeadingInfoByLineFrom(infos: readonly HeadingInfo[]) {
  return new Map(infos.map((info) => [info.from, info]));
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
function getActiveHeadingFroms(
  state: EditorState,
  headingUiState: HeadingUiState,
  infos: readonly HeadingInfo[],
) {
  const activeHeadingFroms = new Set<number>();

  if (!headingUiState.hasFocus || headingUiState.suppressActiveSelection) {
    return activeHeadingFroms;
  }

  for (const selection of state.selection.ranges) {
    let index = findFirstHeadingIndexAtOrAfter(infos, selection.from);

    while (index < infos.length) {
      const info = infos[index]!;

      if (selection.empty && info.from > selection.from) {
        break;
      }

      if (!selection.empty && info.from >= selection.to) {
        break;
      }

      if (
        selection.empty
          ? selection.from >= info.from && selection.from <= info.to
          : selection.from < info.to && selection.to > info.from
      ) {
        activeHeadingFroms.add(info.from);
      }

      index += 1;
    }
  }

  return activeHeadingFroms;
}
function getChangedActiveHeadingRanges(
  previousActiveHeadingFroms: ReadonlySet<number>,
  nextActiveHeadingFroms: ReadonlySet<number>,
  infoByLineFrom: ReadonlyMap<number, HeadingInfo>,
) {
  const changedHeadingFroms = new Set<number>();
  const ranges: Array<Pick<HeadingInfo, "from" | "to">> = [];

  for (const from of previousActiveHeadingFroms) {
    if (!nextActiveHeadingFroms.has(from)) {
      changedHeadingFroms.add(from);
    }
  }

  for (const from of nextActiveHeadingFroms) {
    if (!previousActiveHeadingFroms.has(from)) {
      changedHeadingFroms.add(from);
    }
  }

  for (const from of changedHeadingFroms) {
    const info = infoByLineFrom.get(from);

    if (info) {
      ranges.push(getLineRangeFromHeading(info));
    }
  }
  return ranges;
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
function getCollapsedHeadingLineFromAtPosition(
  headingState: HeadingState,
  position: number,
) {
  for (const range of headingState.placeholderRanges) {
    if (position >= range.from && position <= range.to) {
      return range.lineFrom;
    }
  }

  return null;
}
function getFoldLineFrom(target: EventTarget | null, view: EditorView) {
  if (!(target instanceof HTMLElement)) {
    return null;
  }

  const foldTarget = target.closest<HTMLElement>(
    ".cm-fold-indicator, .cm-foldPlaceholder",
  );

  if (!foldTarget) {
    return null;
  }

  let position: number;

  try {
    position = view.posAtDOM(foldTarget);
  } catch {
    return null;
  }

  if (foldTarget.classList.contains("cm-foldPlaceholder")) {
    return getCollapsedHeadingLineFromAtPosition(
      view.state.field(headingStateField),
      position,
    );
  }

  return view.state.doc.lineAt(position).from;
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
function getHeadingByLineFrom(
  infoByLineFrom: ReadonlyMap<number, HeadingInfo>,
  lineFrom: number,
) {
  return infoByLineFrom.get(lineFrom) ?? null;
}
function getHeadingDecorations(
  info: HeadingInfo,
  activeHeadingFroms: ReadonlySet<number>,
) {
  const decorations: Array<Range<Decoration>> = [];
  const isFormattingVisible =
    !info.content || activeHeadingFroms.has(info.from);
  const indentChars = info.isRoot
    ? null
    : info.leading.length + (isFormattingVisible ? 1 : 0);

  decorations.push(
    createHeadingDecoration(info.level, info.isRoot, indentChars).range(
      info.from,
    ),
  );

  if (!info.isRoot) {
    decorations.push(
      Decoration.mark({
        class: "cm-indent-spacing",
      }).range(info.from, info.formattingFrom),
    );
  }

  if (isFormattingVisible) {
    decorations.push(
      Decoration.mark({
        attributes: {
          "data-heading-level": String(info.level),
        },
        class: [
          "cm-formatting",
          "cm-formatting-header",
          `cm-formatting-header-${info.level}`,
          "cm-header",
          `cm-header-${info.level}`,
        ].join(" "),
      }).range(info.formattingFrom, info.formattingTo),
    );
  } else {
    decorations.push(
      Decoration.replace({
        widget: hiddenHeadingPrefixWidget,
      }).range(info.formattingFrom, info.formattingTo),
    );
  }

  if (info.content) {
    decorations.push(
      Decoration.mark({
        attributes: {
          "data-heading-level": String(info.level),
        },
        class: `cm-header cm-header-${info.level}`,
      }).range(info.contentFrom, info.to),
    );
  }

  return decorations;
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
function getHeadingUiState(state: EditorState) {
  return state.field(headingUiField, false) ?? DEFAULT_HEADING_UI_STATE;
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
function isPlaceholderTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    Boolean(target.closest(".cm-foldPlaceholder"))
  );
}
function isPrintableInputKey(event: KeyboardEvent) {
  return (
    event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey
  );
}
function isRangeInsideCollapsedRange(
  from: number,
  to: number,
  collapsedRanges: readonly Pick<HeadingInfo, "from" | "to">[],
) {
  for (const range of collapsedRanges) {
    if (range.from > from) {
      return false;
    }

    if (from >= range.from && to <= range.to) {
      return true;
    }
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
function mapNumberSet(values: ReadonlySet<number>, transaction: Transaction) {
  return new Set(
    Array.from(values, (value) => transaction.changes.mapPos(value)),
  );
}
function mergeLineRanges(ranges: readonly Pick<HeadingInfo, "from" | "to">[]) {
  const sortedRanges = [...ranges].sort(
    (left, right) => left.from - right.from || left.to - right.to,
  );
  const mergedRanges: Array<Pick<HeadingInfo, "from" | "to">> = [];

  for (const range of sortedRanges) {
    const previousRange = mergedRanges[mergedRanges.length - 1];

    if (!previousRange || range.from > previousRange.to) {
      mergedRanges.push({ ...range });
      continue;
    }

    previousRange.to = Math.max(previousRange.to, range.to);
  }

  return mergedRanges;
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

  for (
    let lineNumber = startLineNumber;
    lineNumber <= endLineNumber;
    lineNumber += 1
  ) {
    const line = state.doc.line(lineNumber);

    if (hasMarkdownSyntaxContextOverlap(excludedRanges, line.from, line.to)) {
      continue;
    }

    const info = getHeadingInfo(line.text, line.from, line.number);

    if (info) {
      infos.push(info);
    }
  }

  return infos;
}
function setHeadingFocus(view: EditorView, hasFocus: boolean) {
  const current = getHeadingUiState(view.state);

  if (current.hasFocus === hasFocus) {
    return;
  }

  view.dispatch({
    effects: headingUiEffect.of({
      hasFocus,
      suppressActiveSelection: current.suppressActiveSelection,
    }),
  });
}
function setHeadingSuppressActiveSelection(
  view: EditorView,
  suppressActiveSelection: boolean,
) {
  const current = getHeadingUiState(view.state);

  if (current.suppressActiveSelection === suppressActiveSelection) {
    return;
  }

  view.dispatch({
    effects: headingUiEffect.of({
      hasFocus: current.hasFocus,
      suppressActiveSelection,
    }),
  });
}
function updateHeadingDecorations(
  decorations: DecorationSet,
  headingState: HeadingState,
  activeHeadingFroms: ReadonlySet<number>,
  ranges: readonly Pick<HeadingInfo, "from" | "to">[],
) {
  const from = ranges.reduce(
    (minimum, range) => Math.min(minimum, range.from),
    Infinity,
  );
  const to = ranges.reduce(
    (maximum, range) => Math.max(maximum, range.to),
    -Infinity,
  );
  const touchedInfos = getHeadingInfosInRanges(headingState, ranges);
  const nextDecorations = buildDecorationsForInfos(
    touchedInfos,
    headingState.foldedLineFroms,
    headingState.placeholderRangeByLineFrom,
    headingState.collapsedRanges,
    activeHeadingFroms,
  );

  return decorations.update({
    add: nextDecorations,
    filter: (decorationFrom, decorationTo) =>
      !ranges.some(
        (range) => decorationFrom <= range.to && decorationTo >= range.from,
      ),
    filterFrom: from,
    filterTo: to,
    sort: true,
  });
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
export function headingExtensions(): Extension[] {
  return [
    headingUiField,
    headingStateField,
    headingDecorationsField,
    headingAtomicRangesField,
    headingMouseSelectionPlugin,
    EditorView.focusChangeEffect.of((state, focusing) =>
      headingUiEffect.of({
        hasFocus: focusing,
        suppressActiveSelection:
          getHeadingUiState(state).suppressActiveSelection,
      }),
    ),
    foldingEventHandlers,
  ];
}
