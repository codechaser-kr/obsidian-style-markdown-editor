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

export type {
  ChangedLineRange,
  CollapsedHeadingRange,
  FoldPlaceholderRange,
  HeadingInfo,
  HeadingInfoUpdateResult,
  HeadingState,
  HeadingUiState,
};
