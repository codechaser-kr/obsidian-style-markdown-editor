# Inline code extension scenarios

## 목적

- `MarkdownEditor`의 inline code 확장이 Obsidian 공식 `Inline code` 문법을 Live Preview 문맥에서 대체 렌더링하는지 검증한다.
- source 문자열은 백틱으로 감싼 원문을 유지하고, 표시 표면은 마커를 숨긴 코드 본문으로 제공한다.
- Obsidian 관찰 구조의 핵심 표면은 `.cm-inline-code`이며, 구현도 프로젝트 표준 클래스 `cm-inline-code`를 사용한다.

## 관찰 근거

1. Obsidian 공식 Help의 명칭은 `Inline code`이다.
2. 기본 문법은 문장 안에서 single backticks로 텍스트를 감싸는 형태다.
3. 코드 본문 안에 backtick이 필요하면 double backticks 같은 더 긴 backtick fence로 감싼다.
4. Obsidian Live Preview 관찰 표면은 `span.cm-inline-code` 형태이며, CodeMirror replace widget buffer가 앞뒤에 붙을 수 있다. `spellcheck` 속성은 현재 구현 정합성 기준에서 제외한다.

## 기본 렌더링

1. `` `const x = 1;` ``는 마커를 숨기고 `const x = 1;` 텍스트만 inline code 표면으로 렌더링한다.
2. inline code 표면은 프로젝트 표준 클래스 `cm-inline-code`를 유지한다.
3. inline code 표면은 테스트 표면 `data-testid="markdown-inline-code-widget"`과 원문 본문 값 `data-inline-code-text`를 제공한다.
4. inline code 표면은 `--code-normal`, `--code-background`, `--code-radius`, `--code-size`, `--code-border-width`, `--code-border-color` theme 변수를 사용한다.

## 문장 내부 렌더링

1. ``앞 `const x = 1;` 뒤``는 주변 텍스트를 유지하고 `const x = 1;`만 inline code 표면으로 대체한다.
2. 한 줄에 여러 inline code 토큰이 있을 때 각 토큰은 독립적인 inline code 표면으로 렌더링한다.
3. double backticks 안의 single backtick은 코드 본문으로 유지한다.
4. inline code 내부의 `**bold**`, `*italic*`, `==highlight==`, `~~strike~~` 문법은 별도 emphasis 표면을 만들지 않는다.

## 미완성/이스케이프 문법

1. 닫히지 않은 `` `code ``는 inline code 표면을 만들지 않는다.
2. 비어 있는 ` ` ``는 inline code 표면을 만들지 않는다.
3. `\`code``처럼 opening backtick이 escape된 경우 inline code 표면을 만들지 않는다.
4. `\\`code``처럼 backslash 자체가 escape된 경우 inline code 표면을 렌더링한다.

## 비대상 문맥 제외

1. fenced code block 내부의 `` `code` ``는 inline code 표면을 만들지 않는다.
2. HTML block 내부의 `` `html` ``는 inline code 표면을 만들지 않는다.
3. 일반 code block extension의 `.cm-code-fence` 라인 장식과 inline code 표면은 서로 대체하지 않는다.

## 모드별 동작

1. `LIVE_PREVIEW` 모드에서는 inline code 표면을 렌더링한다.
2. `SOURCE` 모드에서는 inline code 위젯을 만들지 않고 원문 문자열을 유지한다.
3. `READING` 모드에서는 읽기 전용 상태를 유지하면서 inline code 표면을 렌더링한다.

## 활성 source 표시

1. Live Preview에서 커서가 inline code source 범위 안으로 들어오면 백틱을 포함한 원문을 표시한다.
2. 커서가 inline code source 범위 밖으로 나가면 다시 inline code 표면으로 렌더링한다.
3. selection이 inline code source 범위와 겹치면 원문을 유지해 편집 가능한 상태를 보장한다.
4. 한 줄에 여러 inline code 토큰이 있을 때 커서가 들어간 토큰만 원문으로 열리고 다른 토큰은 inline code 표면을 유지한다.
5. 마우스 버튼을 누른 채 드래그 selection 중일 때는 inline code source를 열지 않고, 마우스 버튼을 놓은 뒤 selection이 확정되면 source를 연다.
6. 다중 커서가 여러 inline code source 범위에 들어가면 해당 inline code source를 모두 원문으로 연다.

## 자동 테스트 예외 근거

1. inline code 위젯 존재는 `data-testid="markdown-inline-code-widget"`로 검증한다.
2. theme CSS 직렬화 문자열과 Obsidian 관찰 DOM 구조는 사용자 결과가 아니므로 자동 테스트 정답으로 삼지 않고, 브라우저 수동 확인으로 분리한다.

## 테이블 셀

1. 비활성 테이블 셀의 `` `code` ``는 `code` inline code 표면으로 렌더링한다.
2. 테이블 셀의 inline code 표면은 `cm-inline-code` theme 계약을 사용한다.
3. 테이블 셀을 활성화하면 nested editor 안에서는 `` `code` `` 원문을 유지한다.
4. 테이블 선택 영역 메뉴의 코드 액션이 셀 값을 backtick으로 감싼 뒤에도 비활성 셀 표시에서 inline code 표면으로 보인다.

## 최적화 기준

1. inline code 확장은 parser tree 보조형의 가시 범위 재계산형으로 분류한다.
2. 문서 전체 재스캔을 일반 update 경로에서 반복하지 않는다.
3. `docChanged`에서는 기존 decoration 위치를 먼저 map하고 변경된 line만 다시 스캔한다.
4. `selectionSet`과 `focusChanged`는 이전 active source 범위와 다음 active source 범위만 갱신한다.
5. `viewportChanged`는 이전 visible range와 다음 visible range의 차이만 반영한다.
6. backtick이 없는 line range는 syntax tree 순회를 건너뛰고 decoration 생성을 생략한다.
7. selection range는 update 단위에서 한 번 정렬/병합하고, token overlap 검사는 정렬된 범위를 조기 종료한다.
8. active source 판별은 선택 범위가 걸친 line range를 먼저 병합한 뒤 `InlineCode` node 범위만 사용해 본문 문자열 추출을 피한다.

## 수동 확인

1. 긴 문서에서 스크롤 후 visible range에 재진입해도 inline code 표면이 유지된다.
2. 실제 브라우저에서 `.cm-inline-code`가 `Obsidian 스타일 시트`의 code background, radius, font size, border 계약과 충돌하지 않는다.
3. inline code 본문 주변을 클릭하거나 드래그 선택할 때 caret 이동이 어색하게 튀지 않는다.
4. parser tree 보조형이므로 초기 렌더 또는 빠른 viewport 이동 직후 표시 지연이 체감되는지 확인한다.
