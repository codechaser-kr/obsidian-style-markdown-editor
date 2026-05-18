# HR extension scenarios

## 목적

- `MarkdownEditor`의 hr 확장이 Obsidian의 horizontal rule 문법을 Live Preview에서 구분선 표면으로 렌더링하는지 검증한다.
- source 문자열은 원래의 horizontal rule marker를 유지하고, 비활성 표시에서는 marker를 숨긴 구분선 표면을 제공한다.
- Obsidian 공식 문법 근거는 세 개 이상의 `*`, `-`, `_`를 단독 줄에 두는 형식이며, 기호 사이 공백을 허용한다.

## 기본 렌더링

1. `***`는 marker를 숨기고 구분선 표면으로 렌더링한다.
2. `---`는 marker를 숨기고 구분선 표면으로 렌더링한다.
3. `_ _ _`처럼 기호 사이에 공백이 있는 형식도 구분선 표면으로 렌더링한다.
4. 한 문서에 여러 horizontal rule이 있으면 각 줄이 독립적인 구분선 표면으로 렌더링한다.

## 문맥 경계

1. 문단 바로 다음 줄의 `---`가 setext heading underline으로 파싱되는 경우 horizontal rule 표면을 만들지 않는다.
2. table separator row의 `| --- | --- |`는 horizontal rule 표면을 만들지 않는다.
3. fenced code block 내부의 `---`, `***`, `___`는 horizontal rule 표면을 만들지 않는다.
4. 4칸 들여쓰기 code block으로 파싱되는 줄은 horizontal rule 표면을 만들지 않는다.

## 모드와 활성 상태

1. `LIVE_PREVIEW` 모드에서 비활성 horizontal rule은 구분선 표면으로 렌더링한다.
2. `SOURCE` 모드에서는 horizontal rule 위젯을 만들지 않고 원문 marker를 유지한다.
3. `READING` 모드에서는 읽기 전용 상태를 유지하면서 구분선 표면을 렌더링한다.
4. 커서가 horizontal rule source 라인에 있으면 원문 marker를 표시한다.
5. selection이 horizontal rule source 라인과 겹치면 원문 marker를 표시한다.
6. 포커스를 잃으면 horizontal rule source 표시를 닫고 구분선 표면으로 돌아간다.

## 증분 갱신과 최적화

1. 일반 텍스트 줄을 horizontal rule marker로 바꾸면 해당 줄만 구분선 표면으로 갱신한다.
2. horizontal rule marker를 일반 텍스트로 바꾸면 stale 구분선 표면이 남지 않는다.
3. horizontal rule 주변 줄이 setext heading 또는 fenced code 문맥으로 바뀌면 구분선 표면이 즉시 제거되거나 복구된다.
4. viewport 밖에 있던 horizontal rule이 다시 보이는 범위로 들어오면 구분선 표면이 중복 없이 렌더링된다.

## 수동 확인

1. 실제 브라우저에서 구분선 두께와 색상이 `Obsidian 스타일 시트`의 `--hr-color`, `--hr-thickness` 계약과 어긋나지 않는다.
2. 커서가 horizontal rule 줄로 들어가거나 나올 때 source 표시 전환이 과도하게 깜빡이지 않는다.
3. 긴 문서에서 빠른 스크롤 후에도 구분선 표면이 누락되거나 중복되지 않는다.
