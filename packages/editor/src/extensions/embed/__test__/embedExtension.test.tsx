import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { MarkdownEditor } from "@/MarkdownEditor";

afterEach(() => {
  cleanup();
});

describe("embedExtension", () => {
  it("resolver가 반환한 URL로 image embed를 표시한다", async () => {
    const { container } = render(
      <MarkdownEditor
        resolveEmbedUrl={(target) => `/attachments/${target}`}
        value="![[sample.png|120x80]]"
      />,
    );

    await waitFor(() => {
      const image = container.querySelector("img.markdown-embed__image");

      expect(image).not.toBeNull();
      expect(image?.getAttribute("src")).toBe("/attachments/sample.png");
      expect(image?.getAttribute("width")).toBe("120");
      expect(image?.getAttribute("height")).toBe("80");
      expect(container.querySelector(".markdown-source-button")).not.toBeNull();
    });
  });

  it("resolver가 없으면 missing attachment fallback을 표시한다", async () => {
    const { container } = render(<MarkdownEditor value="![[missing.pdf]]" />);

    await waitFor(() => {
      const fallback = container.querySelector(
        ".markdown-embed__content--missing",
      );

      expect(fallback).not.toBeNull();
      expect(fallback?.textContent).toContain("missing.pdf");
      expect(
        container.querySelector(".markdown-embed--missing"),
      ).not.toBeNull();
      expect(container.querySelector(".markdown-source-button")).toBeNull();
    });
  });

  it("source button을 누르면 embed 원문을 표시한다", async () => {
    const { container } = render(
      <MarkdownEditor
        resolveEmbedUrl={(target) => `/attachments/${target}`}
        value="![[sample.png]]"
      />,
    );

    await waitFor(() => {
      expect(container.querySelector(".markdown-embed")).not.toBeNull();
    });

    fireEvent.click(container.querySelector(".markdown-source-button")!);

    await waitFor(() => {
      expect(container.querySelector(".markdown-embed")).toBeNull();
      expect(container.textContent).toContain("![[sample.png]]");
    });
  });
});
