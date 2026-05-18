# Italic extension scenarios

## 목적

- `MarkdownEditor`의 emphasis 확장이 italic 문법을 Live Preview 문맥에서 대체 렌더링하는지 검증한다.
- source 문자열은 `*기울임*` 또는 `_기울임_`를 유지하고, 표시 표면은 마커를 숨긴 italic 본문으로 제공한다.
- Obsidian 관찰 구조의 핵심 표면은 `.cm-em`이며, 구현은 프로젝트 용어 일관성을 위해 `.cm-italic`을 사용한다.

## 기본 렌더링

1. `*기울임*`는 마커를 숨기고 `기울임` 텍스트만 italic 표면으로 렌더링한다.
2. `_기울임_`도 같은 italic 표면으로 렌더링한다.
3. italic 표면은 프로젝트 표준 클래스 `cm-italic`을 유지한다.
4. italic 표면은 `--italic-color` theme 변수와 `font-style: italic` 계약을 사용한다.
5. italic 표면은 테스트 표면 `data-testid="markdown-italic-widget"`과 원문 본문 값 `data-italic-text`를 제공한다.

## 문장 내부 렌더링

1. `앞 *중간 기울임* 뒤`는 주변 텍스트를 유지하고 `중간 기울임`만 italic 표면으로 대체한다.
2. 한 줄에 여러 italic 토큰이 있을 때 각 토큰은 독립적인 italic 표면으로 렌더링한다.
3. `**Bold text and _nested italic_ text**`는 bold 표면 안의 `_nested italic_`을 nested italic 표면으로 렌더링한다.
4. `*italic text and nested **bold** text*`는 italic 표면 안의 `**bold**`를 nested bold 표면으로 렌더링한다.

## 미완성/이스케이프 문법

1. `*닫히지 않은 기울임`은 italic 표면을 만들지 않는다.
2. `_닫히지 않은 기울임`은 italic 표면을 만들지 않는다.
3. `* italic*`, `*italic *`, `* italic *`는 GFM emphasis 경계 규칙에 맞지 않으므로 italic 표면을 만들지 않는다.
4. `_ italic_`, `_italic _`, `_ italic _`도 GFM emphasis 경계 규칙에 맞지 않으므로 italic 표면을 만들지 않는다.
5. `\*이스케이프*`는 italic 표면을 만들지 않는다.
6. `\_이스케이프_`는 italic 표면을 만들지 않는다.
7. `\\*기울임*`처럼 백슬래시 자체가 이스케이프된 경우 `*기울임*`는 italic 표면으로 렌더링한다.
8. `\\_기울임_`처럼 백슬래시 자체가 이스케이프된 경우 `_기울임_`도 italic 표면으로 렌더링한다.
9. `\*기울임\*`처럼 italic 마커가 이스케이프된 경우 Live Preview 표면에서는 backslash를 숨기고 escaped 문자 `*`를 `cm-escape cm-hmd-escape-char` 표면으로 표시하며, italic 표면은 만들지 않는다.

## 비대상 문맥 제외

1. inline code 내부의 `*코드*`는 italic 표면을 만들지 않는다.
2. fenced code block 내부의 `*코드블록*`는 italic 표면을 만들지 않는다.
3. HTML block 내부의 `*html*`는 italic 표면을 만들지 않는다.
4. 단어 내부의 `_` 문법은 GFM underscore emphasis 경계 규칙에 맞지 않으므로 italic 표면을 만들지 않는다.
5. `***굵게 기울임 텍스트***`와 `___굵게 기울임 텍스트___`는 bold와 italic이 함께 적용된 표면으로 렌더링한다.

## 모드별 동작

1. `LIVE_PREVIEW` 모드에서는 italic 표면을 렌더링한다.
2. `SOURCE` 모드에서는 italic 위젯을 만들지 않고 원문 문자열을 유지한다.
3. `READING` 모드에서는 읽기 전용 상태를 유지하면서 italic 표면을 렌더링한다.

## 활성 source 표시

1. Live Preview에서 커서가 `*기울임*` source 범위 안으로 들어오면 `*기울임*` 원문을 표시한다.
2. 커서가 italic source 범위 밖으로 나가면 다시 `기울임` italic 표면으로 렌더링한다.
3. selection이 italic source 범위와 겹치면 원문을 유지해 편집 가능한 상태를 보장한다.
4. 한 줄에 여러 italic 토큰이 있을 때 커서가 들어간 토큰만 원문으로 열리고 다른 토큰은 italic 표면을 유지한다.
5. 마우스 버튼을 누른 채 드래그 selection 중일 때는 italic source를 열지 않고, 마우스 버튼을 놓은 뒤 selection이 확정되면 source를 연다.
6. 다중 커서가 여러 italic source 범위에 들어가면 해당 italic source를 모두 원문으로 연다.
7. 커서가 `\*기울임\*` source 범위 안으로 들어오면 escaped 문자 `*` 앞의 backslash를 `cm-formatting-escape cm-hmd-escape-backslash` 표면으로 표시해 `\*기울임\*` source 보기를 제공한다.

## 테이블 셀

1. 비활성 테이블 셀의 `*기울임*`는 `기울임` italic 표면으로 렌더링한다.
2. 비활성 테이블 셀의 `_기울임_`도 같은 italic 표면으로 렌더링한다.
3. 테이블 셀의 italic 표면은 `cm-italic` theme 계약을 사용한다.
4. 테이블 셀을 활성화하면 nested editor 안에서는 `*기울임*` 원문을 유지한다.
5. 테이블 셀 안의 nested bold/italic 문법도 비활성 셀 표시에서 중첩 표면으로 보인다.

## 수동 확인

1. 긴 문서에서 스크롤 후 visible range에 재진입해도 italic 표면이 유지된다.
2. 실제 브라우저에서 `.cm-italic`이 `Obsidian 스타일 시트`의 italic color/style 계약과 충돌하지 않는다.
3. italic 본문 주변을 클릭하거나 드래그 선택할 때 caret 이동이 어색하게 튀지 않는다.
