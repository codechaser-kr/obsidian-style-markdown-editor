# Embed extension scenarios

## 목적

- Obsidian embed 문법 `![[target]]`을 note, file, PDF, audio 등 target kind에 맞게 렌더링한다.
- 호스트 앱 의존은 action/resolver props로 대체한다.

## parser 계약

1. `![[note.md]]`는 note embed로 해석한다.
2. `![[sample.pdf#page=2&height=400]]`는 PDF target, page, height metadata를 분리한다.
3. `![[file.png|alias]]`는 target과 label을 분리한다.
4. heading, block, page 같은 fragment는 target과 별도로 보존한다.
5. 닫히지 않은 embed 문법은 embed로 처리하지 않는다.

## 렌더링

1. resolver가 URL 또는 data를 반환하면 해당 kind에 맞는 widget을 렌더링한다.
2. resolver가 값을 반환하지 않으면 missing attachment fallback을 렌더링한다.
3. missing attachment fallback은 Obsidian 스타일처럼 source button 없이 표시한다.
4. missing attachment fallback은 `file-embed.mod-empty-attachment` 의미에 맞게 에디터 줄의 전체 너비를 차지하고 중앙 정렬한다.
5. source button은 resolved embed 표면 위에 제공하고 caret/selection이 source range와 겹치면 원문을 표시한다.
6. source mode에서는 embed widget을 만들지 않는다.

## app-bound 대체

1. 파일 존재 여부는 앱 store를 직접 import하지 않고 resolver 결과로 판단한다.
2. 파일 열기, 경로 복사, 탐색기 표시 같은 동작은 actions로만 호출한다.
3. actions가 없는 메뉴 항목은 비활성화하거나 렌더링하지 않는다.
4. rejected promise 또는 stale resolver result가 editor를 깨뜨리지 않는다.

## PDF

1. PDF embed는 ChakraProvider 없이 렌더링한다.
2. PDF wrapper는 Obsidian 스타일처럼 전체 폭을 차지하고 `pdfHeight + 38px` 높이를 적용한다.
3. PDF viewer mount는 `markdown-pdf-embed-viewer` 테스트 표면을 제공한다.
4. 1차 구현에서 실제 PDF canvas가 준비되지 않아도 toolbar와 placeholder viewer 구조는 유지한다.
5. PDF menu는 actions optionality를 따른다.
6. actions가 없는 항목은 disabled 처리한다.
7. `copyPath`, `openFileInNewTab`, `openFileInRightPane`, `openFileInNewWindow`, `renameFile`, `moveFile`, `bookmarkFile`, `openInDefaultApp`, `revealInFileExplorer`는 action props로만 호출한다.
8. PDF source button은 PDF theme처럼 항상 접근 가능한 위치에 표시한다.
