# Migration Progress

## 목적

이 문서는 `hakakorea_second_frontend`의 MarkdownEditor를 이 레포의 독립 패키지로 분리하는 긴 작업의 진행 상태를 추적한다.

하네스 문서는 마지막에 정리한다. 그 전까지는 이 문서를 매 작업 단위마다 갱신해 현재 위치, 검증 결과, 다음 작업을 확인한다.

## 상태 규칙

- `todo`: 아직 시작하지 않음
- `in_progress`: 현재 작업 중
- `ready_to_commit`: 변경과 검증이 끝나 커밋 대기
- `done`: 커밋 완료
- `blocked`: 사용자 확인 또는 외부 조건 필요

## 전체 진행표

| 순서 | 작업 단위                                 | 상태            | 커밋 메시지 후보                            | 검증/비고                                                          |
| ---: | ----------------------------------------- | --------------- | ------------------------------------------- | ------------------------------------------------------------------ |
|    1 | Yarn workspaces 모노레포 골격 구성        | done            | `chore: Yarn 워크스페이스 패키지 골격 구성` | `packages/parser`, `packages/editor`, `apps/demo` 구성             |
|    2 | parser public API와 기본 문법 parser 추가 | done            | `feat: 옵시디언 마크다운 파서 추가`         | embed/internal link/tag 순수 함수 테스트 추가                      |
|    3 | editor 공개 API와 core shell 추가         | done            | `feat: 에디터 코어 셸 추가`                 | `MarkdownEditor` 렌더/value/onChange/readOnly 테스트 추가          |
|    4 | 스타일 토대 구성                          | done            | `style: 옵시디언 스타일 변수 정리`          | `style.css`, CSS variable contract, 기본 editor CSS 추가           |
|    5 | demo에서 실제 패키지 import 연결          | done            | `chore: 데모 앱 연결`                       | demo가 workspace package와 style.css를 소비하도록 연결             |
|    6 | live preview/source visibility 이전       | done            | `feat: 라이브 프리뷰 소스 표시 전환 추가`   | selection/source visibility 테스트 추가                            |
|    7 | 기본 인라인 syntax 확장 이전              | ready_to_commit | `feat: 기본 인라인 문법 파싱과 표시 추가`   | heading/emphasis/inline code/highlight/strike                      |
|    8 | 기본 블록 syntax 확장 이전                | todo            | `feat: 기본 블록 문법 표시 추가`            | code block/quote/list                                              |
|    9 | 확장 syntax 이전                          | todo            | `feat: 확장 마크다운 문법 추가`             | link/internal link/tag/hr/table/math 등                            |
|   10 | 공통 widget/helper 정리                   | todo            | `feat: 공통 위젯 헬퍼 정리`                 | source button, range, selection, DOM helper, local SVG icon helper |
|   11 | embed fallback/editor widget 이전         | todo            | `feat: 임베드 표시와 대체 표시 추가`        | parser 결과를 editor widget으로 렌더링                             |
|   12 | PDF viewer/menu 1차 구현                  | todo            | `feat: PDF 임베드 메뉴 구조 추가`           | Chakra 없이 actions 호출 테스트                                    |
|   13 | README와 통합 문서 정리                   | todo            | `docs: 사용법과 앱 통합 계획 정리`          | 사용법, styling, integration 문서                                  |
|   14 | 최종 검증과 하네스 문서 정리              | todo            | `docs: 하네스 운영 기록 정리`               | 전체 결과와 남은 한계 기록                                         |

## 현재 커밋 대기 항목

- heading line decoration 추가
- bold/italic/bold-italic/inline code/highlight/strikethrough decoration 추가
- basic syntax range 계산을 parser 패키지로 이동
- inline code 우선순위와 overlap 회피 parser 테스트 추가
- parser 구현과 테스트를 `src/parse/<확장이름>` 구조로 정리
- MarkdownEditor core extension 조립에 basic syntax 연결
- syntax.css 추가
- editor가 parser source alias 없이 parser dist를 참조하도록 루트 검증 순서 정리

## 이번 검증

```text
yarn typecheck: pass, parser/editor build 후 dist 기준 검증
yarn test: pass, parser build 후 parser 15 tests, editor 8 tests
yarn lint: pass
yarn build: pass
source alias check: no parser source alias in tsconfig/vitest/editor output
dist/style.css: includes ose-markdown-heading/inline-code/bold/highlight/strikethrough styles
parser dist: includes findInlineSyntaxRanges/BasicMarkdownSyntaxKind
```

## 다음 재개 지점

현재 커밋이 완료되면 `기본 블록 syntax 확장 이전`부터 진행한다.

다음 작업에서는 code block, quote, list 같은 블록 단위 Markdown syntax 표시 확장을 추가한다.
