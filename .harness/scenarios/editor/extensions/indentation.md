# MarkdownEditor indentation 시나리오

## 목적

Obsidian 관찰 결과를 기준으로 일반 텍스트 라인의 leading space 표면과 접힘 동작을 검증한다.

## 렌더링 기본

- 공백으로 시작하지 않는 단일 텍스트 라인은 평범한 `cm-line`으로 남는다.
- 공백으로 시작하는 일반 텍스트 라인은 공백 수만큼 `cm-indent-spacing` 표면을 가진다.
- 관찰된 offset은 아래 기준을 따른다.
  - 1칸: `text-indent: -5px; padding-inline-start: 5px;`
  - 2칸: `text-indent: -11px; padding-inline-start: 11px;`
  - 3칸: `text-indent: -16px; padding-inline-start: 16px;`
- 4칸 단위 공백은 `cm-indent` 표면으로 분리하고, 남은 공백은 `cm-indent-spacing` 표면으로 유지한다.
  - 6칸: `<span class="cm-indent">    </span><span class="cm-indent-spacing">  </span>`와 `text-indent: -47px; padding-inline-start: 47px;`
  - 8칸: `<span class="cm-indent">    </span><span class="cm-indent">    </span>`와 `text-indent: -72px; padding-inline-start: 72px;`
- leading space 수에는 고정 depth 제한을 두지 않는다.

## 접힘 진입 조건

- 다음 non-blank 라인의 leading space가 기준 라인보다 크면 기준 라인에 fold toggle이 나타난다.
- 기준 라인과 하위 라인 사이에 빈 줄이 있어도 fold 가능 여부는 유지된다.
- 다음 non-blank 라인의 leading space가 기준 라인과 같거나 작으면 fold toggle이 나타나지 않는다.
- 기준 라인이 0칸 공백이 아니어도 같은 규칙을 적용한다.
- task list 라인도 다음 non-blank 라인의 leading space가 더 크면 indentation fold toggle을 가진다.

## 접힘 동작

- fold toggle을 누르면 기준 라인보다 더 깊은 하위 범위가 숨겨진다.
- 접힌 범위는 기준 라인 이하의 leading space를 가진 다음 non-blank 라인 직전까지다.
- 접힘 전후 source 문자열은 바뀌지 않는다.
- collapsed placeholder를 누르면 숨겨진 범위가 다시 펼쳐진다.

## 확장 책임 경계

- task list 확장은 task marker와 checkbox 상태만 소유하고, task list 라인의 leading space와 fold toggle은 indentation 확장이 소유한다.
- heading 라인은 `heading` 확장이 소유한다.
- fenced code 내부는 indentation 표면과 fold toggle 대상에서 제외한다.
- SOURCE 모드에서는 indentation 표면과 fold toggle을 적용하지 않는다.
