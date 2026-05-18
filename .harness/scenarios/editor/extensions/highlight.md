# Highlight extension scenarios

## 목적

- `MarkdownEditor`의 emphasis 확장이 highlight 문법을 Live Preview 문맥에서 대체 렌더링하는지 검증한다.
- source 문자열은 Obsidian 공식 문법인 `==하이라이트==`를 유지하고, 표시 표면은 마커를 숨긴 highlight 본문으로 제공한다.
- Obsidian 관찰 구조의 핵심 표면은 `.cm-highlight`이며, 구현도 프로젝트 표준 클래스 `cm-highlight`를 사용한다.

## 기본 렌더링

1. `==하이라이트==`는 마커를 숨기고 `하이라이트` 텍스트만 highlight 표면으로 렌더링한다.
2. highlight 표면은 프로젝트 표준 클래스 `cm-highlight`를 유지한다.
3. highlight 표면은 `--text-highlight-bg` 배경과 `--text-normal` 글자색 theme 변수를 사용한다.
4. highlight 표면은 테스트 표면 `data-testid="markdown-highlight-widget"`과 원문 본문 값 `data-highlight-text`를 제공한다.

## 문장 내부 렌더링

1. `앞 ==중간 강조== 뒤`는 주변 텍스트를 유지하고 `중간 강조`만 highlight 표면으로 대체한다.
2. 한 줄에 여러 highlight 토큰이 있을 때 각 토큰은 독립적인 highlight 표면으로 렌더링한다.
3. `==highlight and **nested bold** text==`는 highlight 표면 안의 `**nested bold**`를 nested bold 표면으로 렌더링한다.
4. `**bold and ==nested highlight== text**`는 bold 표면 안의 `==nested highlight==`를 nested highlight 표면으로 렌더링한다.
5. `==highlight and *nested italic* text==`는 highlight 표면 안의 `*nested italic*`을 nested italic 표면으로 렌더링한다.

## 미완성/이스케이프 문법

1. `==닫히지 않은 하이라이트`는 highlight 표면을 만들지 않는다.
2. `== 하이라이트==`, `==하이라이트 ==`, `== 하이라이트 ==`는 GFM/Obsidian 계열 inline mark 경계 규칙에 맞지 않으므로 highlight 표면을 만들지 않는다.
3. `\==이스케이프==`는 highlight 표면을 만들지 않는다.
4. `\\==하이라이트==`처럼 백슬래시 자체가 이스케이프된 경우 `==하이라이트==`는 highlight 표면으로 렌더링한다.

## 비대상 문맥 제외

1. inline code 내부의 `==코드==`는 highlight 표면을 만들지 않는다.
2. fenced code block 내부의 `==코드블록==`는 highlight 표면을 만들지 않는다.
3. HTML block 내부의 `==html==`는 highlight 표면을 만들지 않는다.

## 모드별 동작

1. `LIVE_PREVIEW` 모드에서는 highlight 표면을 렌더링한다.
2. `SOURCE` 모드에서는 highlight 위젯을 만들지 않고 원문 문자열을 유지한다.
3. `READING` 모드에서는 읽기 전용 상태를 유지하면서 highlight 표면을 렌더링한다.

## 활성 source 표시

1. Live Preview에서 커서가 `==하이라이트==` source 범위 안으로 들어오면 `==하이라이트==` 원문을 표시한다.
2. 커서가 highlight source 범위 밖으로 나가면 다시 `하이라이트` highlight 표면으로 렌더링한다.
3. selection이 highlight source 범위와 겹치면 원문을 유지해 편집 가능한 상태를 보장한다.
4. 한 줄에 여러 highlight 토큰이 있을 때 커서가 들어간 토큰만 원문으로 열리고 다른 토큰은 highlight 표면을 유지한다.
5. 마우스 버튼을 누른 채 드래그 selection 중일 때는 highlight source를 열지 않고, 마우스 버튼을 놓은 뒤 selection이 확정되면 source를 연다.
6. 다중 커서가 여러 highlight source 범위에 들어가면 해당 highlight source를 모두 원문으로 연다.

## 테이블 셀

1. 비활성 테이블 셀의 `==하이라이트==`는 `하이라이트` highlight 표면으로 렌더링한다.
2. 테이블 셀의 highlight 표면은 `cm-highlight` theme 계약을 사용한다.
3. 테이블 셀을 활성화하면 nested editor 안에서는 `==하이라이트==` 원문을 유지한다.
4. 테이블 셀 안의 nested bold/italic/highlight 문법도 비활성 셀 표시에서 중첩 표면으로 보인다.
5. 테이블 선택 영역 메뉴의 하이라이트 액션이 셀 값을 `==`로 감싼 뒤에도 비활성 셀 표시에서 highlight 표면으로 보인다.

## 수동 확인

1. 긴 문서에서 스크롤 후 visible range에 재진입해도 highlight 표면이 유지된다.
2. 실제 브라우저에서 `.cm-highlight`가 `Obsidian 스타일 시트`의 highlight background/text color 계약과 충돌하지 않는다.
3. highlight 본문 주변을 클릭하거나 드래그 선택할 때 caret 이동이 어색하게 튀지 않는다.
