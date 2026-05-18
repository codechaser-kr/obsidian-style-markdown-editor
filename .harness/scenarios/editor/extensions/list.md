# MarkdownEditor 리스트 확장 시나리오

## 목적

- Obsidian 공식 리스트 문법과 사용자 관찰 DOM을 기준으로 `MarkdownEditor`의 일반 리스트 Live Preview 표면을 검증한다.
- 일반 리스트 확장은 순서 없는 리스트와 순서 있는 리스트를 함께 소유한다.
- checkbox 상태와 토글은 기존 task list 확장이 소유하므로 이 문서에서는 충돌 회피만 검증한다.

## 공식 문서 근거

- Obsidian `Basic formatting syntax`는 순서 없는 리스트 마커를 `-`, `*`, `+`로 정의한다.
- Obsidian `Basic formatting syntax`는 순서 있는 리스트 마커를 숫자 뒤 `.` 또는 `)`로 정의한다.
- Obsidian은 순서 있는 리스트, 순서 없는 리스트, task list를 서로 중첩할 수 있다고 설명한다.
- Obsidian `Obsidian Flavored Markdown`은 CommonMark와 GitHub Flavored Markdown 지원을 명시하고, task list를 별도 확장 문법으로 구분한다.

## 책임 경계

- `list` 확장은 일반 unordered marker와 ordered marker 표면을 소유한다.
- `taskList` 확장은 `- [ ]`, `- [x]`, `* [ ]`, `+ [ ]` 같은 checkbox marker와 토글 동작을 소유한다.
- `indentation` 확장은 leading space 표면과 fold toggle을 소유한다.
- `list` 확장은 fenced code, inline code, HTML 내부의 list-like text를 리스트로 렌더링하지 않는다.
- `SOURCE` 모드에서는 일반 리스트 표면을 적용하지 않는다.

## Obsidian 관찰 표면

### 순서 없는 리스트

```html
<div
  class="HyperMD-list-line HyperMD-list-line-1 cm-line"
  dir="ltr"
  style="text-indent: -24px; padding-inline-start: 24px;"
>
  <span class="cm-formatting cm-formatting-list cm-formatting-list-ul cm-list-1"
    ><span class="list-bullet">-</span> </span
  ><span class="cm-list-1">하이픈을 사용한 순서 없는 리스트</span>
</div>
```

### 점을 사용한 순서 있는 리스트

```html
<div
  class="HyperMD-list-line HyperMD-list-line-1 cm-line"
  dir="ltr"
  style="text-indent: -29px; padding-inline-start: 29px;"
>
  <span class="cm-formatting cm-formatting-list cm-formatting-list-ol cm-list-1"
    ><span class="list-number">1. </span></span
  ><span class="cm-list-1">점을 사용한 순서 있는 리스트</span>
</div>
```

### 괄호를 사용한 순서 있는 리스트

```html
<div
  class="HyperMD-list-line HyperMD-list-line-1 cm-line"
  dir="ltr"
  style="text-indent: -19px; padding-inline-start: 19px;"
>
  <span class="cm-formatting cm-formatting-list cm-formatting-list-ol cm-list-1"
    >4) </span
  ><span class="cm-list-1">괄호를 사용한 순서 있는 리스트</span>
</div>
```

## 기본 렌더링

1. `- 항목`, `* 항목`, `+ 항목`은 `HyperMD-list-line`과 `cm-formatting-list-ul` 표면으로 렌더링된다.
2. 순서 없는 리스트 marker는 비활성 상태에서 `list-bullet` 표면으로 렌더링된다.
3. `1. 항목`, `10. 항목`은 `HyperMD-list-line`과 `cm-formatting-list-ol` 표면으로 렌더링된다.
4. `1) 항목`, `10) 항목`도 `cm-formatting-list-ol` 표면으로 렌더링된다.
5. ordered marker 숫자는 source 숫자를 유지하며 자동 재번호 매김을 하지 않는다.
6. 본문 텍스트는 list content 표면 안에 남는다.

## Active source 노출

