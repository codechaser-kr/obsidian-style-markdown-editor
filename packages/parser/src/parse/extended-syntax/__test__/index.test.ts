import { describe, expect, it } from "vitest";

import { ExtendedMarkdownSyntaxKind, findExtendedSyntaxRanges } from "@/index";

describe("parse extended syntax", () => {
  it("external link, internal link, tag range를 찾는다", () => {
    expect(
      findExtendedSyntaxRanges(
        "[외부](https://example.com) [[Note|노트]] [내부](Note.md) #tag",
      ),
    ).toEqual([
      {
        from: 0,
        kind: ExtendedMarkdownSyntaxKind.EXTERNAL_LINK,
        to: 25,
      },
      {
        from: 26,
        kind: ExtendedMarkdownSyntaxKind.INTERNAL_LINK,
        to: 37,
      },
      {
        from: 38,
        kind: ExtendedMarkdownSyntaxKind.INTERNAL_LINK,
        to: 51,
      },
      {
        from: 52,
        kind: ExtendedMarkdownSyntaxKind.TAG,
        to: 56,
      },
    ]);
  });

  it("horizontal rule과 math range를 찾는다", () => {
    expect(findExtendedSyntaxRanges("---\n$x + y$\n$$\na=b\n$$")).toEqual([
      {
        from: 0,
        kind: ExtendedMarkdownSyntaxKind.HORIZONTAL_RULE,
        to: 3,
      },
      {
        from: 4,
        kind: ExtendedMarkdownSyntaxKind.MATH_INLINE,
        to: 11,
      },
      {
        from: 12,
        kind: ExtendedMarkdownSyntaxKind.MATH_BLOCK,
        to: 21,
      },
    ]);
  });

  it("code block 내부 확장 문법은 제외한다", () => {
    expect(
      findExtendedSyntaxRanges(
        "```md\n[tag](https://example.com) #tag\n---\n$x$\n```",
      ),
    ).toEqual([]);
  });

  it("inline code 내부 확장 문법은 제외한다", () => {
    expect(
      findExtendedSyntaxRanges(
        "`[link](https://example.com) [[Note]] #tag $x$` outside #real",
      ),
    ).toEqual([
      {
        from: 56,
        kind: ExtendedMarkdownSyntaxKind.TAG,
        to: 61,
      },
    ]);
  });

  it("image 문법은 external link로 처리하지 않는다", () => {
    expect(
      findExtendedSyntaxRanges("![alt](https://example.com/a.png)"),
    ).toEqual([]);
  });
});
