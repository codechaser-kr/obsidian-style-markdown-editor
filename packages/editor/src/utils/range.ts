interface RangeLike {
  from: number;
  to: number;
}

export function hasRangeOverlap(
  ranges: readonly RangeLike[],
  from: number,
  to: number,
) {
  return ranges.some((range) => from < range.to && to > range.from);
}

export function isRangeVisible(
  visibleRanges: readonly RangeLike[],
  from: number,
  to: number,
) {
  return visibleRanges.some((range) => from <= range.to && to >= range.from);
}
