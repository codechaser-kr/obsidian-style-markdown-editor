import { type EditorState, StateEffect, StateField } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";

import type { HeadingUiState } from "./types";

const DEFAULT_HEADING_UI_STATE: HeadingUiState = {
  hasFocus: false,
  suppressActiveSelection: false,
};

const headingUiEffect = StateEffect.define<HeadingUiState>();
const headingUiField = StateField.define<HeadingUiState>({
  create: () => DEFAULT_HEADING_UI_STATE,
  update: (value, transaction) => {
    for (const effect of transaction.effects) {
      if (effect.is(headingUiEffect)) {
        return effect.value;
      }
    }

    return value;
  },
});

function getHeadingUiState(state: EditorState) {
  return state.field(headingUiField, false) ?? DEFAULT_HEADING_UI_STATE;
}
function setHeadingFocus(view: EditorView, hasFocus: boolean) {
  const current = getHeadingUiState(view.state);

  if (current.hasFocus === hasFocus) {
    return;
  }

  view.dispatch({
    effects: headingUiEffect.of({
      hasFocus,
      suppressActiveSelection: current.suppressActiveSelection,
    }),
  });
}
function setHeadingSuppressActiveSelection(
  view: EditorView,
  suppressActiveSelection: boolean,
) {
  const current = getHeadingUiState(view.state);

  if (current.suppressActiveSelection === suppressActiveSelection) {
    return;
  }

  view.dispatch({
    effects: headingUiEffect.of({
      hasFocus: current.hasFocus,
      suppressActiveSelection,
    }),
  });
}

export {
  getHeadingUiState,
  headingUiEffect,
  headingUiField,
  setHeadingFocus,
  setHeadingSuppressActiveSelection,
};
