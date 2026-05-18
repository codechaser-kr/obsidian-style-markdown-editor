import { describe, expect, it } from "vitest";

import { hasRangeOverlap, isRangeVisible } from "../range";

describe("range utils", () => {
  it("범위가 겹치는지 확인한다", () => {
    expect(hasRangeOverlap([{ from: 2, to: 5 }], 4, 8)).toBe(true);
    expect(hasRangeOverlap([{ from: 2, to: 5 }], 5, 8)).toBe(false);
  });

  it("visible range와 대상 범위가 겹치는지 확인한다", () => {
    expect(isRangeVisible([{ from: 10, to: 20 }], 0, 10)).toBe(true);
    expect(isRangeVisible([{ from: 10, to: 20 }], 21, 30)).toBe(false);
  });
});
