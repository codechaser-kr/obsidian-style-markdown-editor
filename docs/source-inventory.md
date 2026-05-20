# Source Inventory

원본 경로: `/home/codechaser/git_repositories/hakakorea_second_frontend/packages/second/src/components/MarkdownEditor`

조사일: 2026-05-14

## 요약

- 총 파일 수: 162
- 핵심 core 파일: `index.tsx`, `useCodeMirror.ts`, `buildEditorExtensions.ts`
- 확장 범위: live preview/source, emphasis, inline code, heading, list, quote, image/embed/pdf, table, math, mermaid, callout, task list 등
- 테스트 범위: 28개 test 파일과 fixture 2개
- 앱 의존성: `@/store`, `@/types`, `@/routes/libs/fileSystem`, `@/components/PdfViewer`, `@/components/Icon`, `@/test/RenderWithTest`
- Chakra/theme 의존성: `@chakra-ui/react`, `@hakakorea/common/theme`

## 의존성 점검

| 의존성                     | 발견 위치                                                                                          | 이전 처리                                          |
| -------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `@chakra-ui/react`         | `index.tsx`, `extensions/embed/EmbedPdfWidget.ts`                                                  | Chakra 제거, Ark UI primitive 또는 DOM/CSS로 대체  |
| `@hakakorea/common/theme`  | `extensions/embed/EmbedPdfWidget.ts`, `extensions/icon/svgIcon.ts`                                 | CSS variables와 Tailwind/local icon style로 대체   |
| Radix 계열 primitive       | 현재 editor 패키지 의존성                                                                          | 후속 UI 전환 브랜치에서 Ark UI 또는 DOM/CSS로 대체 |
| `@/store`                  | `index.tsx`, `useCodeMirror.ts`, `buildEditorExtensions.ts`, internal link/image/embed helper/test | `hostActions`/resolver props/test fixture로 대체   |
| `@/types`                  | core와 다수 테스트                                                                                 | 패키지 public type으로 대체                        |
| `@/routes/libs/fileSystem` | image/embed extension과 tests                                                                      | `resolveEmbedUrl`, `resolvePdfData`로 대체         |
| `@/components/PdfViewer`   | `EmbedPdfWidget.ts`, embed test mock                                                               | 패키지 내부 `PdfEmbedViewer` shell로 대체          |
| `@/components/Icon`        | `extensions/icon/widgetIcons.ts`                                                                   | `lucide-react` 또는 local DOM icon으로 대체        |
| `@/test/RenderWithTest`    | 다수 테스트                                                                                        | 패키지 전용 test render helper로 대체              |

## 분류 매트릭스

| 분류          | 원본 파일/패턴                                                                | 역할                                                    | 이전 여부 | 우선순위 | 비고                                     |
| ------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------- | --------- | -------: | ---------------------------------------- |
| core          | `index.tsx`, `useCodeMirror.ts`, `buildEditorExtensions.ts`                   | React wrapper, EditorView lifecycle, extension assembly | 예정      |        1 | 앱 store와 Chakra 제거 필요              |
| style         | `theme/**`, `markdownEditorTokens.ts`                                         | CodeMirror theme, widget CSS token                      | 예정      |        2 | CSS variable/class 기반으로 전환         |
| live-preview  | `extensions/markdownSource.ts`                                                | source hide/show 기반                                   | 예정      |        3 | syntax 확장의 기준                       |
| syntax        | `extensions/{escape,inlineCode,emphasis,heading,quote,list,...}`              | Markdown live preview 문법                              | 예정      |        4 | visible range 중심 이전                  |
| structure     | `extensions/{table,indentation,frontmatter}`                                  | 구조성 decoration/widget/parser                         | 예정      |        5 | table은 별도 model 테스트 우선           |
| embed         | `extensions/{image,embed,libs/attachmentLookup.ts,libs/missingAttachment.ts}` | image/file/note/pdf embed와 attachment resolve          | 예정      |        6 | resolver props로 전환                    |
| widget/helper | `extensions/widgetSource`, `extensions/icon`, widget classes                  | WidgetType, source button, icon DOM                     | 예정      |        7 | React root widget과 순수 DOM widget 분리 |
| parser/helper | `parser/frontmatter.ts`, `extensions/libs/*`, table model                     | parser/range/key/misc helper                            | 예정      |        8 | 단위 테스트 먼저 이전 가능               |
| test          | `__tests__/*`                                                                 | regression/user behavior                                | 예정      |        9 | 앱 test harness 제거 필요                |

## 전체 파일 목록

