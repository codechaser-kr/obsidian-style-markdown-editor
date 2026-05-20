import { defaultKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { useEffect, useRef } from "react";

import { embedExtension } from "../extensions/embed";
import {
  headingExtensions,
  headingStateExtension,
} from "../extensions/heading";
import { markdownSourceVisibilityExtension } from "../extensions/live-preview/sourceVisibility";
import { markdownSyntaxContextRangesField } from "../extensions/markdownSyntaxContext";
import { basicSyntaxExtension } from "../extensions/syntax/basicSyntax";
import { blockSyntaxExtension } from "../extensions/syntax/blockSyntax";
import { extendedSyntaxExtension } from "../extensions/syntax/extendedSyntax";
import type {
  MarkdownEditorActions,
  ResolveEmbedUrl,
  ResolvePdfData,
} from "../types";

const joinClassNames = (...classNames: Array<string | undefined>) =>
  classNames.filter(Boolean).join(" ");

interface MarkdownEditorProps {
  actions?: MarkdownEditorActions;
  className?: string;
  editorClassName?: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  resolveEmbedUrl?: ResolveEmbedUrl;
  resolvePdfData?: ResolvePdfData;
  value: string;
  viewMode?: MarkdownEditorViewMode;
}

type MarkdownEditorViewMode = "live-preview" | "source";

function getViewModeExtensions({
  getActions,
  resolveEmbedUrl,
  resolvePdfData,
  viewMode,
}: {
  getActions: () => MarkdownEditorActions | undefined;
  resolveEmbedUrl: ResolveEmbedUrl;
  resolvePdfData: ResolvePdfData;
  viewMode: MarkdownEditorViewMode;
}) {
  if (viewMode === "source") {
    return [];
  }

  return [
    blockSyntaxExtension(),
    ...headingExtensions(),
    basicSyntaxExtension(),
    extendedSyntaxExtension(),
    embedExtension({
      getActions,
      resolveEmbedUrl,
      resolvePdfData,
    }),
    markdownSourceVisibilityExtension(),
  ];
}

export function MarkdownEditor({
  actions,
  className,
  editorClassName,
  onChange,
  readOnly = false,
  resolveEmbedUrl,
  resolvePdfData,
  value,
  viewMode = "live-preview",
}: MarkdownEditorProps) {
  const editableCompartmentRef = useRef(new Compartment());
  const actionsRef = useRef(actions);
  const editorRootRef = useRef<HTMLDivElement | null>(null);
  const onChangeRef = useRef(onChange);
  const readOnlyCompartmentRef = useRef(new Compartment());
  const resolveEmbedUrlRef = useRef(resolveEmbedUrl);
  const resolvePdfDataRef = useRef(resolvePdfData);
  const valueRef = useRef(value);
  const viewModeCompartmentRef = useRef(new Compartment());
  const viewModeRef = useRef(viewMode);
  const viewRef = useRef<EditorView | null>(null);

  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    resolveEmbedUrlRef.current = resolveEmbedUrl;
  }, [resolveEmbedUrl]);

  useEffect(() => {
    resolvePdfDataRef.current = resolvePdfData;
  }, [resolvePdfData]);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    const editorRoot = editorRootRef.current;
    if (!editorRoot) {
      return undefined;
    }

    const view = new EditorView({
      doc: valueRef.current,
      extensions: [
        markdown(),
        markdownSyntaxContextRangesField,
        headingStateExtension(),
        readOnlyCompartmentRef.current.of(EditorState.readOnly.of(false)),
        editableCompartmentRef.current.of(EditorView.editable.of(true)),
        viewModeCompartmentRef.current.of(
          getViewModeExtensions({
            getActions: () => actionsRef.current,
            resolveEmbedUrl: (target) => resolveEmbedUrlRef.current?.(target),
            resolvePdfData: (target) => resolvePdfDataRef.current?.(target),
            viewMode: viewModeRef.current,
          }),
        ),
        EditorView.contentAttributes.of({
          "aria-label": "Markdown editor",
          "aria-multiline": "true",
          role: "textbox",
        }),
        EditorView.lineWrapping,
        keymap.of(defaultKeymap),
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) {
            return;
          }

          const nextValue = update.state.doc.toString();
          valueRef.current = nextValue;
          onChangeRef.current?.(nextValue);
        }),
      ],
      parent: editorRoot,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) {
      return;
    }

    view.dispatch({
      effects: [
        readOnlyCompartmentRef.current.reconfigure(
          EditorState.readOnly.of(readOnly),
        ),
        editableCompartmentRef.current.reconfigure(
          EditorView.editable.of(!readOnly),
        ),
      ],
    });
  }, [readOnly]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) {
      return;
    }

    viewModeRef.current = viewMode;
    view.dispatch({
      effects: viewModeCompartmentRef.current.reconfigure(
        getViewModeExtensions({
          getActions: () => actionsRef.current,
          resolveEmbedUrl: (target) => resolveEmbedUrlRef.current?.(target),
          resolvePdfData: (target) => resolvePdfDataRef.current?.(target),
          viewMode,
        }),
      ),
    });
  }, [viewMode]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) {
      return;
    }

    const currentValue = view.state.doc.toString();
    if (currentValue === value) {
      return;
    }

    valueRef.current = value;
    view.dispatch({
      changes: {
        from: 0,
        insert: value,
        to: currentValue.length,
      },
    });
  }, [value]);

  return (
    <div
      className={joinClassNames("markdown-editor", className)}
      data-readonly={readOnly ? "true" : "false"}
      data-view-mode={viewMode}
    >
      <div
        className={joinClassNames("markdown-editor__view", editorClassName)}
        ref={editorRootRef}
      />
    </div>
  );
}

export type { MarkdownEditorProps, MarkdownEditorViewMode };
