import { describe, expect, it } from "vitest";

import {
  findWikiInternalLinks,
  parseInternalLink,
  parseMarkdownInternalLink,
} from "./parseInternalLink";
import { InternalLinkFormat, InternalLinkSubpathType } from "./types";

describe("parseInternalLink", () => {
  it("parses wiki links with heading and alias", () => {
    expect(parseInternalLink("[[Notes/Today#Heading|Today]]")).toEqual({
      alias: "Today",
      format: InternalLinkFormat.WIKI,
      path: "Notes/Today",
      rawTarget: "Notes/Today#Heading",
      source: "[[Notes/Today#Heading|Today]]",
      subpath: "Heading",
      subpathType: InternalLinkSubpathType.HEADING,
    });
  });

  it("parses wiki block references", () => {
    expect(parseInternalLink("[[Notes/Today#^block-id]]")).toMatchObject({
      path: "Notes/Today",
      subpath: "block-id",
      subpathType: InternalLinkSubpathType.BLOCK,
    });
  });

  it("parses heading searches", () => {
    expect(parseInternalLink("[[##Todo]]")).toMatchObject({
      path: "",
      subpath: "Todo",
      subpathType: InternalLinkSubpathType.HEADING_SEARCH,
    });
  });

  it("parses markdown links only when they point to local targets", () => {
    expect(parseMarkdownInternalLink("Today", "Notes%20Today#Heading")).toEqual(
      {
        alias: "Today",
        format: InternalLinkFormat.MARKDOWN,
        path: "Notes Today",
        rawTarget: "Notes%20Today#Heading",
        source: "[Today](Notes%20Today#Heading)",
        subpath: "Heading",
        subpathType: InternalLinkSubpathType.HEADING,
      },
    );

    expect(parseInternalLink("[External](https://example.com)")).toBeNull();
  });
});

describe("findWikiInternalLinks", () => {
  it("returns source ranges for wiki links", () => {
    expect(findWikiInternalLinks("See [[A]] and [[B|Bee]]")).toEqual([
      expect.objectContaining({ from: 4, path: "A", source: "[[A]]", to: 9 }),
      expect.objectContaining({
        alias: "Bee",
        from: 14,
        path: "B",
        source: "[[B|Bee]]",
        to: 23,
      }),
    ]);
  });
});
