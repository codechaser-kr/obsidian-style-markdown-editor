import { EditorSelection } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { MarkdownEditor } from "..";

afterEach(() => {
  cleanup();
});

function focusSelection(container: HTMLElement, anchor: number) {
  const editor = container.querySelector(".cm-editor");
  const view = editor instanceof HTMLElement && EditorView.findFromDOM(editor);

  if (!view) {
    throw new Error("EditorView를 찾지 못했습니다.");
  }

  view.focus();
  view.dispatch({
    selection: EditorSelection.single(anchor),
  });

  return view;
}

function ControlledMarkdownEditor({
  readOnly = false,
  value: initialValue,
}: {
  readOnly?: boolean;
  value: string;
}) {
  const [value, setValue] = useState(initialValue);

  return (
    <>
      <MarkdownEditor onChange={setValue} readOnly={readOnly} value={value} />
      <output aria-label="현재 값">{value}</output>
    </>
  );
}

describe("MarkdownEditor", () => {
  it("초기 값을 편집 영역에 표시한다", async () => {
    render(<MarkdownEditor value="# Hello" />);

    expect((await screen.findByRole("textbox")).textContent).toContain(
      "# Hello",
    );
  });

  it("외부 값이 바뀌면 편집 영역 텍스트가 갱신된다", async () => {
    const { rerender } = render(<MarkdownEditor value="Before" />);

    rerender(<MarkdownEditor value="After" />);

    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).toContain("After");
    });
  });

  it("사용자가 문자를 입력하면 표시 값에 반영된다", async () => {
    const user = userEvent.setup();

    render(<ControlledMarkdownEditor value="Hello" />);

    await user.click(await screen.findByRole("textbox"));
    await user.keyboard("!");

    await waitFor(() => {
      expect(screen.getByLabelText("현재 값").textContent).toBe("!Hello");
    });
  });

  it("읽기 전용이면 편집 영역을 수정할 수 없다", async () => {
    const user = userEvent.setup();

    render(<ControlledMarkdownEditor readOnly value="Hello" />);

    const editor = await screen.findByRole("textbox");

    expect(editor.getAttribute("contenteditable")).toBe("false");

    await user.click(editor);
    await user.keyboard("!");

    expect(screen.getByLabelText("현재 값").textContent).toBe("Hello");
  });

  it("기본 인라인 문법에 표시 class를 적용한다", async () => {
    const { container } = render(
      <MarkdownEditor value={"# Heading\n\n**bold** `code`"} />,
    );

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading-1")).not.toBeNull();
      expect(container.querySelector(".markdown-bold")).not.toBeNull();
      expect(container.querySelector(".markdown-inline-code")).not.toBeNull();
    });
  });

  it("중첩된 기본 inline syntax에 표시 class를 함께 적용한다", async () => {
    const { container } = render(
      <MarkdownEditor value={"**bold and *nested* text**"} />,
    );

    await waitFor(() => {
      expect(container.querySelector(".markdown-bold")).not.toBeNull();
      expect(container.querySelector(".markdown-italic")).not.toBeNull();
    });
  });

  it("heading line surface를 level별로 적용한다", async () => {
    const { container } = render(
      <MarkdownEditor value={"# H1\n## H2\n###### H6"} />,
    );

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading-1")).not.toBeNull();
      expect(container.querySelector(".markdown-heading-2")).not.toBeNull();
      expect(container.querySelector(".markdown-heading-6")).not.toBeNull();
    });

    expect(
      container
        .querySelector(".markdown-heading-1")
        ?.getAttribute("data-markdown-editor-heading-level"),
    ).toBe("1");
    expect(
      container
        .querySelector(".markdown-heading-2")
        ?.getAttribute("data-markdown-editor-heading-level"),
    ).toBe("2");
    expect(
      container
        .querySelector(".markdown-heading-6")
        ?.getAttribute("data-markdown-editor-heading-level"),
    ).toBe("6");
  });

  it("heading 문법 경계에 맞지 않는 line에는 heading surface를 적용하지 않는다", async () => {
    const { container } = render(
      <MarkdownEditor
        value={"   ## heading\n####### not heading\n    ## code text"}
      />,
    );

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading-2")).not.toBeNull();
    });

    expect(container.querySelectorAll(".markdown-heading")).toHaveLength(1);
    expect(
      container
        .querySelector(".markdown-heading")
        ?.getAttribute("data-markdown-editor-heading-level"),
    ).toBe("2");
  });

  it("빈 heading은 source prefix를 숨기지 않는다", async () => {
    const { container } = render(<MarkdownEditor value={"# \nnext"} />);

    focusSelection(container, 3);

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading-1")).not.toBeNull();
    });

    expect(container.querySelector(".markdown-source-hidden")).toBeNull();
  });

  it("기본 블록 문법에 표시 class를 적용한다", async () => {
    const { container } = render(
      <MarkdownEditor value={"> quote\n- list\n```ts\n**raw**\n```"} />,
    );

    await waitFor(() => {
      expect(container.querySelector(".markdown-quote")).not.toBeNull();
      expect(container.querySelector(".markdown-list")).not.toBeNull();
      expect(
        container.querySelector(".markdown-code-block-opening"),
      ).not.toBeNull();
    });
  });

  it("code block 내부 문법은 인라인 표시 class를 적용하지 않는다", async () => {
    const { container } = render(
      <MarkdownEditor value={"```md\n**raw** `code`\n```"} />,
    );

    await waitFor(() => {
      expect(
        container.querySelector(".markdown-code-block-body"),
      ).not.toBeNull();
    });

    expect(container.querySelector(".markdown-bold")).toBeNull();
    expect(container.querySelector(".markdown-inline-code")).toBeNull();
  });

  it("code block 내부 heading 후보는 heading surface와 source 숨김을 적용하지 않는다", async () => {
    const { container } = render(
      <MarkdownEditor value={"```md\n# raw\n```\n# real\nnext"} />,
    );

    focusSelection(container, 24);

    await waitFor(() => {
      expect(
        container.querySelector(".markdown-code-block-body"),
      ).not.toBeNull();
      expect(container.querySelector(".markdown-heading-1")).not.toBeNull();
    });

    expect(container.querySelectorAll(".markdown-heading")).toHaveLength(1);
    expect(container.querySelectorAll(".markdown-source-hidden")).toHaveLength(
      1,
    );
  });

  it("heading marker는 caret이 문법 밖에 있을 때 숨기고 안에 있으면 source를 보여준다", async () => {
    const { container } = render(<MarkdownEditor value={"# Heading\nnext"} />);

    focusSelection(container, 10);

    await waitFor(() => {
      expect(
        container.querySelectorAll(".markdown-source-hidden"),
      ).toHaveLength(1);
    });

    focusSelection(container, 2);

    await waitFor(() => {
      expect(container.querySelector(".markdown-source-hidden")).toBeNull();
    });
  });

  it("inline marker는 caret이 문법 밖에 있을 때 숨기고 안에 있으면 source를 보여준다", async () => {
    const { container } = render(<MarkdownEditor value={"**bold**\nnext"} />);

    focusSelection(container, 9);

    await waitFor(() => {
      expect(
        container.querySelectorAll(".markdown-source-hidden"),
      ).toHaveLength(2);
    });

    focusSelection(container, 4);

    await waitFor(() => {
      expect(container.querySelector(".markdown-source-hidden")).toBeNull();
    });
  });

  it("code 문맥 내부 embed는 위젯으로 렌더링하지 않는다", async () => {
    const { container } = render(
      <MarkdownEditor
        resolveEmbedUrl={(target) => `/attachments/${target}`}
        value={"`![[inline.png]]`\n```md\n![[block.png]]\n```\n![[real.png]]"}
      />,
    );

    await waitFor(() => {
      expect(container.querySelector(".markdown-embed")).not.toBeNull();
    });

    expect(container.querySelectorAll(".markdown-embed")).toHaveLength(1);
    expect(
      container.querySelector(".markdown-embed__image")?.getAttribute("src"),
    ).toBe("/attachments/real.png");
  });

  it("이스케이프된 기본 inline syntax는 표시 class와 source 숨김을 적용하지 않는다", async () => {
    const { container } = render(<MarkdownEditor value={"\\**escaped**"} />);

    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).toContain(
        "\\**escaped**",
      );
    });

    expect(container.querySelector(".markdown-bold")).toBeNull();
    expect(container.querySelector(".markdown-source-hidden")).toBeNull();
  });

  it("확장 문법에 표시 class를 적용한다", async () => {
    const { container } = render(
      <MarkdownEditor
        value={
          "[link](https://example.com) [[Note]] #tag [^1] ^[inline note]\n[^1]: footnote\n---\n$x$"
        }
      />,
    );

    await waitFor(() => {
      expect(container.querySelector(".markdown-external-link")).not.toBeNull();
      expect(container.querySelector(".markdown-internal-link")).not.toBeNull();
      expect(container.querySelector(".markdown-tag")).not.toBeNull();
      expect(
        container.querySelector(".markdown-footnote-reference"),
      ).not.toBeNull();
      expect(
        container.querySelector(".markdown-footnote-inline"),
      ).not.toBeNull();
      expect(
        container.querySelector(".markdown-footnote-definition"),
      ).not.toBeNull();
      expect(
        container.querySelector(".markdown-horizontal-rule"),
      ).not.toBeNull();
      expect(container.querySelector(".markdown-math-inline")).not.toBeNull();
    });
  });
});
