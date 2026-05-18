# Code block extension scenarios

## 목적

- `MarkdownEditor`의 code block 확장이 Obsidian 공식 `Code blocks` 문법을 Live Preview 문맥에서 렌더링하는지 검증한다.
- source 문자열은 fenced code block 원문을 유지하고, 비활성 표시 상태에서는 opening/closing fence를 숨긴 code block 표면을 제공한다.
- code block 내부 본문은 다른 마크다운 확장의 대상 문맥이 아니므로, 내부 토큰은 원문 텍스트로 유지한다.

## 관찰 근거

1. Obsidian 공식 Help의 명칭은 `Code blocks`이다.
2. 기본 문법은 triple backticks 또는 triple tildes로 여러 줄 본문을 감싸는 fenced code block이다.
3. opening fence 뒤의 언어 식별자는 비활성 Live Preview에서 `code-block-flair` 표면으로 보인다.
4. Obsidian 관찰 구조의 핵심 line 표면은 `HyperMD-codeblock`, `HyperMD-codeblock-begin`, `HyperMD-codeblock-bg`, `HyperMD-codeblock-end` 계열 클래스다.
5. Live Preview에서 code block에 커서가 들어오면 source 보기와 같이 opening fence, 본문, closing fence가 모두 원문으로 보인다.
6. Source 모드에서는 별도 code block 위젯을 만들지 않고 source 보기 구조를 기준으로 원문을 유지한다.

## 기본 렌더링

1. ` ```md\n테스트\n``` `는 비활성 Live Preview에서 opening fence와 closing fence를 숨기고 `테스트` 본문을 code block line으로 표시한다.
2. opening fence의 `md` 언어 식별자는 `code-block-flair` 표면으로 렌더링한다.
3. code block flair는 테스트 표면 `data-testid="markdown-code-block-flair"`를 제공한다.
4. closing fence는 비활성 Live Preview에서 빈 boundary 표면으로 대체한다.
5. code block line 표면은 `--code-normal`, `--code-background`, `--code-radius`, `--code-size`, `--code-border-width`, `--code-border-color` theme 변수를 사용한다.

## 여러 줄 구조

1. code block은 opening line, body line, closing line이 하나의 fenced code block 범위로 계산되어야 한다.
2. opening line에는 begin/background line 표면을 적용한다.
3. body line에는 background line 표면을 적용한다.
4. closing line에는 end/background line 표면을 적용한다.
5. 같은 fenced code block이 여러 visible range와 겹쳐도 같은 node를 중복 렌더링하지 않는다.

## 모드별 동작

1. `LIVE_PREVIEW` 모드에서는 비활성 code block의 fence를 숨기고 flair와 본문을 표시한다.
2. `LIVE_PREVIEW` 모드에서 selection이 code block 범위와 겹치면 opening fence, 본문, closing fence를 원문으로 표시한다.
3. 다중 selection 중 하나라도 code block 범위와 겹치면 해당 code block은 source 보기로 열린다.
4. `SOURCE` 모드에서는 code block flair를 만들지 않고 opening fence, 본문, closing fence 원문을 유지한다.
5. `READING` 모드에서는 읽기 전용 상태를 유지하면서 code block 표면을 표시한다.

## 비대상 문맥 차단

1. code block 내부의 task list 문법은 task list 위젯을 만들지 않는다.
2. code block 내부의 inline code 문법은 inline code 위젯을 만들지 않는다.
3. code block 내부의 bold, italic, highlight, strikethrough 문법은 emphasis 위젯을 만들지 않는다.
4. code block 내부의 heading 문법은 heading line 표면을 만들지 않는다.
5. code block 내부의 image/embed/link/internal link/footnote/comment/math 문법은 각각의 대체 표면을 만들지 않는다.
6. code block 내부의 table 문법은 table widget을 만들지 않는다.
7. 기존 table을 fenced code block으로 감싸면 stale table widget이 남지 않고 원문 table 텍스트로 돌아와야 한다.

## 최적화 기준

1. code block 확장은 parser tree 보조형의 가시 범위 재계산형으로 분류한다.
2. code block 자체 decoration은 `visibleRanges` 안의 `FencedCode` node만 순회한다.
3. selection/source 전환은 code block 범위와 selection range의 겹침만으로 판단하고 본문 문자열 추출을 피한다.
4. `CodeBlockFlairWidget.eq()`는 언어 식별자가 같으면 같은 widget으로 취급해 불필요한 DOM 재생성을 줄인다.
5. code block이 다른 확장 해석을 차단해야 하는 경우, 다른 확장은 code block 확장의 DOM 구조가 아니라 parser tree의 `FencedCode`/`Code` 범위를 비대상 문맥으로 사용한다.
6. fenced code boundary가 변경되어 기존 장식이 stale해질 수 있는 확장은 변경 line의 fence marker를 감지해 필요한 범위만 다시 스캔한다.

## 자동 테스트 기준

1. code block flair 존재는 `data-testid="markdown-code-block-flair"`로 검증한다.
2. 비활성 렌더링은 사용자에게 보이는 본문과 source 문자열의 fence 미노출로 검증한다.
3. source 보기 전환은 editor textbox의 원문 문자열 포함 여부로 검증한다.
4. 내부 확장 억제는 원문 텍스트 유지와 안정 테스트 표면의 부재로 검증한다.
5. CodeMirror line class와 Obsidian 관찰 DOM 구조는 자동 테스트 정답으로 고정하지 않는다.

## 수동 확인

1. 실제 브라우저에서 여러 줄 code block의 background, border, radius가 opening/body/closing line 사이에서 끊겨 보이지 않는지 확인한다.
2. code block flair가 긴 줄, 좁은 viewport, selection 상태에서 본문을 과도하게 가리지 않는지 확인한다.
3. 긴 문서에서 스크롤 후 visible range에 재진입해도 code block 표면이 유지된다.
4. source 보기와 비활성 표시 상태를 빠르게 오갈 때 fence와 flair가 흔들리거나 stale 상태로 남지 않는지 확인한다.
