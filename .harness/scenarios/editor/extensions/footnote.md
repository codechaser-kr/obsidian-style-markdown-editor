# Footnote extension scenarios

## 목적

- Markdown footnote reference와 Obsidian inline footnote 문법을 구분한다.
- reference label, definition, inline body의 source range를 안정적으로 제공한다.

## reference footnote

1. `[^1]`은 footnote reference 표면으로 렌더링한다.
2. `[^note]: 내용`은 footnote definition으로 해석한다.
3. reference와 definition의 label은 같은 정규화 규칙을 따른다.
4. 닫히지 않은 `[^1`은 footnote로 처리하지 않는다.

## inline footnote

1. `^[inline note]`는 inline footnote로 해석한다.
2. 닫히지 않은 `^[inline note`는 inline footnote로 처리하지 않는다.
3. inline body 안의 escaped bracket은 종료 delimiter로 사용하지 않는다.

## source visibility

1. 비활성 Live Preview에서는 footnote 표면을 렌더링한다.
2. caret 또는 selection이 footnote range와 겹치면 원문을 표시한다.
3. code block과 inline code 내부 footnote 문법은 처리하지 않는다.