```text
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.bold.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.callout.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.codeBlock.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.comment.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.embed.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.escape.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.externalLink.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.footnote.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.frontmatter.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.heading.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.highlight.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.hr.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.image.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.indentation.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.inlineCode.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.internalLink.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.italic.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.list.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.math.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.mermaid.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.quote.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.strikethrough.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.tableContextMenu.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.tableModel.test.ts
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.tableWidget.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.tag.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.taskList.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/MarkdownEditor.test.tsx
packages/second/src/components/MarkdownEditor/__tests__/fixtures/initialState.ts
packages/second/src/components/MarkdownEditor/__tests__/fixtures/table.ts
packages/second/src/components/MarkdownEditor/buildEditorExtensions.ts
packages/second/src/components/MarkdownEditor/extensions/callout.ts
packages/second/src/components/MarkdownEditor/extensions/codeBlock/index.ts
packages/second/src/components/MarkdownEditor/extensions/comment.ts
packages/second/src/components/MarkdownEditor/extensions/embed/EmbedFileWidget.ts
packages/second/src/components/MarkdownEditor/extensions/embed/EmbedNoteWidget.ts
packages/second/src/components/MarkdownEditor/extensions/embed/EmbedPdfWidget.ts
packages/second/src/components/MarkdownEditor/extensions/embed/index.ts
packages/second/src/components/MarkdownEditor/extensions/embed/types.ts
packages/second/src/components/MarkdownEditor/extensions/emphasis/BoldWidget.ts
packages/second/src/components/MarkdownEditor/extensions/emphasis/CombinedEmphasisWidget.ts
packages/second/src/components/MarkdownEditor/extensions/emphasis/HighlightWidget.ts
packages/second/src/components/MarkdownEditor/extensions/emphasis/ItalicWidget.ts
packages/second/src/components/MarkdownEditor/extensions/emphasis/StrikethroughWidget.ts
packages/second/src/components/MarkdownEditor/extensions/emphasis/index.ts
packages/second/src/components/MarkdownEditor/extensions/emphasis/ranges.ts
packages/second/src/components/MarkdownEditor/extensions/emphasis/render.ts
packages/second/src/components/MarkdownEditor/extensions/escape/index.ts
packages/second/src/components/MarkdownEditor/extensions/escape/ranges.ts
packages/second/src/components/MarkdownEditor/extensions/escape/render.ts
packages/second/src/components/MarkdownEditor/extensions/externalLink/ExternalLinkEmptyTokenWidget.ts
packages/second/src/components/MarkdownEditor/extensions/externalLink/ExternalLinkLabelWidget.ts
packages/second/src/components/MarkdownEditor/extensions/externalLink/ExternalLinkTokenWidget.ts
packages/second/src/components/MarkdownEditor/extensions/externalLink/index.ts
packages/second/src/components/MarkdownEditor/extensions/footnote.ts
packages/second/src/components/MarkdownEditor/extensions/frontmatter.ts
packages/second/src/components/MarkdownEditor/extensions/heading/HeadingWidgets.ts
packages/second/src/components/MarkdownEditor/extensions/heading/index.ts
packages/second/src/components/MarkdownEditor/extensions/hr/index.ts
packages/second/src/components/MarkdownEditor/extensions/icon/AlignCenterMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/AlignLeftMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/AlignRightMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/ArrowDownAZMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/ArrowDownMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/ArrowLeftMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/ArrowRightMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/ArrowUpMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/ArrowUpZAMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/BoldMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/ChevronRightMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/ClipboardCheckMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/Code2MenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/CodeBlockCopyIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/CopyMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/EraserMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/ExternalLinkIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/HighlighterMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/HorizontalGripIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/ItalicMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/PaintbrushMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/PanelBottomCloseMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/PanelLeftCloseMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/PanelRightCloseMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/PanelTopCloseMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/PercentMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/PlusIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/ScissorsMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/SigmaMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/StrikethroughMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/TableMenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/TaskCheckIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/Trash2MenuIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/VerticalGripIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/index.ts
packages/second/src/components/MarkdownEditor/extensions/icon/svgIcon.ts
packages/second/src/components/MarkdownEditor/extensions/icon/widgetIcons.ts
packages/second/src/components/MarkdownEditor/extensions/image/ImageWidget.ts
packages/second/src/components/MarkdownEditor/extensions/image/index.ts
packages/second/src/components/MarkdownEditor/extensions/image/types.ts
packages/second/src/components/MarkdownEditor/extensions/indentation/IndentationWidgets.ts
packages/second/src/components/MarkdownEditor/extensions/indentation/index.ts
packages/second/src/components/MarkdownEditor/extensions/inlineCode/InlineCodeWidget.ts
packages/second/src/components/MarkdownEditor/extensions/inlineCode/index.ts
packages/second/src/components/MarkdownEditor/extensions/inlineCode/ranges.ts
packages/second/src/components/MarkdownEditor/extensions/inlineCode/render.ts
packages/second/src/components/MarkdownEditor/extensions/internalLink/index.ts
packages/second/src/components/MarkdownEditor/extensions/libs/attachmentLookup.ts
packages/second/src/components/MarkdownEditor/extensions/libs/matchesKeyBinding.ts
packages/second/src/components/MarkdownEditor/extensions/libs/missingAttachment.ts
packages/second/src/components/MarkdownEditor/extensions/libs/normalizeLineBreaks.ts
packages/second/src/components/MarkdownEditor/extensions/libs/parsePositiveInt.ts
packages/second/src/components/MarkdownEditor/extensions/libs/syntaxRanges.ts
packages/second/src/components/MarkdownEditor/extensions/list/ListMarkerWidget.ts
packages/second/src/components/MarkdownEditor/extensions/list/index.ts
packages/second/src/components/MarkdownEditor/extensions/list/types.ts
packages/second/src/components/MarkdownEditor/extensions/markdownSource.ts
packages/second/src/components/MarkdownEditor/extensions/math.ts
packages/second/src/components/MarkdownEditor/extensions/mermaid.ts
packages/second/src/components/MarkdownEditor/extensions/quote/QuoteWidgets.ts
packages/second/src/components/MarkdownEditor/extensions/quote/index.ts
packages/second/src/components/MarkdownEditor/extensions/reading.ts
packages/second/src/components/MarkdownEditor/extensions/table/TableWidget.ts
packages/second/src/components/MarkdownEditor/extensions/table/dom.ts
packages/second/src/components/MarkdownEditor/extensions/table/index.ts
packages/second/src/components/MarkdownEditor/extensions/table/selection.ts
packages/second/src/components/MarkdownEditor/extensions/table/tableContextMenu.ts
packages/second/src/components/MarkdownEditor/extensions/table/tableModel.ts
packages/second/src/components/MarkdownEditor/extensions/table/tableTypes.ts
packages/second/src/components/MarkdownEditor/extensions/tag.ts
packages/second/src/components/MarkdownEditor/extensions/taskList/TaskPrefixWidget.ts
packages/second/src/components/MarkdownEditor/extensions/taskList/index.ts
packages/second/src/components/MarkdownEditor/extensions/widgetSource/index.ts
packages/second/src/components/MarkdownEditor/index.tsx
packages/second/src/components/MarkdownEditor/markdownEditorTokens.ts
packages/second/src/components/MarkdownEditor/parser/frontmatter.ts
packages/second/src/components/MarkdownEditor/theme/base.ts
packages/second/src/components/MarkdownEditor/theme/index.ts
packages/second/src/components/MarkdownEditor/theme/preview.ts
packages/second/src/components/MarkdownEditor/theme/syntax.ts
packages/second/src/components/MarkdownEditor/theme/widgets/bold.ts
packages/second/src/components/MarkdownEditor/theme/widgets/callout.ts
packages/second/src/components/MarkdownEditor/theme/widgets/codeBlock.ts
packages/second/src/components/MarkdownEditor/theme/widgets/content.ts
packages/second/src/components/MarkdownEditor/theme/widgets/embed.ts
packages/second/src/components/MarkdownEditor/theme/widgets/escape.ts
packages/second/src/components/MarkdownEditor/theme/widgets/externalLink.ts
packages/second/src/components/MarkdownEditor/theme/widgets/heading.ts
packages/second/src/components/MarkdownEditor/theme/widgets/highlight.ts
packages/second/src/components/MarkdownEditor/theme/widgets/hr.ts
packages/second/src/components/MarkdownEditor/theme/widgets/image.ts
packages/second/src/components/MarkdownEditor/theme/widgets/indentation.ts
packages/second/src/components/MarkdownEditor/theme/widgets/index.ts
packages/second/src/components/MarkdownEditor/theme/widgets/inlineCode.ts
packages/second/src/components/MarkdownEditor/theme/widgets/italic.ts
packages/second/src/components/MarkdownEditor/theme/widgets/list.ts
packages/second/src/components/MarkdownEditor/theme/widgets/markdown.ts
packages/second/src/components/MarkdownEditor/theme/widgets/pdf.ts
packages/second/src/components/MarkdownEditor/theme/widgets/quote.ts
packages/second/src/components/MarkdownEditor/theme/widgets/strikethrough.ts
packages/second/src/components/MarkdownEditor/theme/widgets/table.ts
packages/second/src/components/MarkdownEditor/theme/widgets/taskList.ts
packages/second/src/components/MarkdownEditor/useCodeMirror.ts
```
