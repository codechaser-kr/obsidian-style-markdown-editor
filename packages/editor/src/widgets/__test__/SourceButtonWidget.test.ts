import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MarkdownSourceRangeKind, type MarkdownSourceRange } from "@/types";

import { SourceButtonWidget } from "../SourceButtonWidget";

const views: EditorView[] = [];

afterEach(() => {
  for (const view of views) {
    view.destroy();
  }

  views.length = 0;
  vi.restoreAllMocks();
});

function createView(doc: string) {
  const parent = document.createElement("div");
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc,
    }),
  });

  views.push(view);

  return view;
}

describe("SourceButtonWidget", () => {
  it("source range를 선택한다", () => {
    const view = createView("before **bold** after");
    const focusSpy = vi.spyOn(view, "focus").mockImplementation(() => {});
    const requestAnimationFrameSpy = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((callback) => {
        callback(0);

        return 0;
      });
    const widget = new SourceButtonWidget({
      sourceRange: {
        kind: MarkdownSourceRangeKind.EMPHASIS,
        sourceFrom: 7,
        sourceTo: 15,
        syntaxFrom: 9,
        syntaxTo: 13,
      },
    });
    const button = widget.toDOM(view);

    button.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(view.state.selection.main.from).toBe(7);
    expect(view.state.selection.main.to).toBe(15);
    expect(focusSpy).toHaveBeenCalled();
    expect(requestAnimationFrameSpy).toHaveBeenCalled();
  });

  it("동일 source range widget을 같은 widget으로 판단한다", () => {
    const sourceRange: MarkdownSourceRange = {
      kind: MarkdownSourceRangeKind.EMPHASIS,
      sourceFrom: 0,
      sourceTo: 4,
      syntaxFrom: 1,
      syntaxTo: 3,
    };

    expect(
      new SourceButtonWidget({ sourceRange }).eq(
        new SourceButtonWidget({ sourceRange }),
      ),
    ).toBe(true);
  });
});
