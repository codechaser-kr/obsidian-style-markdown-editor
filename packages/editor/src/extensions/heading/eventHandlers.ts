import { EditorSelection } from "@codemirror/state";
import { EditorView, keymap, ViewPlugin } from "@codemirror/view";

import {
  getHeadingByLineFrom,
  headingStateField,
  toggleFoldEffect,
} from "./state";
import type { HeadingState } from "./types";
import { setHeadingFocus, setHeadingSuppressActiveSelection } from "./uiState";

interface HeadingMouseSelectionPluginValue {
  start: () => void;
  stop: () => void;
}

let stopActiveHeadingMouseSelection: (() => void) | null = null;

const foldingEventHandlers = EditorView.domEventHandlers({
  blur: (_event, view) => {
    queueMicrotask(() => {
      setHeadingFocus(view, false);
    });

    return false;
  },
  mousedown: (event, view) => {
    if (event.button === 0) {
      setHeadingSuppressActiveSelection(view, true);
      view.plugin(headingMouseSelectionPlugin)?.start();
    }

    const lineFrom = getFoldLineFrom(event.target, view);

    if (lineFrom === null) {
      return false;
    }

    event.preventDefault();

    return true;
  },
  mouseup: (_event, view) => {
    setHeadingSuppressActiveSelection(view, false);
    view.plugin(headingMouseSelectionPlugin)?.stop();

    return false;
  },
  focus: (_event, view) => {
    queueMicrotask(() => {
      setHeadingFocus(view, true);
    });

    return false;
  },
  click: (event, view) => {
    const lineFrom = getFoldLineFrom(event.target, view);

    if (lineFrom === null) {
      return false;
    }

    event.preventDefault();
    view.dispatch({
      effects: toggleFoldEffect.of(lineFrom),
    });

    return true;
  },
  keydown: (event, view) => {
    const lineFrom = getFoldLineFrom(event.target, view);

    if (lineFrom === null) {
      return false;
    }

    if (isPlaceholderTarget(event.target) && isPrintableInputKey(event)) {
      const headingInfo = getHeadingByLineFrom(
        view.state.field(headingStateField).infoByLineFrom,
        lineFrom,
      );

      if (!headingInfo) {
        return false;
      }

      view.dispatch({
        changes: {
          from: headingInfo.to,
          insert: event.key,
        },
        scrollIntoView: true,
        selection: EditorSelection.cursor(headingInfo.to + event.key.length),
      });
      event.preventDefault();

      return true;
    }

    return false;
  },
});
const headingBoundaryDeletionKeymap = keymap.of([
  {
    key: "Backspace",
    run: (view) => preventCollapsedBoundaryDeletion(view, "Backspace"),
  },
  {
    key: "Delete",
    run: (view) => preventCollapsedBoundaryDeletion(view, "Delete"),
  },
]);
const headingMouseSelectionPlugin: ViewPlugin<HeadingMouseSelectionPluginValue> =
  ViewPlugin.fromClass(
    class HeadingMouseSelectionView {
      private removeMouseUpListener: (() => void) | null = null;

      constructor(private readonly view: EditorView) {}

      destroy() {
        this.stop();
      }

      start() {
        stopActiveHeadingMouseSelection?.();
        this.clearMouseUpListener();

        const handleMouseUp = () => {
          this.stop();
        };
        const ownerWindow = this.view.dom.ownerDocument.defaultView ?? window;

        ownerWindow.addEventListener("mouseup", handleMouseUp, { once: true });
        this.removeMouseUpListener = () => {
          ownerWindow.removeEventListener("mouseup", handleMouseUp);
          this.removeMouseUpListener = null;
        };
        stopActiveHeadingMouseSelection = () => {
          this.stop();
        };
      }

      stop() {
        this.clearMouseUpListener();
        stopActiveHeadingMouseSelection = null;
        setHeadingSuppressActiveSelection(this.view, false);
      }

      private clearMouseUpListener() {
        this.removeMouseUpListener?.();
      }
    },
  );

function getCollapsedHeadingLineFromAtPosition(
  headingState: HeadingState,
  position: number,
) {
  for (const range of headingState.placeholderRanges) {
    if (position >= range.from && position <= range.to) {
      return range.lineFrom;
    }
  }

  return null;
}
function getFoldLineFrom(target: EventTarget | null, view: EditorView) {
  if (!(target instanceof HTMLElement)) {
    return null;
  }

  const foldTarget = target.closest<HTMLElement>(
    ".cm-fold-indicator, .cm-foldPlaceholder",
  );

  if (!foldTarget) {
    return null;
  }

  let position: number;

  try {
    position = view.posAtDOM(foldTarget);
  } catch {
    return null;
  }

  if (foldTarget.classList.contains("cm-foldPlaceholder")) {
    return getCollapsedHeadingLineFromAtPosition(
      view.state.field(headingStateField),
      position,
    );
  }

  return view.state.doc.lineAt(position).from;
}
function preventCollapsedBoundaryDeletion(
  view: EditorView,
  key: "Backspace" | "Delete",
) {
  const headingState = view.state.field(headingStateField, false);

  if (!headingState) {
    return false;
  }

  return view.state.selection.ranges.some((selection) => {
    if (!selection.empty) {
      return false;
    }

    return headingState.placeholderRanges.some((range) => {
      if (key === "Delete") {
        return selection.from === range.from;
      }

      return selection.from === range.to || selection.from === range.to + 1;
    });
  });
}
function isPlaceholderTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    Boolean(target.closest(".cm-foldPlaceholder"))
  );
}
function isPrintableInputKey(event: KeyboardEvent) {
  return (
    event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey
  );
}

export {
  foldingEventHandlers,
  headingBoundaryDeletionKeymap,
  headingMouseSelectionPlugin,
};
