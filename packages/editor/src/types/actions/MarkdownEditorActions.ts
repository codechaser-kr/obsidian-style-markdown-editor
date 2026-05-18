interface MarkdownEditorActions {
  bookmarkFile?: (path: string) => void;
  copyPath?: (path: string) => void;
  moveFile?: (path: string) => void;
  openFileInNewTab?: (path: string) => void;
  openFileInNewWindow?: (path: string) => void;
  openFileInRightPane?: (path: string) => void;
  openInDefaultApp?: (path: string) => void;
  renameFile?: (path: string) => void;
  revealInFileExplorer?: (path: string) => void;
}

export type { MarkdownEditorActions };
