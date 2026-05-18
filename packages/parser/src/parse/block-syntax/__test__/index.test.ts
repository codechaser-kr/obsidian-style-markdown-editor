import { describe, expect, it } from "vitest";

import { ListMarkdownSyntaxKind } from "@/types";
import {
  findCodeBlockRanges,
  findListLineRanges,
  findQuoteLineRanges,
} from "../index";

describe("parse block syntax", () => {
  it("code block range와 언어를 찾는다", () => {
    expect(findCodeBlockRanges("앞\n```ts\nconst x = 1;\n```\n뒤")).toEqual([
      {
        bodyFrom: 8,
        bodyTo: 20,
        closingFrom: 21,
        closingTo: 24,
        from: 2,
        language: "ts",
        openingFrom: 2,
        openingTo: 7,
        to: 24,
      },
    ]);
  });

  it("code block 내부 quote와 list는 제외한다", () => {
    const markdown = "```md\n> quote\n- list\n```\n> outside\n- outside";

    expect(findQuoteLineRanges(markdown)).toEqual([
      {
        contentFrom: 27,
        depth: 1,
        from: 25,
        markerFrom: 25,
        markerTo: 27,
        to: 34,
      },
    ]);
    expect(findListLineRanges(markdown)).toEqual([
      {
        contentFrom: 37,
        depth: 1,
        from: 35,
        kind: ListMarkdownSyntaxKind.UNORDERED,
        marker: "-",
        markerFrom: 35,
        markerText: "- ",
        markerTo: 37,
        to: 44,
      },
    ]);
  });

  it("ordered와 unordered list range를 찾고 task list는 제외한다", () => {
    expect(findListLineRanges("- a\n  1. b\n- [ ] task")).toEqual([
      {
        contentFrom: 2,
        depth: 1,
        from: 0,
        kind: ListMarkdownSyntaxKind.UNORDERED,
        marker: "-",
        markerFrom: 0,
        markerText: "- ",
        markerTo: 2,
        to: 3,
      },
      {
        contentFrom: 9,
        depth: 2,
        from: 4,
        kind: ListMarkdownSyntaxKind.ORDERED,
        marker: "1",
        markerFrom: 6,
        markerText: "1. ",
        markerTo: 9,
        to: 10,
      },
    ]);
  });

  it("중첩 quote depth와 marker range를 찾는다", () => {
    expect(findQuoteLineRanges("> one\n>> two")).toEqual([
      {
        contentFrom: 2,
        depth: 1,
        from: 0,
        markerFrom: 0,
        markerTo: 2,
        to: 5,
      },
      {
        contentFrom: 9,
        depth: 2,
        from: 6,
        markerFrom: 6,
        markerTo: 9,
        to: 12,
      },
    ]);
  });
});
