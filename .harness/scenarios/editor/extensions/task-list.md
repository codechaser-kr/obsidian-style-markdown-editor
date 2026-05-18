# Task list extension scenarios

## 목적

- `MarkdownEditor`의 task list 확장이 Live Preview 문맥에서 표준 task list 문법과 checkbox 상태 토글을 유지하는지 검증한다.
- 들여쓰기 표면과 접힘 동작은 indentation 확장 시나리오에서 검증한다.

## 기본 렌더링

1. `- [ ]`는 source 문자열과 분리된 task list 표면으로 렌더링된다.
2. `- [x]`, `- [X]`는 checked 표면으로 렌더링된다.
3. task list 줄은 `HyperMD-task-line` 표면과 `data-task` 상태를 유지한다.
4. 본문 텍스트는 task list 본문 표면 안에 남는다.

## 상태 문자

1. 공백 상태와 checked 상태는 UI에서 구분된다.
2. `- [?]`, `- [/]`, `- [>]` 같은 비표준 상태 문자는 task list 위젯으로 렌더링하지 않는다.
3. 비표준 상태 문자 입력은 원문 문자열로 유지한다.

## 마커 변형

1. `- [ ]`, `* [ ]`, `+ [ ]`는 같은 task list 계약으로 렌더링된다.

## 중첩 문맥

1. 중첩된 task list도 checkbox 위젯과 상태 토글을 유지한다.
2. task list 확장은 중첩 들여쓰기 표면이나 fold indicator를 직접 만들지 않는다.

## 비대상 문맥 제외

1. 일반 본문 `[x]`는 task list 위젯으로 바뀌지 않는다.
2. fenced code / code text에서는 task list 위젯이 나타나지 않는다.

## 모드별 동작

1. `SOURCE` 모드에서는 위젯이 적용되지 않는다.
2. readOnly에서는 checkbox 토글이 문서 문자열을 바꾸지 않는다.
3. Reading 모드에서는 문서 변경 없이 시각 상태만 유지된다.

## 상호작용 수동 확인

1. checkbox 클릭 뒤 caret 위치와 텍스트 선택이 어색하게 튀지 않는다.
2. checked 텍스트의 취소선은 prefix가 아니라 본문 텍스트에만 적용된다.
3. checked checkbox hover 시 Obsidian 스타일 CSS와 같은 hover 색 변화가 보인다.
