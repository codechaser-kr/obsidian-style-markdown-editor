# Heading extension scenarios

## 목적

- `MarkdownEditor`의 heading 확장이 live preview 문맥에서 heading 표면과 Markdown
  source 표시를 일관되게 유지하는지 검증한다.

## 기본 heading 표면

1. 줄 시작 `# 제목`은 1단계 heading 표면으로 렌더링된다.
2. 줄 시작 `## 부제목`은 2단계 heading 표면으로 렌더링된다.
3. 줄 시작 `###### 가장 작은 헤딩`은 6단계 heading 표면으로 렌더링된다.
4. 줄 시작 `####### 일곱 개 샵`은 heading으로 처리하지 않고 일반 텍스트로 유지한다.
5. `   ## 세 칸 들여쓰기 헤딩`은 세 칸 들여쓰기까지 heading 문법을 유지한다.
6. `    ## 네 칸 들여쓰기 텍스트`는 네 칸 들여쓰기 문맥이므로 heading으로 처리하지 않는다.
7. 코드 블럭 내부의 `# 제목` 후보는 heading 표면을 만들지 않는다.
8. 코드 블럭의 시작/종료 구분자를 추가하거나 제거해 heading 후보가 코드 블럭
   안팎으로 이동하면 새로고침이나 editor 재마운트 없이 heading 표면과 접기
   indicator가 즉시 갱신된다.
9. heading 표면은 Obsidian/CodeMirror 호환 class와 heading level attribute를 함께 제공한다.

## 활성/비활성 표시

1. 활성 줄 시작 heading은 접기 인디케이터와 formatting prefix를 함께 렌더링한다.
2. 비활성 줄 시작 heading은 formatting prefix를 접고 제목 텍스트만 유지한다.
3. 비활성 빈 heading은 formatting prefix를 유지한다.
4. 활성 들여쓴 heading은 접기 없이 indent와 formatting prefix를 렌더링한다.
5. 비활성 들여쓴 heading은 formatting prefix를 접고 제목만 유지한다.
6. 에디터가 focus를 잃으면 heading의 formatting prefix는 비활성 상태 기준으로
   표시된다.

## Style/theme

1. heading level별 typography, line height, spacing이 heading 단계 차이를 드러낸다.
2. light/dark theme에서 heading 표면과 source prefix가 배경과 충분히 구분된다.
3. readOnly 상태에서도 heading 표면은 편집 가능 상태와 같은 기준으로 표시된다.
4. 긴 문서에서 viewport가 바뀌어도 현재 보이는 heading 표면이 유지된다.

## 입력 동작

1. 빈 줄에서 `## 섹션 제목`을 입력하면 바로 2단계 heading 스타일이 적용된다.
2. 빈 줄에서 `# 제목`을 입력하면 공백을 유지한 채 1단계 heading이 된다.

## 선택/엔터 동작

1. heading 줄 끝에서 `Enter`를 누르면 다음 줄이 생성되고 selection이 새 줄로 이동한다.
2. heading 줄의 시각적 맨 앞에서 왼쪽 방향키를 누르면 윗줄로 이동한다.
3. 위/아래 방향키 이동은 CodeMirror 기본 커서 이동을 따르며 heading source 시작
   위치를 강제하지 않는다.
4. 윗줄 끝에서 오른쪽 방향키로 heading에 진입하면 heading source 시작으로
   이동하고 source prefix가 표시된다.
5. 마우스로 heading 텍스트를 선택한 뒤 mouseup이 발생하면 heading source prefix가
   표시된다.
6. heading source prefix가 보이는 상태에서 단순 클릭만 해도 source prefix는
   깜빡이거나 숨겨지지 않는다.
7. heading 텍스트를 드래그 선택하는 동안에는 layout shift를 막기 위해 source
   prefix 노출을 지연할 수 있고, mouseup 이후 확정된 selection이 source prefix와
   겹치면 source prefix를 표시한다.

## 접기 동작

1. 줄 시작 heading을 접으면 같은 레벨 또는 상위 레벨의 다음 heading 직전까지를 숨긴다.
2. 접힌 section은 placeholder를 표시한다.
3. fold indicator와 fold/unfold interaction은 heading level과 section boundary를 기준으로 동작한다.
4. folding 상태와 selection/source visibility가 충돌하지 않는다.
5. 하위 레벨 heading을 접으면 다음 같은 레벨 또는 상위 레벨 heading 전까지만 숨기고, 상위 section은 유지한다.
6. 빈 heading이나 들여쓴 heading은 접기 대상으로 처리하지 않는다.
7. 접힌 heading placeholder를 클릭하면 접힌 section을 펼친다.
8. 접힌 heading placeholder 끝에서 printable key 또는 IME 입력으로 문서가 바뀌면
   접힌 section을 펼치고 접힌 내용 끝에 입력한다.
9. 접힌 section의 끝에서 왼쪽 방향 이동은 접힌 heading 쪽으로 이동한다.
10. 접힌 heading은 source mode로 전환하면 원문을 표시하고, 다시 live preview로 돌아오면 기존 접힘 상태를 유지한다.
11. fold indicator와 placeholder는 editor widget의 마우스 상호작용 표면이며,
    키보드 focus target이나 `Space`/`Enter` 버튼 동작으로 노출하지 않는다.
