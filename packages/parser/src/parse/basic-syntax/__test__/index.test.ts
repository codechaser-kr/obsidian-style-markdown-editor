import { describe, expect, it } from "vitest";

import { findHeadingSyntaxRange, findInlineSyntaxRanges } from "../index";

describe("parse basic syntax", () => {
  it("heading line range와 level을 찾는다", () => {
    expect(findHeadingSyntaxRange("### Heading", 4)).toEqual({
      from: 4,
      level: 3,
      to: 15,
    });
  });

  it("inline code가 emphasis보다 우선한다", () => {
    expect(findInlineSyntaxRanges("`**code**` **bold**", 0)).toEqual([
      {
        from: 0,
        kind: "INLINE_CODE",
        to: 10,
      },
      {
        from: 11,
        kind: "BOLD",
        to: 19,
      },
    ]);
  });

  it("기본 inline syntax range를 위치순으로 찾는다", () => {
    expect(findInlineSyntaxRanges("***both*** ==mark== ~~gone~~", 2)).toEqual([
      {
        from: 2,
        kind: "BOLD_ITALIC",
        to: 12,
      },
      {
        from: 13,
        kind: "HIGHLIGHT",
        to: 21,
      },
      {
        from: 22,
        kind: "STRIKETHROUGH",
        to: 30,
      },
    ]);
  });
});
