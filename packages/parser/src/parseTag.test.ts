import { describe, expect, it } from "vitest";

import { findTags, parseTag } from "./parseTag";

describe("findTags", () => {
  it("finds nested unicode tags", () => {
    expect(findTags("작업 #프로젝트/메모 and #todo")).toEqual([
      {
        from: 3,
        source: "#프로젝트/메모",
        tag: "프로젝트/메모",
        to: 11,
      },
      {
        from: 16,
        source: "#todo",
        tag: "todo",
        to: 21,
      },
    ]);
  });

  it("ignores numeric, escaped, and word-embedded tags", () => {
    expect(findTags("#2026 \\#escaped word#tag ok #valid")).toEqual([
      {
        from: 28,
        source: "#valid",
        tag: "valid",
        to: 34,
      },
    ]);
  });
});

describe("parseTag", () => {
  it("parses a single tag token", () => {
    expect(parseTag("#project/alpha")).toEqual({
      from: 0,
      source: "#project/alpha",
      tag: "project/alpha",
      to: 14,
    });
  });
});
