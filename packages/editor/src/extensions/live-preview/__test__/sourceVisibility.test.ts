import { EditorSelection } from "@codemirror/state";
import { describe, expect, it } from "vitest";

import {
  findMarkdownSourceRangesInLine,
  isMarkdownSourceRangeActive,
} from "../sourceVisibility";

describe("source visibility", () => {
  it("heading marker source range를 찾는다", () => {
    expect(findMarkdownSourceRangesInLine("## Heading", 10)).toEqual([
      {
        kind: "HEADING",
        sourceFrom: 10,
        sourceTo: 13,
        syntaxFrom: 10,
        syntaxTo: 20,
      },
    ]);
  });

  it("빈 heading은 source 숨김 범위로 처리하지 않는다", () => {
    expect(findMarkdownSourceRangesInLine("# ", 0)).toEqual([]);
  });

  it("inline delimiter source range를 이름순 위치 기준으로 찾는다", () => {
    expect(findMarkdownSourceRangesInLine("**bold** and `code`", 0)).toEqual([
      {
        kind: "EMPHASIS",
        sourceFrom: 0,
        sourceTo: 2,
        syntaxFrom: 0,
        syntaxTo: 8,
      },
      {
        kind: "EMPHASIS",
        sourceFrom: 6,
        sourceTo: 8,
        syntaxFrom: 0,
        syntaxTo: 8,
      },
      {
        kind: "CODE",
        sourceFrom: 13,
        sourceTo: 14,
        syntaxFrom: 13,
        syntaxTo: 19,
      },
      {
        kind: "CODE",
        sourceFrom: 18,
        sourceTo: 19,
        syntaxFrom: 13,
        syntaxTo: 19,
      },
    ]);
  });

  it("이스케이프된 inline delimiter는 source 숨김 범위로 처리하지 않는다", () => {
    expect(
      findMarkdownSourceRangesInLine("\\**bold** and \\`code`", 0),
    ).toEqual([]);
  });

  it("백슬래시 자체가 이스케이프되면 inline delimiter source range를 찾는다", () => {
    expect(findMarkdownSourceRangesInLine("\\\\**bold**", 0)).toEqual([
      {
        kind: "EMPHASIS",
        sourceFrom: 2,
        sourceTo: 4,
        syntaxFrom: 2,
        syntaxTo: 10,
      },
      {
        kind: "EMPHASIS",
        sourceFrom: 8,
        sourceTo: 10,
        syntaxFrom: 2,
        syntaxTo: 10,
      },
    ]);
  });

  it("선택이 문법 범위 안에 있으면 source range가 활성화된다", () => {
    const [range] = findMarkdownSourceRangesInLine("**bold**", 0);

    expect(
      range && isMarkdownSourceRangeActive(range, [EditorSelection.cursor(4)]),
    ).toBe(true);
    expect(
      range && isMarkdownSourceRangeActive(range, [EditorSelection.cursor(10)]),
    ).toBe(false);
  });
});
