import { WidgetType } from "@codemirror/view";

import { createRightTriangleIconElement } from "@/icons";

const FOLD_PLACEHOLDER_TEXT = "…";

class FoldIndicatorWidget extends WidgetType {
  constructor(private readonly collapsed: boolean) {
    super();
  }

  eq(other: FoldIndicatorWidget) {
    return other.collapsed === this.collapsed;
  }

  toDOM() {
    const wrapper = document.createElement("div");
    wrapper.className = this.collapsed
      ? "cm-fold-indicator is-collapsed"
      : "cm-fold-indicator";
    wrapper.contentEditable = "false";
    wrapper.setAttribute("aria-expanded", this.collapsed ? "false" : "true");
    wrapper.setAttribute(
      "aria-label",
      this.collapsed ? "헤딩 펼치기" : "헤딩 접기",
    );
    wrapper.setAttribute("role", "button");
    wrapper.tabIndex = 0;

    const indicator = document.createElement("div");
    indicator.className = this.collapsed
      ? "collapse-indicator collapse-icon is-collapsed"
      : "collapse-indicator collapse-icon";

    indicator.appendChild(createRightTriangleIconElement());
    wrapper.appendChild(indicator);

    return wrapper;
  }

  ignoreEvent() {
    return false;
  }
}
class FoldPlaceholderWidget extends WidgetType {
  eq() {
    return true;
  }

  toDOM() {
    const element = document.createElement("span");
    element.className = "cm-foldPlaceholder";
    element.contentEditable = "false";
    element.setAttribute("aria-label", "접힌 헤딩 펼치기");
    element.setAttribute("title", "접힌 헤딩 펼치기");
    element.setAttribute("role", "button");
    element.tabIndex = 0;
    element.textContent = FOLD_PLACEHOLDER_TEXT;

    return element;
  }

  ignoreEvent() {
    return false;
  }
}
class HiddenHeadingPrefixWidget extends WidgetType {
  eq() {
    return true;
  }

  toDOM() {
    const element = document.createElement("span");
    element.contentEditable = "false";

    return element;
  }

  ignoreEvent() {
    return true;
  }
}

export {
  FoldIndicatorWidget,
  FoldPlaceholderWidget,
  HiddenHeadingPrefixWidget,
};
