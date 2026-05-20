import {
  type EditorState,
  type Range,
  StateField,
  type Transaction,
} from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView } from "@codemirror/view";

import {
  createHeadingState,
  getFoldToggleRanges,
  getHeadingInfosInRanges,
  headingStateField,
  toggleFoldEffect,
} from "./state";
import type {
  FoldPlaceholderRange,
  HeadingInfo,
  HeadingState,
  HeadingUiState,
} from "./types";
import { getHeadingUiState } from "./uiState";
import {
  FoldIndicatorWidget,
  FoldPlaceholderWidget,
  HiddenHeadingPrefixWidget,
} from "./widgets";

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
const hiddenHeadingPrefixWidget = new HiddenHeadingPrefixWidget();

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
function getLineRangeFromHeading(info: HeadingInfo) {
  return {
    from: info.from,
    to: info.to,
  };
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

export { headingAtomicRangesField, headingDecorationsField };
