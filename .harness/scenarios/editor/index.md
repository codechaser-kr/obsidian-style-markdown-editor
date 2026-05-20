# Editor Scenario Index

## 목적

이 디렉터리는 현재 레포의 parser/editor 패키지가 제공해야 하는 MarkdownEditor
확장별 사용자 시나리오를 정리한다. 시나리오는 구현 전에 기대 동작을 고정하고,
구현 후 테스트와 데모 확인 기준으로 사용한다.

## 확장별 검토 태그

- `bootstrap`: 부트스트랩 브랜치에서 1차 실행 가능한 구조가 있다.
- `deferred`: 후속 기능 단위에서 구현하거나 보강한다.
- `app-bound`: 호스트 앱 기능을 action 또는 resolver로 주입해야 한다.
- `needs-review`: 현재 구현과 시나리오의 차이를 다시 확인해야 한다.

## 공통 검토 기준

모든 확장은 특정 구현 방식이나 위젯 사용 여부와 무관하게 같은 기준으로 검토한다.

- 기존 사용자 경험과 MarkdownEditor public contract를 기준으로 삼는다.
- 시각 스타일, Obsidian 스타일, light/dark theme 대응을 함께 확인한다.
- Ark UI/Tailwind 적용 여부와 무관하게 최종 사용자 표면, focus 이동, keyboard
  navigation, hover/active/disabled 상태가 시나리오를 만족하는지 확인한다.
- source visibility, selection/caret 시 Markdown source 노출, readOnly 상태를
  확인한다.
- resolver 실패, action 미제공, 깨진 문법, missing 상태 같은 fallback/error UX를
  확인한다.
- 호스트 앱 의존성은 editor 패키지 내부 import가 아니라 public prop, action,
  resolver, CSS variable contract로 분리한다.

## 확장 목록

| 확장            | 시나리오                      | 검토 태그                   |
| --------------- | ----------------------------- | --------------------------- |
| bold            | `extensions/bold.md`          | `bootstrap`                 |
| callout         | `extensions/callout.md`       | `deferred`                  |
| code block      | `extensions/code-block.md`    | `bootstrap`                 |
| comment         | `extensions/comment.md`       | `deferred`                  |
| embed           | `extensions/embed.md`         | `needs-review`, `app-bound` |
| escape          | `extensions/escape.md`        | `deferred`                  |
| external link   | `extensions/external-link.md` | `bootstrap`                 |
| footnote        | `extensions/footnote.md`      | `deferred`                  |
| frontmatter     | `extensions/frontmatter.md`   | `deferred`                  |
| heading         | `extensions/heading.md`       | `bootstrap`                 |
| highlight       | `extensions/highlight.md`     | `bootstrap`                 |
| horizontal rule | `extensions/hr.md`            | `bootstrap`                 |
| image           | `extensions/image.md`         | `bootstrap`, `app-bound`    |
| indentation     | `extensions/indentation.md`   | `deferred`                  |
| inline code     | `extensions/inline-code.md`   | `bootstrap`                 |
| internal link   | `extensions/internal-link.md` | `bootstrap`, `app-bound`    |
| italic          | `extensions/italic.md`        | `bootstrap`                 |
| list            | `extensions/list.md`          | `bootstrap`                 |
| math            | `extensions/math.md`          | `bootstrap`                 |
| mermaid         | `extensions/mermaid.md`       | `deferred`                  |
| quote           | `extensions/quote.md`         | `bootstrap`                 |
| strikethrough   | `extensions/strikethrough.md` | `bootstrap`                 |
| table           | `extensions/table.md`         | `deferred`, `needs-review`  |
| tag             | `extensions/tag.md`           | `bootstrap`                 |
| task list       | `extensions/task-list.md`     | `deferred`                  |

## 구현 기준

1. parser 패키지는 source range와 syntax kind를 안정적으로 제공한다.
2. editor 패키지는 parser 결과를 decoration/widget/source visibility 입력으로 사용한다.
3. source mode에서는 Markdown source를 유지하고, live preview에서는 비활성 문법 표면을 렌더링한다.
4. selection 또는 caret이 source range와 겹치면 해당 문법은 Markdown source를 보여준다.
5. app-bound 기능은 editor 내부에서 호스트 앱 모듈을 import하지 않고 action 또는 resolver로 연결한다.
6. resolver 실패, action optionality, package boundary는 현재 레포의 테스트로 고정한다.
7. 각 시나리오는 현재 구현 여부와 무관하게 최종 MarkdownEditor가 제공해야 하는
   사용자 동작, 스타일, light/dark, 접근성, fallback 기준을 기술한다.
8. Ark UI는 상호작용 primitive가 필요한 표면에 한정하고, Markdown 문법 표면은
   parser 결과, CodeMirror decoration/widget, CSS variable contract를 우선한다.

## 기준선 문서

코드 기준선이 필요할 때는 `docs/baseline-current-state.md`를 별도 참고한다.
이 인덱스는 구현 상태 추적이 아니라 MarkdownEditor 시나리오 탐색과 검토 기준을
정리한다.

## 시나리오 점검 절차

1. 변경하려는 확장 시나리오를 먼저 읽는다.
2. 시나리오에 빠진 사용자 결과나 실패 상태가 있으면 구현 전에 보강한다.
3. parser/editor/style/test 중 영향을 받는 범위를 나눈다.
4. 구현 후 현재 레포의 테스트와 demo 확인 경로가 시나리오를 만족하는지 판단한다.
5. 의도된 보류와 미구현 차이를 구분해 최신 세션 요약에 남긴다.
