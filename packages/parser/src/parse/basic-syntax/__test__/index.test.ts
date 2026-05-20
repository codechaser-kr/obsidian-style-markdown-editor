import { describe, expect, it } from "vitest";

import {
  findBasicMarkdownSourceRangesInLine,
  findHeadingSyntaxRange,
  findInlineSyntaxRanges,
} from "../index";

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

  it("heading과 inline delimiter source range를 찾는다", () => {
    expect(
      findBasicMarkdownSourceRangesInLine("## Heading **bold** `code`", 10),
    ).toEqual([
      {
        kind: "HEADING",
        sourceFrom: 10,
        sourceTo: 13,
        syntaxFrom: 10,
        syntaxTo: 36,
      },
      {
        kind: "EMPHASIS",
        sourceFrom: 21,
        sourceTo: 23,
        syntaxFrom: 21,
        syntaxTo: 29,
      },
      {
        kind: "EMPHASIS",
        sourceFrom: 27,
        sourceTo: 29,
        syntaxFrom: 21,
        syntaxTo: 29,
      },
      {
        kind: "CODE",
        sourceFrom: 30,
        sourceTo: 31,
        syntaxFrom: 30,
        syntaxTo: 36,
      },
      {
        kind: "CODE",
        sourceFrom: 35,
        sourceTo: 36,
        syntaxFrom: 30,
        syntaxTo: 36,
      },
    ]);
  });

  it("heading source range는 marker 뒤 공백까지 prefix로 포함한다", () => {
    expect(findBasicMarkdownSourceRangesInLine("   ## Heading", 0)).toEqual([
      {
        kind: "HEADING",
        sourceFrom: 3,
        sourceTo: 6,
        syntaxFrom: 0,
        syntaxTo: 13,
      },
    ]);
  });

  it("빈 heading은 source 숨김 범위로 처리하지 않는다", () => {
    expect(findBasicMarkdownSourceRangesInLine("# ", 0)).toEqual([]);
  });

  it("중첩된 inline source range를 찾는다", () => {
    expect(
      findBasicMarkdownSourceRangesInLine("**bold and *nested* text**", 0),
    ).toEqual([
      {
        kind: "EMPHASIS",
        sourceFrom: 0,
        sourceTo: 2,
        syntaxFrom: 0,
        syntaxTo: 26,
      },
      {
        kind: "EMPHASIS",
        sourceFrom: 11,
        sourceTo: 12,
        syntaxFrom: 11,
        syntaxTo: 19,
      },
      {
        kind: "EMPHASIS",
        sourceFrom: 18,
        sourceTo: 19,
        syntaxFrom: 11,
        syntaxTo: 19,
      },
      {
        kind: "EMPHASIS",
        sourceFrom: 24,
        sourceTo: 26,
        syntaxFrom: 0,
        syntaxTo: 26,
      },
    ]);
  });

  it("중첩된 inline syntax range를 유지한다", () => {
    expect(findInlineSyntaxRanges("**bold and *nested* text**", 0)).toEqual([
      {
        from: 0,
        kind: "BOLD",
        to: 26,
      },
      {
        from: 11,
        kind: "ITALIC",
        to: 19,
      },
    ]);
  });

  it("이스케이프된 opening marker는 inline syntax로 처리하지 않는다", () => {
    expect(
      findInlineSyntaxRanges(
        "\\**bold** \\*italic* \\==mark== \\~~gone~~ \\`code`",
        0,
      ),
    ).toEqual([]);
  });

  it("이스케이프된 closing marker는 inline syntax로 처리하지 않는다", () => {
    expect(
      findInlineSyntaxRanges(
        "**bold\\** *italic\\* ==mark\\== ~~gone\\~~ `code\\`",
        0,
      ),
    ).toEqual([]);
  });

  it("백슬래시 자체가 이스케이프되면 inline syntax로 처리한다", () => {
    expect(findInlineSyntaxRanges("\\\\**bold** \\\\`code`", 0)).toEqual([
      {
        from: 2,
        kind: "BOLD",
        to: 10,
      },
      {
        from: 13,
        kind: "INLINE_CODE",
        to: 19,
      },
    ]);
  });

  it("이스케이프된 inline delimiter는 source range로 처리하지 않는다", () => {
    expect(
      findBasicMarkdownSourceRangesInLine(
        "\\**bold** \\*italic* \\==mark== \\~~gone~~ \\`code`",
        0,
      ),
    ).toEqual([]);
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
