# Current Baseline

작성 시각: 2026-05-18 11:41:03 KST

## 목적

이 문서는 `obsidian-style-markdown-editor`의 현재 기준선을 커밋 없이 보존하기
위해 작성한다. 사용자는 이 기준선 문서를 다른 기능 브랜치 진행 후 채택할지
판단한다.

## Git 상태

- 현재 브랜치: `main`
- 기준선 작업 전 tracked 변경 없음
- 기준선 작업 전 untracked 문서:
  - `docs/extension-migration.md`
  - `docs/migration-work-plan.md`
  - `docs/original.css`
  - `docs/source-inventory.md`
- 이 기준선 결과도 커밋하지 않고 untracked 상태로 유지한다.

## 설치와 검증

`yarn test` 최초 실행은 install 전 상태라 아래 오류로 실패했다.

```text
Usage Error: The project in /home/codechaser/git_repositories/obsidian-style-markdown-editor/package.json doesn't seem to have been installed - running an install there might help
```

이후 `yarn install --immutable`를 실행했다. lockfile 변경이나 추가 tracked 변경은
생기지 않았다.

검증 결과:

```text
yarn test: pass
yarn typecheck: pass
yarn lint: pass
yarn build: pass
```

참고 경고:

```text
Vite: Get yarn cache dir error: spawnSync /bin/sh EPERM
Browserslist: caniuse-lite is outdated.
Vite build: chunks larger than 500 kB after minification.
```

위 경고들은 현재 검증 실패로 이어지지 않았다.

## 현재 구현 기준선

### Workspace

- 루트는 Yarn workspaces 기반이다.
- `packages/parser`, `packages/editor`, `apps/demo`가 존재한다.
- demo는 실제 소비자처럼 editor 패키지와 `style.css`를 import하는 구조다.

### Parser

현재 parser 패키지에는 아래 범위의 1차 구현과 테스트가 있다.

- basic syntax parser
- block syntax parser
  - code block
  - quote
  - ordered/unordered list
  - task list는 일반 list range에서 제외
- extended syntax parser
  - external link
  - wiki internal link
  - markdown internal link
  - tag
  - horizontal rule
  - inline math
  - block math
- embed parser
- internal link parser
- tag parser

`yarn test` 기준 parser 테스트:

```text
Test Files: 6 passed
Tests: 23 passed
```

### Editor

현재 editor 패키지에는 아래 범위의 1차 구현과 테스트가 있다.

- `MarkdownEditor` core shell
- value/onChange/readOnly 처리
- CodeMirror 기반 markdown 편집
- live preview source visibility
- basic syntax 표시
  - heading
  - bold
  - italic
  - bold italic
  - inline code
  - highlight
  - strikethrough
- block syntax 표시
  - code block line decoration
  - quote line/marker decoration
  - ordered/unordered list line/marker decoration
- extended syntax 표시
  - external link mark
  - internal link mark
  - tag mark
  - horizontal rule line decoration
  - inline/block math 1차 decoration
- embed widget
  - resolver 기반 image 표시
  - missing attachment fallback
  - source button
  - PDF viewer shell
  - PDF menu action 일부
- 공통 helper/widget
  - range helper
  - source button widget

`yarn test` 기준 editor 테스트:

```text
Test Files: 5 passed
Tests: 19 passed
```

## 문서 상태 대조

### 삭제 전 `docs/migration-progress.md`

당시 tracked 문서였던 `docs/migration-progress.md`는 현재 코드보다 오래된 상태를
가리켰다. 이후 진행 기준은 `docs/plan.md`로 통합한다.

현재 문서상 차이:

- 7번 기본 인라인 syntax는 `ready_to_commit`로 남아 있다.
- 8번 기본 블록 syntax는 `todo`로 남아 있다.
- 9번 확장 syntax는 `todo`로 남아 있다.
- 10번 공통 widget/helper는 `todo`로 남아 있다.
- 11번 embed fallback/editor widget은 `todo`로 남아 있다.
- 12번 PDF viewer/menu 1차 구현은 `todo`로 남아 있다.

현재 코드 기준으로는 위 항목들이 모두 최소 1차 구현 또는 bootstrap 수준에
도달했다. 단, 원본 동작과 스타일의 상세 동등성은 아직 보장하지 않는다.

### `.harness/scenarios/editor/index.md`

tracked 하네스 문서는 현재 코드 상태와 더 가깝다.

현재 문서상 상태:

