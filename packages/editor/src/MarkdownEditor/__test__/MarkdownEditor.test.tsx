import { EditorSelection } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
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

  // CodeMirror caret 위치는 접근 가능한 DOM 결과만으로 안정적으로 검증하기 어렵다.
  view.focus();
  view.dispatch({
    selection: EditorSelection.single(anchor),
  });

  return view;
}

function getFoldIndicator(container: HTMLElement) {
  const indicator = queryFoldIndicator(container);

  if (!indicator) {
    throw new Error("heading fold indicator를 찾지 못했습니다.");
  }

  return indicator;
}

function getFoldIndicators(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(".cm-fold-indicator"),
  );
}

function getFoldPlaceholder(container: HTMLElement) {
  const placeholder = queryFoldPlaceholder(container);

  if (!placeholder) {
    throw new Error("접힌 heading placeholder를 찾지 못했습니다.");
  }

  return placeholder;
}

function queryFoldIndicator(container: HTMLElement) {
  return container.querySelector<HTMLElement>(".cm-fold-indicator");
}

function queryFoldPlaceholder(container: HTMLElement) {
  return container.querySelector<HTMLElement>(".cm-foldPlaceholder");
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

    expect((await screen.findByRole("textbox")).textContent).toContain("Hello");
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

  it("읽기 전용에서도 heading 표면을 유지한다", async () => {
    const { container } = render(
      <ControlledMarkdownEditor readOnly value="# Heading" />,
    );

    expect((await screen.findByRole("textbox")).textContent).toContain(
      "Heading",
    );
    expect(container.querySelector(".markdown-heading-1")).not.toBeNull();
    expect(container.querySelector(".cm-formatting-header")).toBeNull();
  });

  it("source view mode에서는 원문을 유지하고 live preview 표면을 적용하지 않는다", async () => {
    const { container } = render(
      <MarkdownEditor
        resolveEmbedUrl={(target) => `/attachments/${target}`}
        value={"# Heading\n\n**bold**\n\n![[sample.png]]"}
        viewMode="source"
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).toContain("# Heading");
      expect(screen.getByRole("textbox").textContent).toContain("**bold**");
      expect(screen.getByRole("textbox").textContent).toContain(
        "![[sample.png]]",
      );
    });

    expect(container.querySelector(".markdown-heading")).toBeNull();
    expect(container.querySelector(".markdown-bold")).toBeNull();
    expect(container.querySelector(".markdown-embed")).toBeNull();
    expect(container.querySelector(".markdown-source-hidden")).toBeNull();
  });

  it("view mode를 source에서 live preview로 바꾸면 표면을 다시 적용한다", async () => {
    const { container, rerender } = render(
      <MarkdownEditor value="# Heading" viewMode="source" />,
    );

    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).toContain("# Heading");
    });
    expect(container.querySelector(".markdown-heading")).toBeNull();

    rerender(<MarkdownEditor value="# Heading" viewMode="live-preview" />);

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading")).not.toBeNull();
    });
    expect(container.querySelector(".cm-formatting-header")).toBeNull();
  });

  it("view mode를 live preview에서 source로 바꾸면 표면을 제거한다", async () => {
    const { container, rerender } = render(
      <MarkdownEditor value="# Heading" viewMode="live-preview" />,
    );

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading")).not.toBeNull();
    });

    rerender(<MarkdownEditor value="# Heading" viewMode="source" />);

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading")).toBeNull();
      expect(container.querySelector(".cm-formatting-header")).toBeNull();
    });
  });

  it("view mode를 전환해도 접힌 heading 상태를 유지한다", async () => {
    const user = userEvent.setup();
    const { container, rerender } = render(
      <MarkdownEditor
        value={"# Fold\nhidden\n# Next"}
        viewMode="live-preview"
      />,
    );

    await waitFor(() => {
      expect(getFoldIndicators(container)).toHaveLength(2);
    });

    await user.click(getFoldIndicators(container)[0] as HTMLElement);

    await waitFor(() => {
      expect(getFoldPlaceholder(container)).not.toBeNull();
    });

    rerender(
      <MarkdownEditor value={"# Fold\nhidden\n# Next"} viewMode="source" />,
    );

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading")).toBeNull();
      expect(queryFoldPlaceholder(container)).toBeNull();
      expect(screen.getByRole("textbox").textContent).toContain("hidden");
    });

    rerender(
      <MarkdownEditor
        value={"# Fold\nhidden\n# Next"}
        viewMode="live-preview"
      />,
    );

    await waitFor(() => {
      expect(getFoldPlaceholder(container)).not.toBeNull();
    });
    expect(screen.getByRole("textbox").textContent).not.toContain("hidden");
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

    expect(container.querySelectorAll(".markdown-heading-root")).toHaveLength(
      3,
    );
    expect(container.querySelector(".HyperMD-header-1")).not.toBeNull();
    expect(container.querySelector(".cm-header-1")).not.toBeNull();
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
    expect(container.querySelector(".markdown-heading-root")).toBeNull();
  });

  it("들여쓴 heading은 indent 표면과 source prefix를 함께 렌더링한다", async () => {
    const { container } = render(<MarkdownEditor value="   ## heading" />);

    focusSelection(container, 4);

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading-2")).not.toBeNull();
      expect(container.querySelector(".cm-indent-spacing")).not.toBeNull();
      expect(container.querySelector(".cm-formatting-header-2")).not.toBeNull();
    });

    expect(
      container.querySelector(".markdown-heading-2")?.getAttribute("style"),
    ).toBe("text-indent: -4ch; padding-inline-start: 4ch;");
    expect(container.querySelector(".cm-fold-indicator")).toBeNull();
  });

  it("비활성 들여쓴 heading은 source prefix를 접고 접기 버튼을 표시하지 않는다", async () => {
    const { container } = render(<MarkdownEditor value="   ## heading" />);

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading-2")).not.toBeNull();
      expect(container.querySelector(".cm-indent-spacing")).not.toBeNull();
    });

    expect(container.querySelector(".cm-formatting-header-2")).toBeNull();
    expect(container.querySelector(".cm-fold-indicator")).toBeNull();
  });

  it("빈 heading은 source prefix를 숨기지 않는다", async () => {
    const { container } = render(<MarkdownEditor value={"# \nnext"} />);

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading-1")).not.toBeNull();
    });

    expect(container.querySelector(".cm-formatting-header-1")).not.toBeNull();
    expect(container.querySelector(".markdown-source-hidden")).toBeNull();
  });

  it("줄 시작 heading에는 접기 버튼을 표시한다", async () => {
    const { container } = render(
      <MarkdownEditor value={"# Heading\ncontent"} />,
    );

    await waitFor(() => {
      expect(getFoldIndicator(container)).not.toBeNull();
    });
  });

  it("heading 접기 버튼 mouse down은 editor selection을 시작하지 않는다", async () => {
    const { container } = render(
      <MarkdownEditor value={"# Heading\ncontent"} />,
    );

    await waitFor(() => {
      expect(getFoldIndicator(container)).not.toBeNull();
    });
    expect(fireEvent.mouseDown(getFoldIndicator(container))).toBe(
      false,
    );
  });

  it("빈 heading과 들여쓴 heading은 접기 버튼을 표시하지 않는다", async () => {
    const { container } = render(
      <MarkdownEditor value={"# \n   ## Indented"} />,
    );

    await waitFor(() => {
      expect(screen.getAllByRole("textbox")[0]?.textContent).toContain(
        "Indented",
      );
    });

    expect(container.querySelector(".cm-fold-indicator")).toBeNull();
  });

  it("heading을 접으면 같은 레벨 heading 전까지 숨기고 placeholder를 표시한다", async () => {
    const user = userEvent.setup();

    const { container } = render(
      <MarkdownEditor
        value={"# First\nchild\n## Child heading\nbody\n# Next"}
      />,
    );

    await waitFor(() => {
      expect(getFoldIndicators(container)).toHaveLength(3);
    });
    const foldButtons = getFoldIndicators(container);
    const firstFoldButton = foldButtons[0];

    if (!firstFoldButton) {
      throw new Error("헤딩 접기 버튼을 찾지 못했습니다.");
    }

    await user.click(firstFoldButton);

    await waitFor(() => {
      expect(getFoldPlaceholder(container).textContent).toBe("…");
    });

    expect(screen.getByRole("textbox").textContent).not.toContain("child");
    expect(screen.getByRole("textbox").textContent).not.toContain("body");
    expect(screen.getByRole("textbox").textContent).toContain("Next");
  });

  it("하위 heading을 접으면 상위 section은 유지하고 다음 같은 레벨 전까지만 숨긴다", async () => {
    const user = userEvent.setup();

    const { container } = render(
      <MarkdownEditor
        value={"# Root\nintro\n## Child\nchild body\n## Sibling\nsibling body"}
      />,
    );

    await waitFor(() => {
      expect(getFoldIndicators(container)).toHaveLength(3);
    });

    const foldButtons = getFoldIndicators(container);
    await user.click(foldButtons[1] as HTMLElement);

    await waitFor(() => {
      expect(getFoldPlaceholder(container)).not.toBeNull();
    });

    expect(screen.getByRole("textbox").textContent).toContain("Root");
    expect(screen.getByRole("textbox").textContent).toContain("intro");
    expect(screen.getByRole("textbox").textContent).toContain("Sibling");
    expect(screen.getByRole("textbox").textContent).not.toContain("child body");
  });

  it("접힌 heading placeholder를 클릭하면 section을 펼친다", async () => {
    const user = userEvent.setup();

    const { container } = render(
      <ControlledMarkdownEditor value={"# Fold\nhidden\n# Next"} />,
    );

    await waitFor(() => {
      expect(getFoldIndicators(container)).toHaveLength(2);
    });

    await user.click(getFoldIndicators(container)[0] as HTMLElement);
    await user.click(getFoldPlaceholder(container));

    await waitFor(() => {
      expect(queryFoldPlaceholder(container)).toBeNull();
      expect(screen.getByLabelText("현재 값").textContent).toContain("hidden");
    });
  });

  it("접힌 heading placeholder 끝에서 입력하면 section을 펼치고 접힌 내용 끝에 삽입한다", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ControlledMarkdownEditor value={"# Fold\nhidden\n# Next"} />,
    );

    await waitFor(() => {
      expect(getFoldIndicators(container)).toHaveLength(2);
    });

    await user.click(getFoldIndicators(container)[0] as HTMLElement);
    await waitFor(() => {
      expect(getFoldPlaceholder(container)).not.toBeNull();
    });
    focusSelection(container, "# Fold\nhidden\n".length);

    await user.keyboard("x");

    await waitFor(() => {
      expect(queryFoldPlaceholder(container)).toBeNull();
      expect(screen.getByLabelText("현재 값").textContent).toBe(
        "# Fold\nhidden\nx# Next",
      );
    });
  });

  it("접힌 heading placeholder 뒤 IME 입력으로 문서가 바뀌면 section을 펼친다", async () => {
    const { container } = render(
      <ControlledMarkdownEditor value={"# Fold\nhidden\n# Next"} />,
    );

    await waitFor(() => {
      expect(getFoldIndicators(container)).toHaveLength(2);
    });

    fireEvent.click(getFoldIndicators(container)[0] as HTMLElement);
    await waitFor(() => {
      expect(getFoldPlaceholder(container)).not.toBeNull();
    });

    const view = focusSelection(container, "# Fold\nhidden\n".length);

    view.dispatch({
      changes: {
        from: "# Fold\nhidden\n".length,
        insert: "한",
      },
    });

    await waitFor(() => {
      expect(queryFoldPlaceholder(container)).toBeNull();
      expect(screen.getByLabelText("현재 값").textContent).toBe(
        "# Fold\nhidden\n한# Next",
      );
    });
  });

  it("접힌 heading 끝에서 Delete를 눌러도 heading 줄은 유지한다", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ControlledMarkdownEditor value={"# Fold\nhidden\n# Next"} />,
    );

    await waitFor(() => {
      expect(getFoldIndicators(container)).toHaveLength(2);
    });

    await user.click(getFoldIndicators(container)[0] as HTMLElement);
    await waitFor(() => {
      expect(getFoldPlaceholder(container)).not.toBeNull();
    });
    focusSelection(container, "# Fold".length);

    await user.keyboard("{Delete}");

    await waitFor(() => {
      expect(screen.getByLabelText("현재 값").textContent).toBe(
        "# Fold\nhidden\n# Next",
      );
    });
  });

  it("접힌 heading 다음 줄 앞에서 Backspace를 눌러도 heading 줄은 유지한다", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ControlledMarkdownEditor value={"# Fold\nhidden\n# Next"} />,
    );

    await waitFor(() => {
      expect(getFoldIndicators(container)).toHaveLength(2);
    });

    await user.click(getFoldIndicators(container)[0] as HTMLElement);
    await waitFor(() => {
      expect(getFoldPlaceholder(container)).not.toBeNull();
    });
    focusSelection(container, "# Fold\nhidden\n".length);

    await user.keyboard("{Backspace}");

    await waitFor(() => {
      expect(screen.getByLabelText("현재 값").textContent).toBe(
        "# Fold\nhidden\n# Next",
      );
    });
  });

  it("접힌 section 끝에서 왼쪽 방향키를 누르면 접힌 heading 쪽으로 이동한다", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MarkdownEditor value={"# Fold\nhidden\n# Next"} />,
    );

    await waitFor(() => {
      expect(getFoldIndicators(container)).toHaveLength(2);
    });

    await user.click(getFoldIndicators(container)[0] as HTMLElement);
    await waitFor(() => {
      expect(getFoldPlaceholder(container)).not.toBeNull();
    });

    const view = focusSelection(container, 13);

    await user.keyboard("{ArrowLeft}");

    expect(view.state.selection.main.from).toBeLessThanOrEqual(6);
  });

  it("heading 줄 시작에서 왼쪽 방향키를 누르면 윗줄로 이동한다", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MarkdownEditor value={"위\n## 제목\n아래"} />,
    );
    const view = focusSelection(container, 2);

    await user.keyboard("{ArrowLeft}");

    expect(view.state.selection.main.from).toBe(1);
  });

  it("윗줄 끝에서 오른쪽 방향키로 heading source 앞에 진입한다", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MarkdownEditor value={"위\n## 제목\n아래"} />,
    );
    const view = focusSelection(container, 1);

    await user.keyboard("{ArrowRight}");

    expect(view.state.selection.main.from).toBe(2);
    expect(container.querySelector(".cm-formatting-header-2")).not.toBeNull();

    await user.keyboard("{ArrowRight}");

    expect(view.state.selection.main.from).toBeGreaterThan(2);
  });

  it("빈 줄에서 heading을 입력하면 바로 heading 표면을 적용한다", async () => {
    const user = userEvent.setup();
    const { container } = render(<ControlledMarkdownEditor value="" />);

    const editor = await screen.findByRole("textbox");

    await user.click(editor);
    await user.paste("## Section title");

    await waitFor(() => {
      expect(screen.getByLabelText("현재 값").textContent).toBe(
        "## Section title",
      );
      expect(container.querySelector(".markdown-heading-2")).not.toBeNull();
    });
  });

  it("빈 줄에서 1단계 heading을 입력하면 source 공백을 유지한다", async () => {
    const user = userEvent.setup();
    const { container } = render(<ControlledMarkdownEditor value="" />);

    const editor = await screen.findByRole("textbox");

    await user.click(editor);
    await user.paste("# Title");

    await waitFor(() => {
      expect(screen.getByLabelText("현재 값").textContent).toBe("# Title");
      expect(container.querySelector(".markdown-heading-1")).not.toBeNull();
    });
  });

  it("heading 줄 끝에서 Enter를 누르면 다음 줄을 만든다", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ControlledMarkdownEditor value="# Heading" />,
    );
    const view = focusSelection(container, 9);

    await user.keyboard("{Enter}");

    await waitFor(() => {
      expect(screen.getByLabelText("현재 값").textContent).toBe("# Heading\n");
    });
    expect(view.state.selection.main.from).toBe(10);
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

  it("code block 내부 heading 후보는 heading surface와 heading prefix 처리를 적용하지 않는다", async () => {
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
    expect(container.querySelector(".markdown-source-hidden")).toBeNull();
  });

  it("code block 구분자를 입력하거나 제거하면 heading surface를 즉시 갱신한다", async () => {
    const { container, rerender } = render(
      <MarkdownEditor value={"# Heading\nbody"} />,
    );

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading-1")).not.toBeNull();
      expect(getFoldIndicator(container)).not.toBeNull();
    });

    rerender(<MarkdownEditor value={"```md\n# Heading\nbody\n```"} />);

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading-1")).toBeNull();
      expect(queryFoldIndicator(container)).toBeNull();
    });

    rerender(<MarkdownEditor value={"# Heading\nbody"} />);

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading-1")).not.toBeNull();
      expect(getFoldIndicator(container)).not.toBeNull();
    });
  });

  it("heading marker는 caret이 문법 밖에 있을 때 replace하고 안에 있으면 source를 보여준다", async () => {
    const { container } = render(<MarkdownEditor value={"# Heading\nnext"} />);

    focusSelection(container, 10);

    await waitFor(() => {
      expect(container.querySelector(".markdown-heading-1")).not.toBeNull();
      expect(container.querySelector(".cm-formatting-header")).toBeNull();
    });

    focusSelection(container, 2);

    await waitFor(() => {
      expect(container.querySelector(".markdown-source-hidden")).toBeNull();
      expect(container.querySelector(".cm-formatting-header")).not.toBeNull();
    });
  });

  it("heading marker는 focus를 잃으면 source prefix를 숨긴다", async () => {
    const { container } = render(<MarkdownEditor value={"# Heading\nnext"} />);
    const view = focusSelection(container, 2);

    await waitFor(() => {
      expect(container.querySelector(".cm-formatting-header")).not.toBeNull();
    });

    view.contentDOM.blur();
    fireEvent.blur(view.contentDOM);

    await waitFor(() => {
      expect(container.querySelector(".cm-formatting-header")).toBeNull();
    });
  });

  it("heading marker는 selection range가 문법과 겹치면 source를 보여준다", async () => {
    const { container } = render(<MarkdownEditor value={"# Heading\nnext"} />);
    const view = focusSelection(container, 2);

    await waitFor(() => {
      expect(container.querySelector(".cm-formatting-header")).not.toBeNull();
    });

    view.dispatch({
      selection: EditorSelection.single(10),
    });

    await waitFor(() => {
      expect(container.querySelector(".cm-formatting-header")).toBeNull();
    });

    view.dispatch({
      selection: EditorSelection.single(10, 2),
    });

    await waitFor(() => {
      expect(container.querySelector(".cm-formatting-header")).not.toBeNull();
    });
  });

  it("heading marker는 mouseup 이후 selection range가 문법과 겹치면 source를 보여준다", async () => {
    const { container } = render(<MarkdownEditor value={"# Heading\nnext"} />);
    const view = focusSelection(container, 2);

    await waitFor(() => {
      expect(container.querySelector(".cm-formatting-header")).not.toBeNull();
    });

    view.dispatch({
      selection: EditorSelection.single(10),
    });

    await waitFor(() => {
      expect(container.querySelector(".cm-formatting-header")).toBeNull();
    });

    fireEvent.mouseDown(view.contentDOM);
    view.dispatch({
      selection: EditorSelection.single(10, 2),
    });
    fireEvent.mouseUp(view.contentDOM);

    await waitFor(() => {
      expect(container.querySelector(".cm-formatting-header")).not.toBeNull();
    });
  });

  it("heading 줄 단순 클릭은 source prefix를 숨기지 않는다", async () => {
    const { container } = render(<MarkdownEditor value={"# Heading\nnext"} />);
    const view = focusSelection(container, 2);

    await waitFor(() => {
      expect(container.querySelector(".cm-formatting-header")).not.toBeNull();
    });

    fireEvent.mouseDown(view.contentDOM, {
      button: 0,
    });

    await waitFor(() => {
      expect(container.querySelector(".cm-formatting-header")).not.toBeNull();
    });

    fireEvent.mouseUp(view.contentDOM, {
      button: 0,
    });
  });

  it("heading 줄 드래그 중에는 active source prefix를 억제한다", async () => {
    const { container } = render(<MarkdownEditor value={"# Heading\nnext"} />);
    const view = focusSelection(container, 2);

    await waitFor(() => {
      expect(container.querySelector(".cm-formatting-header")).not.toBeNull();
    });

    fireEvent.mouseDown(view.contentDOM, {
      button: 0,
    });
    fireEvent.mouseMove(window, {
      clientX: 10,
      clientY: 0,
    });

    await waitFor(() => {
      expect(container.querySelector(".cm-formatting-header")).toBeNull();
    });

    fireEvent.mouseUp(window, {
      button: 0,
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
