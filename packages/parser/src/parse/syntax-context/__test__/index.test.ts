import { describe, expect, it } from "vitest";

import {
  findMarkdownSyntaxContextRanges,
  hasMarkdownSyntaxContextOverlap,
  MarkdownSyntaxContextKind,
} from "@/index";

describe("parse syntax context", () => {
  it("기본 제외 문맥으로 fenced code range를 찾는다", () => {
    expect(
      findMarkdownSyntaxContextRanges("앞\n```ts\n# tag\n```\n뒤"),
    ).toEqual([
      {
        from: 2,
        kind: MarkdownSyntaxContextKind.CODE_BLOCK,
        to: 17,
      },
    ]);
  });

  it("옵션을 켜면 inline code range도 제외 문맥에 포함한다", () => {
    expect(
      findMarkdownSyntaxContextRanges("`#tag` outside", {
        includeInlineCode: true,
      }),
    ).toEqual([
      {
        from: 0,
        kind: MarkdownSyntaxContextKind.INLINE_CODE,
        to: 6,
      },
    ]);
  });

  it("겹치는 제외 문맥을 판별한다", () => {
    expect(hasMarkdownSyntaxContextOverlap([{ from: 2, to: 8 }], 7, 10)).toBe(
      true,
    );
    expect(hasMarkdownSyntaxContextOverlap([{ from: 2, to: 8 }], 8, 10)).toBe(
      false,
    );
  });
});
