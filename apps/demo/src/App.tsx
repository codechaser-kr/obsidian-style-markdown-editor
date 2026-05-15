import {
  MarkdownEditor,
  type MarkdownEditorActions,
} from "@codechaser-kr/obsidian-style-markdown-editor";
import { useMemo, useState } from "react";

const initialMarkdown = `# Obsidian Style Markdown Editor

일반 문장입니다.

**bold** *italic* ~~strike~~ \`inline code\`

> quote

- list item
- second item

[external link](https://example.com)

[[Internal Link]]

![[sample.png]]

![[sample.pdf#page=1]]
`;

export function App() {
  const [isReadonly, setIsReadonly] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [value, setValue] = useState(initialMarkdown);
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

  const lineCount = value.split("\n").length;
  const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <main className="demo-shell markdown-editor-theme" data-theme={theme}>
      <header className="demo-header">
        <div>
          <p className="demo-kicker">Workspace Demo</p>
          <h1>Obsidian Style Markdown Editor</h1>
        </div>
        <div className="demo-controls" aria-label="Editor controls">
          <label className="demo-switch">
            <input
              checked={isReadonly}
              onChange={(event) => setIsReadonly(event.target.checked)}
              type="checkbox"
            />
            <span>Read only</span>
          </label>
          <button
            className="demo-button"
            onClick={() =>
              setTheme((currentTheme) =>
                currentTheme === "dark" ? "light" : "dark",
              )
            }
            type="button"
          >
            {theme === "dark" ? "Light" : "Dark"}
          </button>
        </div>
      </header>

      <section className="demo-workbench">
        <MarkdownEditor
          actions={actions}
          className="demo-editor"
          onChange={setValue}
          readOnly={isReadonly}
          value={value}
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
              <dd>{isReadonly ? "Read only" : "Editing"}</dd>
            </div>
          </dl>
        </aside>
      </section>
    </main>
  );
}
