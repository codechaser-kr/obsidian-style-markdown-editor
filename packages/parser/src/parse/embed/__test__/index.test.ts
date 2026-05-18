import { describe, expect, it } from "vitest";

import { findEmbeds, parseEmbed } from "../index";
import { ObsidianEmbedKind } from "@/types";

describe("parseEmbed", () => {
  it("parses pdf fragments and labels", () => {
    expect(
      parseEmbed("![[docs/sample.pdf#page=2&height=640|Preview]]"),
    ).toEqual({
      content: "docs/sample.pdf#page=2&height=640|Preview",
      fragment: "page=2&height=640",
      height: null,
      kind: ObsidianEmbedKind.PDF,
      label: "Preview",
      pdfHeight: 640,
      pdfPage: 2,
      source: "![[docs/sample.pdf#page=2&height=640|Preview]]",
      target: "docs/sample.pdf#page=2&height=640",
      targetPath: "docs/sample.pdf",
      width: null,
    });
  });

  it("treats image size options as width and height", () => {
    expect(parseEmbed("![[images/sample.png|320x240]]")).toMatchObject({
      height: 240,
      kind: ObsidianEmbedKind.IMAGE,
      label: "images/sample.png",
      targetPath: "images/sample.png",
      width: 320,
    });
  });

  it("treats extensionless targets as notes", () => {
    expect(parseEmbed("![[Daily Note]]")).toMatchObject({
      kind: ObsidianEmbedKind.NOTE,
      label: "Daily Note",
      targetPath: "Daily Note",
    });
  });
});

describe("findEmbeds", () => {
  it("returns source ranges for embed tokens", () => {
    expect(findEmbeds("Before ![[a.pdf]] after ![[image.png|100]]")).toEqual([
      expect.objectContaining({
        from: 7,
        kind: ObsidianEmbedKind.PDF,
        source: "![[a.pdf]]",
        to: 17,
      }),
      expect.objectContaining({
        from: 24,
        kind: ObsidianEmbedKind.IMAGE,
        source: "![[image.png|100]]",
        to: 42,
        width: 100,
      }),
    ]);
  });

  it("code 문맥 내부 embed는 제외한다", () => {
    expect(
      findEmbeds(
        "`![[inline.png]]`\n```md\n![[block.png]]\n```\n![[real.png]]",
      ),
    ).toEqual([
      expect.objectContaining({
        from: 43,
        source: "![[real.png]]",
        to: 56,
      }),
    ]);
  });
});
