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
|    5 | demo에서 실제 패키지 import 연결          | ready_to_commit | `chore: 데모 앱 연결`                       | demo가 workspace package와 style.css를 소비하도록 연결             |
|    6 | live preview/source visibility 이전       | todo            | `feat: 라이브 프리뷰 소스 표시 전환 추가`   | selection/source visibility 테스트 예정                            |
|    7 | 기본 syntax 확장 이전                     | todo            | `feat: 기본 마크다운 문법 확장 추가`        | heading/emphasis/inline code/code block/quote/list                 |
|    8 | 확장 syntax 이전                          | todo            | `feat: 확장 마크다운 문법 추가`             | link/internal link/tag/hr/table/math 등                            |
|    9 | 공통 widget/helper 정리                   | todo            | `feat: 공통 위젯 헬퍼 정리`                 | source button, range, selection, DOM helper, local SVG icon helper |
|   10 | embed fallback/editor widget 이전         | todo            | `feat: 임베드 표시와 대체 표시 추가`        | parser 결과를 editor widget으로 렌더링                             |
|   11 | PDF viewer/menu 1차 구현                  | todo            | `feat: PDF 임베드 메뉴 구조 추가`           | Chakra 없이 actions 호출 테스트                                    |
|   12 | README와 통합 문서 정리                   | todo            | `docs: 사용법과 앱 통합 계획 정리`          | 사용법, styling, integration 문서                                  |
|   13 | 최종 검증과 하네스 문서 정리              | todo            | `docs: 하네스 운영 기록 정리`               | 전체 결과와 남은 한계 기록                                         |

## 현재 커밋 대기 항목

- demo 앱에서 editor package import
- demo 앱에서 editor style.css import
- demo 편집/읽기 전용/theme toggle 화면 구성
- root demo script가 editor build 후 dev server 실행하도록 변경
- root scripts가 workspace scripts를 연결하도록 정리
- parser/editor/demo package별 실행 scripts 추가

## 이번 검증

```text
yarn typecheck: pass
yarn test: pass, parser 12 tests, editor 4 tests
yarn lint: pass
yarn build: pass
yarn workspace obsidian-style-markdown-editor-demo build: pass
yarn demo: pass, served http://localhost:5173/
```

## 다음 재개 지점

현재 커밋이 완료되면 `live preview/source visibility 이전`부터 진행한다.

다음 작업에서는 selection/source visibility 기반 live preview 확장 구조를 추가한다.
