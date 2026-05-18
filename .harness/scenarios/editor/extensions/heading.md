# Heading extension scenarios

## 목적

- `MarkdownEditor`의 heading 확장이 WYSIWYG 문맥과 입력 상호작용에서 기대한 동작을 유지하는지 검증한다.

## 렌더링 장식

1. 줄 시작 `# 제목`은 `cm-header-1` 스타일 토큰으로 렌더링된다.
2. 줄 시작 `## 부제목`은 `cm-header-2` 스타일 토큰으로 렌더링된다.
3. 줄 시작 `###### 가장 작은 헤딩`은 `cm-header-6` 스타일 토큰으로 렌더링된다.
4. 줄 시작 `####### 일곱 개 샵`은 heading으로 처리하지 않고 일반 텍스트로 유지한다.
5. `   ## 세 칸 들여쓰기 헤딩`은 세 칸 들여쓰기까지 heading 문법을 유지한다.
6. `    ## 네 칸 들여쓰기 텍스트`는 네 칸 들여쓰기 문맥이므로 heading으로 처리하지 않는다.

## 활성/비활성 표시

1. 활성 줄 시작 heading은 접기 인디케이터와 formatting prefix를 함께 렌더링한다.
2. 비활성 줄 시작 heading은 formatting prefix를 접고 제목 텍스트만 유지한다.
3. 비활성 빈 heading은 formatting prefix를 유지한다.
4. 활성 들여쓴 heading은 접기 없이 indent와 formatting prefix를 렌더링한다.
5. 비활성 들여쓴 heading은 formatting prefix를 접고 제목만 유지한다.

## 접기 동작

1. 줄 시작 heading을 접으면 같은 레벨 다음 heading 직전까지를 숨기고 placeholder를 표시한다.

## 입력 동작

1. 빈 줄에서 `## 섹션 제목`을 입력하면 바로 2단계 heading 스타일이 적용된다.
2. 빈 줄에서 `# 제목`을 입력하면 공백을 유지한 채 1단계 heading이 된다.

## 선택/엔터 동작

1. heading 줄 끝에서 `Enter`를 누르면 다음 줄이 생성되고 selection이 새 줄로 이동한다.
