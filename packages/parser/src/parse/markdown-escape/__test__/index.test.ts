import { describe, expect, it } from "vitest";

import { isMarkdownDelimiterBoundary, isMarkdownSyntaxEscaped } from "../index";

describe("markdown escape", () => {
  it("홀수 개의 백슬래시 뒤 문법 위치는 이스케이프된 것으로 판단한다", () => {
    expect(isMarkdownSyntaxEscaped("\\**bold**", 1)).toBe(true);
    expect(isMarkdownSyntaxEscaped("\\\\\\**bold**", 3)).toBe(true);
  });

  it("짝수 개의 백슬래시 뒤 문법 위치는 이스케이프되지 않은 것으로 판단한다", () => {
    expect(isMarkdownSyntaxEscaped("**bold**", 0)).toBe(false);
    expect(isMarkdownSyntaxEscaped("\\\\**bold**", 2)).toBe(false);
  });

  it("단일 delimiter가 같은 delimiter 묶음 일부이면 경계로 보지 않는다", () => {
    expect(isMarkdownDelimiterBoundary("\\**bold**", 2, 7, "*")).toBe(false);
  });

  it("여러 글자 delimiter는 자체 marker 단위로 경계를 인정한다", () => {
    expect(isMarkdownDelimiterBoundary("\\**bold**", 1, 7, "**")).toBe(true);
  });
});
