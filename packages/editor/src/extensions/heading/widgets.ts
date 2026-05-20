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
