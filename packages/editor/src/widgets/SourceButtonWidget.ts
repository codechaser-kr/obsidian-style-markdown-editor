import { WidgetType, type EditorView } from "@codemirror/view";

import type { MarkdownSourceRange } from "@/types";

interface SourceButtonWidgetParams {
  ariaLabel?: string;
  className?: string;
  sourceRange: MarkdownSourceRange;
}

const DEFAULT_SOURCE_BUTTON_ARIA_LABEL = "원문 보기";
const DEFAULT_SOURCE_BUTTON_CLASS_NAME = "markdown-source-button";
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

function createCodeIconElement() {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  const path = document.createElementNS(SVG_NAMESPACE, "path");

  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("fill", "none");
  svg.setAttribute("height", "16");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "16");

  path.setAttribute("d", "m16 18 6-6-6-6M8 6l-6 6 6 6");
  svg.appendChild(path);

  return svg;
}

function selectSourceRange(view: EditorView, sourceRange: MarkdownSourceRange) {
  view.dispatch({
    scrollIntoView: true,
    selection: {
      anchor: sourceRange.sourceTo,
      head: sourceRange.sourceFrom,
    },
  });

  requestAnimationFrame(() => {
    view.focus();
  });
}

export class SourceButtonWidget extends WidgetType {
  private readonly ariaLabel: string;
  private readonly className: string;
  private readonly sourceRange: MarkdownSourceRange;

  constructor({
    ariaLabel = DEFAULT_SOURCE_BUTTON_ARIA_LABEL,
    className = DEFAULT_SOURCE_BUTTON_CLASS_NAME,
    sourceRange,
  }: SourceButtonWidgetParams) {
    super();

    this.ariaLabel = ariaLabel;
    this.className = className;
    this.sourceRange = sourceRange;
  }

  eq(widget: SourceButtonWidget) {
    return (
      this.ariaLabel === widget.ariaLabel &&
      this.className === widget.className &&
      this.sourceRange.sourceFrom === widget.sourceRange.sourceFrom &&
      this.sourceRange.sourceTo === widget.sourceRange.sourceTo
    );
  }

  ignoreEvent() {
    return false;
  }

  toDOM(view: EditorView) {
    const button = document.createElement("button");

    button.appendChild(createCodeIconElement());
    button.className = this.className;
    button.setAttribute("aria-label", this.ariaLabel);
    button.tabIndex = -1;
    button.type = "button";

    button.addEventListener("mousedown", (event) => {
      event.preventDefault();
      event.stopPropagation();
    });

    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      selectSourceRange(view, this.sourceRange);
    });

    return button;
  }
}