1. caret이 marker 범위 안에 있으면 해당 줄의 source marker가 그대로 보인다.
2. caret이 본문으로 이동하면 marker는 Live Preview 표면으로 복구된다.
3. selection이 marker 범위와 겹치면 해당 줄의 source marker가 그대로 보인다.
4. 여러 selection이 서로 다른 list marker와 겹치면 겹친 줄만 source marker를 보여준다.
5. 에디터 포커스가 사라지면 active source 표면이 비활성 표면으로 복구된다.

## 중첩 문맥

1. 들여쓰기된 unordered list는 depth에 맞는 `HyperMD-list-line-N`, `cm-list-N` 표면을 가진다.
2. 들여쓰기된 ordered list는 depth에 맞는 `HyperMD-list-line-N`, `cm-list-N` 표면을 가진다.
3. unordered list 아래 ordered list, ordered list 아래 unordered list가 섞여도 각 marker type을 유지한다.
4. indentation 확장의 leading space 표면과 list marker 표면이 같은 줄에서 함께 유지된다.
5. 중첩 depth는 고정 상한을 두지 않는다.
6. `Tab` / `Shift+Tab` 뒤 marker type과 depth 표면이 유지된다.

## Task list 충돌 회피

1. `- [ ] 할 일`, `- [x] 완료`는 일반 list 확장이 marker를 숨기지 않고 task list 확장이 처리한다.
2. `* [ ] 할 일`, `+ [ ] 할 일`도 task list 확장에 양보한다.
3. task list 줄은 `HyperMD-task-line` 표면과 checkbox 위젯을 유지한다.

## 비대상 문맥 제외

1. fenced code 안의 `- 항목`, `1. 항목`, `1) 항목`은 일반 텍스트로 유지된다.
2. inline code 안의 list-like text는 일반 텍스트로 유지된다.
3. `\- 항목`은 escaped marker이므로 리스트로 렌더링하지 않는다.
4. `1\. 항목`은 escaped ordered marker이므로 리스트로 렌더링하지 않는다.
5. `-항목`, `1.항목`, `1)항목`처럼 marker 뒤 공백이 없으면 리스트로 렌더링하지 않는다.
6. `---` 같은 horizontal rule 후보는 리스트로 렌더링하지 않는다.
7. code block 경계를 추가하거나 제거한 뒤에도 list 장식이 stale 상태로 남지 않는다.

## 모드별 동작

1. `SOURCE` 모드에서는 일반 리스트 대체 표면을 적용하지 않는다.
2. readOnly에서는 focus/selection 변화만으로 문서 문자열을 바꾸지 않는다.
3. Reading 모드에서는 Live Preview 전용 marker source 노출 상호작용을 만들지 않는다.

## 문서 변경과 뷰포트

1. 일반 문단 앞에 `- `를 입력하면 해당 줄만 unordered list 표면으로 바뀐다.
2. list marker를 삭제하면 해당 줄의 list 표면이 제거된다.
3. ordered delimiter를 `.`에서 `)`로 바꾸면 같은 ordered list 표면 안에서 marker text만 갱신된다.
4. viewport 밖으로 나간 뒤 다시 들어온 list 줄도 같은 표면으로 렌더링된다.
5. selection 이동만으로 전체 문서 메타데이터를 재스캔하지 않는다.
6. ordered list 내부에서 `Shift+Enter`를 사용하면 numbering을 변경하지 않고 줄바꿈만 추가한다.

## 테스트 우선순위

1. marker별 기본 렌더링과 source text 보존
2. active marker source 노출과 복구
3. task list 충돌 회피
4. fenced code / escaped marker 제외
5. nested depth 표면
6. docChanged / selectionSet / viewportChanged 회귀

## 수동 확인 후보

1. Obsidian 관찰값과 marker baseline, padding, text-indent가 충분히 유사한지 브라우저에서 확인한다.
2. 긴 문서에서 빠른 커서 이동과 스크롤 중 list marker가 깜박이거나 늦게 복구되지 않는지 확인한다.
3. indentation fold toggle hover와 list bullet hover가 서로 시각적으로 충돌하지 않는지 확인한다.
4. marker 경계에서 `Backspace`, `Delete`, 방향키를 사용할 때 marker 숨김/노출 상태가 흔들리지 않는지 확인한다.
