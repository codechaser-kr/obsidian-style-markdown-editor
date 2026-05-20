import { SegmentGroup } from "@ark-ui/react/segment-group";
import { Switch } from "@ark-ui/react/switch";
import {
  MarkdownEditor,
  type MarkdownEditorActions,
} from "@codechaser-kr/obsidian-style-markdown-editor";
import { useMemo, useState } from "react";

interface DemoDocument {
  id: string;
  title: string;
  value: string;
}

type DemoEditorMode = "live-preview" | "read" | "source";

const DEMO_EDITOR_MODE_OPTIONS: Array<{
  label: string;
  value: DemoEditorMode;
}> = [
  { label: "원본", value: "source" },
  { label: "라이브뷰", value: "live-preview" },
  { label: "읽기", value: "read" },
];
const DEMO_ATTACHMENT_URLS: Record<string, string> = {
  "sample.pdf": "/sample.pdf",
  "sample.png": "/sample.png",
  "서명.png": "/sample.png",
  "주민등록초본_정경택(20251117).pdf": "/sample.pdf",
};

const DOCUMENT_MODULES = import.meta.glob<string>("./documents/*.md", {
  eager: true,
  import: "default",
  query: "?raw",
});

const DEMO_DOCUMENTS: DemoDocument[] = Object.entries(DOCUMENT_MODULES)
  .map(([path, value]) => {
    const pathSegments = path.split("/");
    const title = pathSegments[pathSegments.length - 1] ?? path;

    return {
      id: title,
      title,
      value,
    };
  })
  .sort((firstDocument, secondDocument) =>
    firstDocument.title.localeCompare(secondDocument.title),
  );

function resolveDemoEmbedUrl(target: string) {
  return DEMO_ATTACHMENT_URLS[target];
}

async function resolveDemoPdfData(target: string) {
  const url = resolveDemoEmbedUrl(target);

  if (!url) {
    return undefined;
  }

  return fetch(url).then((response) => response.blob());
}

export function App() {
  const hasDemoDocuments = DEMO_DOCUMENTS.length > 0;
  const [activeDocumentId, setActiveDocumentId] = useState(
    DEMO_DOCUMENTS[0]?.id ?? "",
  );
  const [editorMode, setEditorMode] = useState<DemoEditorMode>("live-preview");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [valueByDocumentId, setValueByDocumentId] = useState<
    Record<string, string>
  >(() =>
    Object.fromEntries(
      DEMO_DOCUMENTS.map((document) => [document.id, document.value]),
    ),
  );
  const activeDocument = DEMO_DOCUMENTS.find(
    (document) => document.id === activeDocumentId,
  );
  const value = hasDemoDocuments
    ? (valueByDocumentId[activeDocumentId] ?? activeDocument?.value ?? "")
    : "";
  const lineCount = hasDemoDocuments ? value.split("\n").length : 0;
  const wordCount =
    hasDemoDocuments && value.trim() ? value.trim().split(/\s+/).length : 0;
  const isDarkTheme = theme === "dark";
  const isReadonly = editorMode === "read";
  const viewMode = editorMode === "source" ? "source" : "live-preview";

  const actions = useMemo<MarkdownEditorActions>(
    () => ({
      copyPath: (path) => {
        console.log("copy path", path);
      },
      openFileInNewTab: (path) => {
        console.log("open new tab", path);
      },
      openFileInRightPane: (path) => {
        console.log("open right pane", path);
      },
      revealInFileExplorer: (path) => {
        console.log("reveal", path);
      },
    }),
    [],
  );

  const handleDocumentSelect = (documentId: string) => {
    setActiveDocumentId(documentId);
  };

  const handleValueChange = (nextValue: string) => {
    if (!activeDocument) {
      return;
    }

    setValueByDocumentId((currentValueByDocumentId) => ({
      ...currentValueByDocumentId,
      [activeDocumentId]: nextValue,
    }));
  };

  const handleEditorModeChange = (details: { value: string | null }) => {
    if (!details.value) {
      return;
    }

    setEditorMode(details.value as DemoEditorMode);
  };

  const handleThemeCheckedChange = (details: { checked: boolean }) => {
    setTheme(details.checked ? "dark" : "light");
  };

  return (
    <main className={`demo-shell markdown-editor-theme theme-${theme}`}>
      <header className="demo-header">
        <div>
          <p className="demo-kicker">Workspace Demo</p>
          <h1>Obsidian Style Markdown Editor</h1>
        </div>
        <div className="demo-controls" aria-label="Editor controls">
          <SegmentGroup.Root
            aria-label="Editor mode"
            className="demo-mode-control"
            onValueChange={handleEditorModeChange}
            value={editorMode}
          >
            <SegmentGroup.Indicator className="demo-mode-indicator" />
            {DEMO_EDITOR_MODE_OPTIONS.map((option) => (
              <SegmentGroup.Item
                className="demo-mode-item"
                key={option.value}
                value={option.value}
              >
                <SegmentGroup.ItemText className="demo-mode-item-text">
                  {option.label}
                </SegmentGroup.ItemText>
                <SegmentGroup.ItemControl className="demo-mode-item-control" />
                <SegmentGroup.ItemHiddenInput />
              </SegmentGroup.Item>
            ))}
          </SegmentGroup.Root>
          <Switch.Root
            checked={isDarkTheme}
            className="demo-theme-switch"
            onCheckedChange={handleThemeCheckedChange}
          >
            <Switch.Control className="demo-theme-switch-control">
              <Switch.Thumb className="demo-theme-switch-thumb" />
            </Switch.Control>
            <Switch.Label className="demo-theme-switch-label">
              {isDarkTheme ? "Dark" : "Light"}
            </Switch.Label>
            <Switch.HiddenInput />
          </Switch.Root>
        </div>
      </header>

      <section className="demo-workbench">
        <nav className="demo-documents" aria-label="Demo documents">
          {hasDemoDocuments ? (
            DEMO_DOCUMENTS.map((document) => (
              <button
                aria-current={
                  document.id === activeDocumentId ? "page" : undefined
                }
                className="demo-document-button"
                key={document.id}
                onClick={() => handleDocumentSelect(document.id)}
                type="button"
              >
                {document.title}
              </button>
            ))
          ) : (
            <p className="demo-empty-documents">No demo documents</p>
          )}
        </nav>
        {hasDemoDocuments ? (
          <>
            <MarkdownEditor
              actions={actions}
              className="demo-editor"
              onChange={handleValueChange}
              readOnly={isReadonly}
              resolveEmbedUrl={resolveDemoEmbedUrl}
              resolvePdfData={resolveDemoPdfData}
              value={value}
              viewMode={viewMode}
            />
            <aside className="demo-sidebar" aria-label="Document summary">
              <dl>
                <div>
                  <dt>Lines</dt>
                  <dd>{lineCount}</dd>
                </div>
                <div>
                  <dt>Words</dt>
                  <dd>{wordCount}</dd>
                </div>
                <div>
                  <dt>Mode</dt>
                  <dd>
                    {editorMode === "source"
                      ? "원본"
                      : editorMode === "read"
                        ? "읽기"
                        : "라이브뷰"}
                  </dd>
                </div>
              </dl>
            </aside>
          </>
        ) : (
          <div className="demo-empty-state">No demo documents available.</div>
        )}
      </section>
    </main>
  );
}
