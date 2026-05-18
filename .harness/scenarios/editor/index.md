# Editor Scenario Index

## 목적

이 디렉터리는 현재 레포의 parser/editor 패키지가 제공해야 하는 MarkdownEditor
확장별 사용자 시나리오를 정리한다. 시나리오는 구현 전에 기대 동작을 고정하고,
구현 후 테스트와 데모 확인 기준으로 사용한다.

## 시나리오 상태

- `bootstrap`: 부트스트랩 브랜치에서 1차 실행 가능한 구조가 있다.
- `deferred`: 후속 기능 단위에서 구현하거나 보강한다.
- `app-bound`: 호스트 앱 기능을 action 또는 resolver로 주입해야 한다.
- `needs-review`: 현재 구현과 시나리오의 차이를 다시 확인해야 한다.

## 확장 목록

| 확장            | 시나리오                      | 상태                       |
| --------------- | ----------------------------- | -------------------------- |
| bold            | `extensions/bold.md`          | `bootstrap`                |
| callout         | `extensions/callout.md`       | `deferred`                 |
| code block      | `extensions/code-block.md`    | `bootstrap`                |
| comment         | `extensions/comment.md`       | `deferred`                 |
| embed           | `extensions/embed.md`         | `bootstrap`, `app-bound`   |
| escape          | `extensions/escape.md`        | `deferred`                 |
| external link   | `extensions/external-link.md` | `bootstrap`                |
| footnote        | `extensions/footnote.md`      | `deferred`                 |
| frontmatter     | `extensions/frontmatter.md`   | `deferred`                 |
| heading         | `extensions/heading.md`       | `bootstrap`                |
| highlight       | `extensions/highlight.md`     | `bootstrap`                |
| horizontal rule | `extensions/hr.md`            | `bootstrap`                |
| image           | `extensions/image.md`         | `deferred`, `app-bound`    |
| indentation     | `extensions/indentation.md`   | `deferred`                 |
| inline code     | `extensions/inline-code.md`   | `bootstrap`                |
| internal link   | `extensions/internal-link.md` | `bootstrap`, `app-bound`   |
| italic          | `extensions/italic.md`        | `bootstrap`                |
| list            | `extensions/list.md`          | `bootstrap`                |
| math            | `extensions/math.md`          | `bootstrap`                |
| mermaid         | `extensions/mermaid.md`       | `deferred`                 |
| quote           | `extensions/quote.md`         | `bootstrap`                |
| strikethrough   | `extensions/strikethrough.md` | `bootstrap`                |
| table           | `extensions/table.md`         | `deferred`, `needs-review` |
| tag             | `extensions/tag.md`           | `bootstrap`                |
| task list       | `extensions/task-list.md`     | `deferred`                 |

## 구현 기준

1. parser 패키지는 source range와 syntax kind를 안정적으로 제공한다.
2. editor 패키지는 parser 결과를 decoration/widget/source visibility 입력으로 사용한다.
3. source mode에서는 원문을 유지하고, live preview에서는 비활성 문법 표면을 렌더링한다.
4. selection 또는 caret이 source range와 겹치면 해당 문법은 원문을 보여준다.
5. app-bound 기능은 editor 내부에서 호스트 앱 모듈을 import하지 않고 action 또는 resolver로 연결한다.
6. resolver 실패, action optionality, package boundary는 현재 레포의 테스트로 고정한다.

## 현재 구현 반영 상태

| 영역                                                                     | 현재 상태      | 비고                                                          |
| ------------------------------------------------------------------------ | -------------- | ------------------------------------------------------------- |
| core editor                                                              | `bootstrap`    | value/onChange/readOnly와 기본 CodeMirror shell 구현          |
| live preview source visibility                                           | `bootstrap`    | selection/source range 기본 동작 구현                         |
| basic inline syntax                                                      | `bootstrap`    | bold/italic/strike/highlight/inline code 1차 표시 구현        |
| basic block syntax                                                       | `bootstrap`    | heading/code block/quote/list 1차 표시 구현                   |
| extended syntax                                                          | `bootstrap`    | external/internal link, tag, hr, math 1차 표시 구현           |
| widget/helper                                                            | `bootstrap`    | range helper와 source button widget 구현                      |
| embed                                                                    | `needs-review` | resolver 기반 widget, missing fallback, PDF viewer shell 구현 |
| table/task list/callout/comment/frontmatter/footnote/mermaid/indentation | `deferred`     | 시나리오 있음, 구현/대조 점검 필요                            |

## 시나리오 점검 절차

1. 변경하려는 확장 시나리오를 먼저 읽는다.
2. 시나리오에 빠진 사용자 결과나 실패 상태가 있으면 구현 전에 보강한다.
3. parser/editor/style/test 중 영향을 받는 범위를 나눈다.
4. 구현 후 현재 레포의 테스트와 demo 확인 경로가 시나리오를 만족하는지 판단한다.
5. 의도된 보류와 미구현 차이를 구분해 최신 세션 요약에 남긴다.
