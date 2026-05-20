import { EditorView, keymap, ViewPlugin } from "@codemirror/view";

import { headingStateField, toggleFoldEffect } from "./state";
import type { HeadingState } from "./types";
import { setHeadingSuppressActiveSelection } from "./uiState";

interface HeadingMouseSelectionPluginValue {
  start: (event: MouseEvent) => void;
  stop: () => void;
}

const MOUSE_SELECTION_DRAG_THRESHOLD = 4;

let stopActiveHeadingMouseSelection: (() => void) | null = null;

const foldingEventHandlers = EditorView.domEventHandlers({
  mousedown: (event, view) => {
    if (event.button === 0) {
      view.plugin(headingMouseSelectionPlugin)?.start(event);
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
      private dragStart: { clientX: number; clientY: number } | null = null;
      private removeMouseMoveListener: (() => void) | null = null;
      private removeMouseUpListener: (() => void) | null = null;

      constructor(private readonly view: EditorView) {}

      destroy() {
        this.stop();
      }

      start(event: MouseEvent) {
        stopActiveHeadingMouseSelection?.();
        this.clearMouseListeners();
        this.dragStart = {
          clientX: event.clientX,
          clientY: event.clientY,
        };

        const handleMouseMove = (moveEvent: MouseEvent) => {
          this.suppressActiveSelectionOnDrag(moveEvent);
        };
        const handleMouseUp = () => {
          this.stop();
        };
        const ownerWindow = this.view.dom.ownerDocument.defaultView ?? window;

        ownerWindow.addEventListener("mousemove", handleMouseMove);
        ownerWindow.addEventListener("mouseup", handleMouseUp, { once: true });
        this.removeMouseMoveListener = () => {
          ownerWindow.removeEventListener("mousemove", handleMouseMove);
          this.removeMouseMoveListener = null;
        };
        this.removeMouseUpListener = () => {
          ownerWindow.removeEventListener("mouseup", handleMouseUp);
          this.removeMouseUpListener = null;
        };
        stopActiveHeadingMouseSelection = () => {
          this.stop();
        };
      }

      stop() {
        this.clearMouseListeners();
        this.dragStart = null;
        stopActiveHeadingMouseSelection = null;
        setHeadingSuppressActiveSelection(this.view, false);
      }

      private clearMouseListeners() {
        this.removeMouseMoveListener?.();
        this.removeMouseUpListener?.();
      }

      private suppressActiveSelectionOnDrag(event: MouseEvent) {
        if (!this.dragStart) {
          return;
        }

        const deltaX = event.clientX - this.dragStart.clientX;
        const deltaY = event.clientY - this.dragStart.clientY;
        const distance = Math.hypot(deltaX, deltaY);

        if (distance < MOUSE_SELECTION_DRAG_THRESHOLD) {
          return;
        }

        setHeadingSuppressActiveSelection(this.view, true);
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
export {
  foldingEventHandlers,
  headingBoundaryDeletionKeymap,
  headingMouseSelectionPlugin,
};
