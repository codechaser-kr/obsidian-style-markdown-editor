import {
  ObsidianEmbedKind,
  type ParsedEmbedToken,
} from "@codechaser-kr/obsidian-markdown-parser";
import { WidgetType, type EditorView } from "@codemirror/view";

import type { ResolveEmbedUrl } from "@/types";
import type { MarkdownSourceRange } from "@/types/markdownSource";
import { SourceButtonWidget } from "@/widgets";

interface EmbedWidgetParams {
  embed: ParsedEmbedToken;
  resolveEmbedUrl?: ResolveEmbedUrl;
  sourceRange: MarkdownSourceRange;
}

const MARKDOWN_EMBED_SOURCE_BUTTON_ARIA_LABEL = "이 블럭 수정";

function appendSourceButton(
  wrapper: HTMLElement,
  sourceRange: MarkdownSourceRange,
  view: EditorView,
) {
  const button = new SourceButtonWidget({
    ariaLabel: MARKDOWN_EMBED_SOURCE_BUTTON_ARIA_LABEL,
    sourceRange,
  }).toDOM(view);

  wrapper.appendChild(button);

  return button;
}

function createContentContainer(document: Document) {
  const container = document.createElement("div");

  container.className = "markdown-embed__content";

  return container;
}

function createEmbedLabel(document: Document, embed: ParsedEmbedToken) {
  const label = document.createElement("span");

  label.className = "markdown-embed__label";
  label.textContent = embed.label || embed.target;

  return label;
}

function createImageElement(
  document: Document,
  embed: ParsedEmbedToken,
  url: string,
) {
  const image = document.createElement("img");

  image.alt = embed.label || embed.target;
  image.className = "markdown-embed__image";
  image.src = url;

  if (embed.width) {
    image.width = embed.width;
  }

  if (embed.height) {
    image.height = embed.height;
  }

  return image;
}

function isPromiseLike<T>(value: T | Promise<T>): value is Promise<T> {
  return Boolean(
    value &&
    typeof value === "object" &&
    "then" in value &&
    typeof value.then === "function",
  );
}

function renderEmbedContent(
  wrapper: HTMLElement,
  container: HTMLElement,
  embed: ParsedEmbedToken,
  resolvedUrl: string,
) {
  const document = container.ownerDocument;

  wrapper.classList.remove("markdown-embed--missing");
  container.replaceChildren();
  container.classList.remove("markdown-embed__content--missing");

  if (embed.kind === ObsidianEmbedKind.IMAGE) {
    container.appendChild(createImageElement(document, embed, resolvedUrl));
    return;
  }

  if (embed.kind === ObsidianEmbedKind.AUDIO) {
    const audio = document.createElement("audio");

    audio.className = "markdown-embed__audio";
    audio.controls = true;
    audio.src = resolvedUrl;

    container.appendChild(audio);
    return;
  }

  const link = document.createElement("a");

  link.className = "markdown-embed__link";
  link.href = resolvedUrl;
  link.rel = "noreferrer";
  link.target = "_blank";
  link.textContent = embed.label || embed.target;

  container.appendChild(link);
}

function renderLoadingContent(
  wrapper: HTMLElement,
  container: HTMLElement,
  embed: ParsedEmbedToken,
) {
  wrapper.classList.remove("markdown-embed--missing");
  container.replaceChildren(createEmbedLabel(container.ownerDocument, embed));
  container.classList.remove("markdown-embed__content--missing");
}

function renderMissingContent(
  wrapper: HTMLElement,
  container: HTMLElement,
  embed: ParsedEmbedToken,
) {
  wrapper.classList.add("markdown-embed--missing");
  container.replaceChildren();
  container.classList.add("markdown-embed__content--missing");
  container.textContent = `"${embed.target}" 을 찾지 못했습니다.`;
}

export class EmbedWidget extends WidgetType {
  private readonly embed: ParsedEmbedToken;
  private readonly resolveEmbedUrl?: ResolveEmbedUrl;
  private readonly sourceRange: MarkdownSourceRange;

  constructor({ embed, resolveEmbedUrl, sourceRange }: EmbedWidgetParams) {
    super();

    this.embed = embed;
    this.resolveEmbedUrl = resolveEmbedUrl;
    this.sourceRange = sourceRange;
  }

  destroy(dom: HTMLElement) {
    dom.dataset.destroyed = "true";
  }

  eq(widget: EmbedWidget) {
    return (
      widget.embed.from === this.embed.from &&
      widget.embed.height === this.embed.height &&
      widget.embed.kind === this.embed.kind &&
      widget.embed.label === this.embed.label &&
      widget.embed.target === this.embed.target &&
      widget.embed.to === this.embed.to &&
      widget.embed.width === this.embed.width &&
      widget.resolveEmbedUrl === this.resolveEmbedUrl &&
      widget.sourceRange.sourceFrom === this.sourceRange.sourceFrom &&
      widget.sourceRange.sourceTo === this.sourceRange.sourceTo
    );
  }

  ignoreEvent() {
    return false;
  }

  toDOM(view: EditorView) {
    const document = view.dom.ownerDocument;
    const wrapper = document.createElement("div");
    const content = createContentContainer(document);

    wrapper.className = [
      "markdown-embed",
      `markdown-embed--${this.embed.kind.toLowerCase()}`,
    ].join(" ");
    wrapper.contentEditable = "false";
    wrapper.tabIndex = -1;
    wrapper.setAttribute("data-embed-kind", this.embed.kind);
    wrapper.setAttribute("data-embed-target", this.embed.target);
    wrapper.setAttribute("data-testid", "markdown-embed-widget");

    wrapper.appendChild(content);

    const result = this.resolveEmbedUrl?.(this.embed.targetPath);
    if (!result) {
      renderMissingContent(wrapper, content, this.embed);
      return wrapper;
    }

    const sourceButton = appendSourceButton(wrapper, this.sourceRange, view);

    if (!isPromiseLike(result)) {
      renderEmbedContent(wrapper, content, this.embed, result);
      return wrapper;
    }

    renderLoadingContent(wrapper, content, this.embed);

    void result
      .then((resolvedUrl) => {
        if (!resolvedUrl) {
          sourceButton.remove();
          renderMissingContent(wrapper, content, this.embed);
          return;
        }

        if (!wrapper.isConnected || wrapper.dataset.destroyed === "true") {
          return;
        }

        renderEmbedContent(wrapper, content, this.embed, resolvedUrl);
      })
      .catch(() => {
        sourceButton.remove();
        renderMissingContent(wrapper, content, this.embed);
      });

    return wrapper;
  }
}
