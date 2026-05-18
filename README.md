# Obsidian Style Markdown Editor

React 애플리케이션에서 사용할 수 있는 Obsidian 스타일 MarkdownEditor를 제공합니다.

## Overview

- editor 패키지는 React와 CodeMirror 기반의 편집 UI를 제공합니다.
- parser 패키지는 Obsidian 스타일 Markdown 문법을 순수 함수로 해석합니다.
- demo 앱은 실제 소비자와 같은 방식으로 editor 패키지를 import해 동작을 확인합니다.

## Packages

| Package                                         | Description                            |
| ----------------------------------------------- | -------------------------------------- |
| `@codechaser-kr/obsidian-style-markdown-editor` | React MarkdownEditor 패키지            |
| `@codechaser-kr/obsidian-markdown-parser`       | Obsidian 스타일 Markdown parser 패키지 |
| `apps/demo`                                     | Vite 기반 데모 앱                      |

## Installation

패키지를 사용하는 쪽에서는 editor 패키지와 peer dependency를 함께 설치합니다.

```sh
yarn add @codechaser-kr/obsidian-style-markdown-editor
yarn add react react-dom @codemirror/state @codemirror/view @codemirror/lang-markdown @codemirror/language @lezer/markdown
```

## Usage

```tsx
import { useState } from "react";
import {
  MarkdownEditor,
  type MarkdownEditorActions,
} from "@codechaser-kr/obsidian-style-markdown-editor";

import "@codechaser-kr/obsidian-style-markdown-editor/style.css";

const actions: MarkdownEditorActions = {
  copyPath: (path) => navigator.clipboard.writeText(path),
  openFileInNewTab: (path) => {
    console.log("open file", path);
  },
};

export function App() {
  const [value, setValue] = useState("# Hello");

  return (
    <div className="markdown-editor-theme">
      <MarkdownEditor
        actions={actions}
        onChange={setValue}
        resolveEmbedUrl={(target) => `/attachments/${target}`}
        value={value}
      />
    </div>
  );
}
```

## Styling

스타일은 패키지의 `style.css`를 import해 적용합니다. 호스트 앱의 테마 구현에
직접 기대지 않고, CSS variable과 class를 기준으로 동작합니다.

```tsx
import "@codechaser-kr/obsidian-style-markdown-editor/style.css";
```

## Project Structure

```text
apps/
  demo/
packages/
  editor/
  parser/
```
