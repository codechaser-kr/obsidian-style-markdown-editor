import type { Extension } from "@codemirror/state";
import { EditorView } from "@codemirror/view";

import {
  headingAtomicRangesField,
  headingDecorationsField,
} from "./decorations";
import {
  foldingEventHandlers,
  headingBoundaryDeletionKeymap,
  headingMouseSelectionPlugin,
} from "./eventHandlers";
import { headingStateField } from "./state";
import { getHeadingUiState, headingUiEffect, headingUiField } from "./uiState";

export function headingExtensions(): Extension[] {
  return [
    headingUiField,
    headingDecorationsField,
    headingAtomicRangesField,
    headingBoundaryDeletionKeymap,
    headingMouseSelectionPlugin,
    EditorView.focusChangeEffect.of((state, focusing) =>
      headingUiEffect.of({
        hasFocus: focusing,
        suppressActiveSelection:
          getHeadingUiState(state).suppressActiveSelection,
      }),
    ),
    foldingEventHandlers,
  ];
}
export function headingStateExtension(): Extension {
  return headingStateField;
}
