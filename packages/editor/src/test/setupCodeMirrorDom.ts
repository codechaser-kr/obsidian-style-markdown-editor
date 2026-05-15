const emptyClientRectList = {
  item: () => null,
  length: 0,
  [Symbol.iterator]: function* iterator() {
    yield* [];
  },
} as DOMRectList;

const createEmptyDomRect = () => new DOMRect(0, 0, 0, 0);

if (!Range.prototype.getBoundingClientRect) {
  Range.prototype.getBoundingClientRect = createEmptyDomRect;
}

if (!Range.prototype.getClientRects) {
  Range.prototype.getClientRects = () => emptyClientRectList;
}