- core editor: `bootstrap`
- live preview source visibility: `bootstrap`
- basic inline syntax: `bootstrap`
- basic block syntax: `bootstrap`
- extended syntax: `bootstrap`
- widget/helper: `bootstrap`
- embed: `needs-review`
- table/task list/callout/comment/frontmatter/footnote/mermaid/indentation:
  `deferred`

이 상태는 현재 기준선으로 유지해도 된다. 다만 task list는 parser에서 일반 list와
분리되어 있고 editor 표시 구현은 아직 deferred로 보는 것이 안전하다.

## 확장별 현재 판정

| 확장                   | 현재 판정    | 비고                                                      |
| ---------------------- | ------------ | --------------------------------------------------------- |
| heading                | bootstrap    | basic syntax decoration 있음                              |
| bold                   | bootstrap    | basic syntax decoration 있음                              |
| italic                 | bootstrap    | basic syntax decoration 있음                              |
| bold italic            | bootstrap    | basic syntax decoration 있음                              |
| inline code            | bootstrap    | basic syntax decoration 있음                              |
| highlight              | bootstrap    | basic syntax decoration 있음                              |
| strikethrough          | bootstrap    | basic syntax decoration 있음                              |
| code block             | bootstrap    | parser와 line decoration 있음                             |
| quote                  | bootstrap    | parser와 line/marker decoration 있음                      |
| ordered/unordered list | bootstrap    | parser와 line/marker decoration 있음                      |
| task list              | deferred     | 일반 list에서 제외되며 checkbox widget은 별도 필요        |
| escape                 | deferred     | 원본 확장 대조와 표시 구현 필요                           |
| external link          | bootstrap    | mark decoration 있음, 원본 widget 동등성은 후속 검증 필요 |
| internal link          | bootstrap    | parser/mark 있음, host resolver 동작은 후속 검증 필요     |
| tag                    | bootstrap    | parser/mark 있음                                          |
| horizontal rule        | bootstrap    | parser/line decoration 있음                               |
| footnote               | deferred     | 원본 확장 대조와 구현 필요                                |
| frontmatter            | deferred     | 원본 parser/표시 이식 필요                                |
| callout                | deferred     | 원본/Obsidian 스타일 대조 필요                            |
| comment                | deferred     | 숨김/표시 기준 구현 필요                                  |
| inline math            | bootstrap    | 1차 mark decoration 있음                                  |
| block math             | bootstrap    | 1차 line decoration 있음                                  |
| mermaid                | deferred     | 렌더 정책 또는 placeholder 정책 필요                      |
| indentation            | deferred     | indent guide widget 필요                                  |
| table                  | deferred     | model/widget/context menu 필요                            |
| image embed            | bootstrap    | resolver 기반 image widget 있음                           |
| file/note embed        | needs-review | parser/widget 동작 대조 필요                              |
| PDF embed              | needs-review | PDF shell/menu 있음, 원본 동등성 후속 검증 필요           |

## 기준선 결정

현재 레포는 “부트스트랩 완료 후 확장별 상세 동등성 검증으로 넘어갈 수 있는
상태”로 본다.

다음 브랜치부터는 아래 원칙을 적용한다.

1. `docs/plan.md`와 `.harness/scenarios/editor/index.md`를 함께 보고 현재 기준선을
   판단한다.
2. 모든 확장은 원본 동작, 원본 스타일, light/dark, source visibility,
   selection/caret 원문 노출, readOnly, fallback/error 상태를 검토한다.
3. `embed/PDF`만 별도 기준으로 보지 않고 모든 확장에 동일한 품질 기준을 적용한다.
4. 상세 동등성은 기능군 브랜치에서 parser/editor/style/test/demo를 함께 닫는다.

## 다음 권장 작업

다음 작업은 `migration/block-syntax` 또는 그에 해당하는 기능군 브랜치에서 진행한다.

우선순위:

1. code block, quote, ordered/unordered list의 원본 동작/스타일 대조
2. task list checkbox widget과 source visibility 구현
3. indentation guide 구현 여부 판단
4. block syntax demo 샘플 보강
5. block syntax 관련 하네스 시나리오 상태 갱신

## 나중에 채택할 수 있는 문서 반영 후보

사용자가 이 기준선을 채택하기로 결정하면 아래 tracked 문서를 갱신할 수 있다.

- `docs/plan.md`
  - 확장별 우선순위와 재개 기준을 최신 상태로 유지
  - 현재 검증 결과와 다음 재개 지점을 기능 브랜치 단위로 정리
- `.harness/scenarios/editor/index.md`
  - task list와 embed/PDF의 `needs-review` 경계를 더 명확히 표시
  - 확장별 상세 동등성 검증은 후속 기능 브랜치의 책임으로 명시
