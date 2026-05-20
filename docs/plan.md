# MarkdownEditor 분리/재통합 전체 계획

## 최종 목표

`hakakorea_second_frontend`에서 개발된 `MarkdownEditor`를
`obsidian-style-markdown-editor` 레포의 독립 패키지로 분리하고, 이후 원본 레포가
이 패키지를 import해서 사용하도록 전환한다.

분리 전후의 기능과 사용자 경험은 일치해야 한다. 또한 Chakra UI 기반 구현의
한계를 해결하기 위해, 분리된 패키지는 Ark UI/Tailwind 방식의 UI 구조와 CSS
variable 기반 theme contract를 사용한다.

원본은 다크모드만 구현되어 있지만, 이 레포에서는 라이트모드와 다크모드를 모두
고려한다. 필요하면 `docs/original.css`를 참고해 Obsidian 스타일과 기존 UX에 맞게
보정한다.

## 공통 원칙

- 모든 확장은 원본 동작과 스타일을 기준으로 이식한다.
- `embed`/`PDF`만 특별하게 관리하지 않고, 모든 확장에 동일한 품질 기준을 적용한다.
- 각 확장은 parser, editor decoration/widget, source visibility, style, test, demo
  확인 경로를 같은 기능 단위로 닫는다.
- Chakra UI, 원본 앱 store/router/file system, 원본 theme 모듈을 editor 패키지
  내부에서 직접 import하지 않는다.
- Ark UI는 메뉴, 팝오버, 툴팁, 체크박스처럼 접근성과 상호작용 상태가 필요한
  headless primitive에 사용한다. CodeMirror decoration/widget 내부의 단순 표면은
  불필요하게 React primitive로 감싸지 않고 DOM/CSS contract를 우선한다.
- 현재 bootstrap 과정에서 들어온 Radix 계열 의존성은 장기 계약으로 보지 않는다.
  후속 UI 전환 브랜치에서 Ark UI로 교체하거나, primitive가 불필요한 표면은
  DOM/CSS로 낮춘 뒤 제거한다.
- Tailwind는 패키지 내부 UI class 구성과 빌드된 `style.css` 생성을 맡고, 호스트
  앱 theme와 맞물리는 값은 CSS variable contract로 노출한다.
- public CSS variable contract는 Obsidian 호환 변수와 body 또는 wrapper의
  `theme-light`/`theme-dark` class를 우선한다. `--markdown-editor-*` 변수는
  대응되는 Obsidian 변수가 없거나 기존 소비자 호환을 유지해야 하는 경우에만
  보조적으로 사용한다.
- 파일 열기, 경로 복사, PDF 동작, internal link 처리, embed URL/PDF data resolve
  등은 `actions` 또는 resolver prop으로 주입한다.
- 패키지 스타일은 `style.css` entry와 CSS variable contract로 제공한다.
- light/dark theme는 모든 확장에서 함께 검토한다.
- 사용자용 README에는 설치, 사용법, 스타일 적용처럼 소비자가 바로 보는 정보만
  둔다.
- 개발 규칙, 테스트 지침, 마이그레이션 기록, 하네스 시나리오는 `docs`와
  `.harness`에 둔다.
- 계획에 없는 작업은 임의로 추가하지 않는다.
- 기능 단위로 변경을 나누고, 커밋 준비가 되면 작업을 멈춘 뒤 커밋 메시지를
  제안한다.

## 확장별 공통 체크리스트

| 항목              | 확인 내용                                                                     |
| ----------------- | ----------------------------------------------------------------------------- |
| 원본 동작         | 원본에서 사용자가 보는 결과, 편집 UX, selection/caret 시 Markdown source 표시 |
| 원본 스타일       | 색상, spacing, typography, hover/focus, widget 형태                           |
| 현재 구현         | parser/editor/style/test/demo 상태                                            |
| 차이              | 원본 대비 누락, 다르게 보이는 부분, light mode 미지원 부분                    |
| 앱 의존성         | store, router, file system, Chakra, 원본 theme import 여부                    |
| 분리 방식         | actions, resolver, public prop, CSS variable로 전환할 내용                    |
| UI primitive      | Ark UI가 필요한 상호작용인지, 단순 DOM/CSS 표면으로 충분한지                  |
| Tailwind/CSS      | Tailwind class, component CSS, CSS variable contract의 책임 경계              |
| source visibility | live preview에서 숨김/표시 기준, selection 겹침 시 Markdown source 노출       |
| readOnly          | readOnly에서 표시와 상호작용이 적절한지                                       |
| fallback/error    | resolver 실패, action 없음, 깨진 문법, missing attachment 처리                |
| 테스트            | parser 단위, editor DOM, 사용자 흐름, fallback 케이스                         |
| 데모              | light/dark, readOnly, 긴 문서, 실패 상태 샘플                                 |

## 확장 이식 완료 기준

확장별 완전 이식은 마지막 보정 브랜치에서 한꺼번에 처리하지 않는다. 기반 정리
브랜치가 이미 일부 parser/editor 표면을 추가했더라도, 최종 동등성 판단은 별도의
확장별 parity 브랜치에서 다시 진행한다.

각 확장 브랜치에서 완료해야 하는 범위:

- parser range와 edge case
- editor decoration/widget 표시
- source visibility와 selection/caret 시 Markdown source 복구
- readOnly 동작
- light/dark style
- resolver/action/fallback이 필요한 경우의 host boundary
- parser/editor/user flow 테스트
- demo 또는 하네스 시나리오 확인 경로

기반 브랜치에서 먼저 머지할 수 있는 범위:

- 공유 exclusion/context helper
- parser range의 초안
- editor decoration의 최소 표면
- CSS variable contract와 light/dark token의 초기값
- 이후 확장 브랜치에서 재검증할 회귀 테스트

기반 브랜치는 확장 이식 완료를 선언하지 않는다. 기반 브랜치에 포함된 확장도 후속
확장별 parity 브랜치에서 원본 동작, 스타일, source visibility, readOnly, fallback,
demo/하네스 확인을 다시 닫는다.

`feature/theme-and-visual-parity`는 확장을 새로 이식하는 catch-up 단계가 아니다. 이
단계는 이미 각 확장 브랜치에서 이식된 결과를 전체 조합으로 다시 확인하고,
light/dark 시각 보정, CSS variable contract, Ark UI/Tailwind 경계, 회귀 테스트를
최종 정리하는 단계다.

## 우선순위 판단

확장 순서는 화면에 보이는 문법 종류가 아니라 확장 간 의존성과 검증 가능성을
기준으로 잡는다.

- code block은 다른 확장을 차단해야 하므로 UI 완성은 뒤로 미룬다.
- 단, code block 내부 exclusion을 판단하는 공통 range/helper는 초기에 둔다.
- 다른 확장의 동작을 전제로 검증해야 하는 항목은 후순위로 둔다.
- task list, indentation, table, embed처럼 상태 또는 host boundary가 있는 확장은
  독립 브랜치로 다룬다.
- `feature/markdown-syntax-foundation` 이후의 모든 확장 브랜치는 같은 exclusion helper를
  적용한다. 각 브랜치에서 helper 자체를 다시 설계하지 않는다.
- markdown source visibility는 이미 bootstrap 기준선에 있으므로, 별도 브랜치보다
  각 확장 브랜치에서 필요한 active source 동작을 함께 검증한다.
- widget source와 icon helper는 먼저 필요한 기능 브랜치에서 지역적으로 정리한다.
  여러 확장에 동시에 영향을 주는 수준이면 별도 shared helper 브랜치로 분리한다.

## code block 처리 원칙

code block은 두 단계로 나눈다.

### 1. context guard 단계

- fenced code range를 parser/helper로 안정화한다.
- 다른 확장이 code block 내부를 렌더링하지 않도록 공유 기준을 제공한다.
- code block 자체 UI는 최소 상태로 둔다.

### 2. UI 완성 단계

- 주요 inline/block/embed/table 확장이 들어온 뒤 code block UI를 완성한다.
- fence 숨김, language flair, copy affordance, boundary surface를 구현한다.
- 최종 검증에서 모든 확장이 code block 내부에서 차단되는지 확인한다.

## 확장 인벤토리

이 표는 확장별 소유권, 재계산 전략, 앱 의존성 제거 방향을 한곳에서 확인하기 위한
기준이다. 실제 작업 순서는 아래 브랜치 전략을 따른다.

| 확장                | 원본 경로                                            | 분류              | 상태 소유권           | 재계산 전략         | 앱 의존성 처리                               | 비고                              |
| ------------------- | ---------------------------------------------------- | ----------------- | --------------------- | ------------------- | -------------------------------------------- | --------------------------------- |
| markdown source     | `extensions/markdownSource.ts`                       | live-preview      | editor state          | visible ranges      | 없음                                         | source hide/show 기준 확장        |
| escape              | `extensions/escape/*`                                | syntax            | extension local       | visible ranges      | 없음                                         | inline syntax와 함께 정리         |
| inline code         | `extensions/inlineCode/*`                            | syntax/widget     | extension local       | visible ranges      | 없음                                         | widget/range/render 분리          |
| emphasis            | `extensions/emphasis/*`                              | syntax/widget     | extension local       | visible ranges      | 없음                                         | bold/italic/strike/highlight 결합 |
| heading             | `extensions/heading/*`                               | syntax/widget     | extension local       | visible ranges      | 없음                                         | heading line surface              |
| external link       | `extensions/externalLink/*`                          | syntax/widget     | extension local       | visible ranges      | 테스트 앱 의존 제거                          | token/label/empty widget          |
| internal link       | `extensions/internalLink/index.ts`                   | syntax/embed-like | host resolver         | visible ranges      | store 조회를 resolver로 전환                 | app-bound                         |
| tag                 | `extensions/tag.ts`                                  | syntax            | extension local       | visible ranges      | 테스트 앱 의존 제거                          | tag token 표시                    |
| footnote            | `extensions/footnote.ts`                             | syntax            | extension local       | visible ranges      | 없음                                         | link/token 브랜치에서 정리        |
| quote               | `extensions/quote/*`                                 | syntax/widget     | extension local       | visible ranges      | 없음                                         | quote marker/widget               |
| list                | `extensions/list/*`                                  | syntax/widget     | extension local       | visible ranges      | `EditorModeType` 제거                        | task list에 양보 필요             |
| task list           | `extensions/taskList/*`                              | syntax/widget     | extension local       | visible ranges      | 테스트 앱 의존 제거                          | checkbox widget과 toggle          |
| hr                  | `extensions/hr/index.ts`                             | syntax            | extension local       | visible ranges      | 테스트 앱 의존 제거                          | horizontal rule                   |
| frontmatter         | `extensions/frontmatter.ts`, `parser/frontmatter.ts` | syntax/helper     | extension local       | changed doc lines   | 테스트 앱 의존 제거                          | parser 독립 이전 가능             |
| callout             | `extensions/callout.ts`                              | syntax            | extension local       | parser tree 보조    | 없음                                         | Obsidian callout                  |
| comment             | `extensions/comment.ts`                              | syntax            | extension local       | visible ranges      | 없음                                         | comment hiding                    |
| math                | `extensions/math.ts`                                 | syntax            | extension local       | visible ranges      | 테스트 앱 의존 제거                          | KaTeX/렌더 정책 확인              |
| mermaid             | `extensions/mermaid.ts`                              | syntax/widget     | extension local       | visible ranges      | 테스트 앱 의존 제거                          | 1차 placeholder 가능              |
| image embed         | `extensions/image/*`                                 | embed/widget      | host resolver         | visible ranges      | file system/store를 `resolveEmbedUrl`로 전환 | app-bound                         |
| file/note/pdf embed | `extensions/embed/*`                                 | embed/widget      | host resolver/actions | visible ranges      | file system/store/Chakra/PdfViewer 제거      | PDF는 Chakra 제거                 |
| table               | `extensions/table/*`                                 | structure/widget  | extension local       | metadata cache      | 테스트 앱 의존 제거                          | model/context menu/selection 포함 |
| indentation         | `extensions/indentation/*`                           | structure/widget  | editor state          | metadata cache 후보 | 테스트 앱 의존 제거                          | fold state와 조합 테스트 필요     |
| code block guard    | `extensions/codeBlock/index.ts`                      | syntax/helper     | extension local       | visible ranges      | 없음                                         | exclusion helper는 선행           |
| code block UI       | `extensions/codeBlock/index.ts`                      | syntax/widget     | extension local       | visible ranges      | 없음                                         | UI 완성은 후순위                  |
| widget source       | `extensions/widgetSource/index.ts`                   | widget/helper     | widget local          | active selection    | 없음                                         | embed와 syntax widget 공용        |
| icon helpers        | `extensions/icon/*`                                  | helper/widget     | package local         | 없음                | theme/app icon 의존 제거                     | lucide/local DOM icon으로 대체    |

## 재계산 전략

- `visible ranges`: 화면 표시 책임만 갖고 viewport 중심으로 decoration을 만든다.
- `metadata cache`: table처럼 구조 상태가 필요한 확장에 우선 사용한다.
- `metadata cache 후보`: indentation fold처럼 구조 상태가 필요할 가능성이 높은
  확장은 구현 전 실제 상태 모델을 확인한 뒤 확정한다.
- `parser tree 보조`: 문법 경계 판별이 필요한 경우에만 `syntaxTree`를 사용한다.
- `changed doc lines`: frontmatter처럼 변경 줄 주변만 다시 계산할 수 있는 확장에
  사용한다.
- `active selection`: source marker 복구, widget source 표시처럼 selection 상태와
  직접 연결된 표면에 사용한다.
- `host resolver/actions`: 파일 존재, URL, PDF 데이터, 열기/복사 동작은 앱에서
  주입한다.

## 테스트 이전 기준

- 원본 앱 `RenderWithTest`, Redux store, `EditorModeType` 의존 테스트는 패키지
  전용 render helper와 공개 prop으로 재작성한다.
- DOM class/data attribute 계약은 사용자가 보는 결과와 public surface에 필요한
  범위만 고정한다.
- parser/helper는 UI보다 먼저 단위 테스트를 만든다.
- app-bound 확장은 resolver 성공, resolver 실패, action 미제공 상태를 함께
  검증한다.
- PDF menu는 실제 PDF 렌더보다 actions 호출과 disabled 상태를 먼저 검증한다.
- code block 내부 exclusion은 `feature/markdown-syntax-foundation`부터 최종 code
  block UI 브랜치까지 계속 회귀 테스트로 유지한다.

## 권장 브랜치 전략

전체 작업을 하나의 장기 브랜치로 진행하지 않는다. 기능군 단위 브랜치 또는 순차
PR 방식으로 진행한다. 각 브랜치는 독립적으로 검증 가능해야 하며, 다음 세션에서
이어받을 수 있도록 관련 문서와 하네스 상태를 갱신한다.

### 1. `feature/sync-status-and-baseline`

목적: 현재 레포의 기준선을 고정한다.

작업:

- 현재 구현 상태와 `docs/plan.md`, `.harness/scenarios/editor/index.md`를 대조한다.
- `.harness/scenarios/editor/index.md`의 상태와 실제 구현 상태 불일치를 정리한다.
- 현재 검증 결과와 남은 bootstrap/needs-review/deferred 범위를 기록한다.
- 이후 브랜치들이 사용할 원본 대조 기준을 확정한다.

검증:

- `yarn build`
- `yarn typecheck`
- `yarn test`
- `yarn lint`

커밋 후보:

- `docs: 마크다운 에디터 이전 기준 정리`

### 2. `feature/markdown-syntax-foundation`

목적: 현재까지 진행된 parser/editor 기반 작업을 머지 가능한 기준선으로 정리한다.

이 브랜치는 확장별 최종 동등성 완료를 선언하지 않는다. 여기서 추가된 확장 표면은
후속 확장별 parity 브랜치에서 원본과 다시 대조한다.

범위:

- parser/editor 공통 exclusion/context helper
- code block/inline code 내부 확장 차단의 회귀 기준
- heading, inline formatting, inline code, link/tag/footnote 등 parser range와
  editor decoration의 초기 기반
- source visibility helper 정리
- CSS variable contract와 light/dark token 초기 정리

작업:

- 현재 구현을 머지 가능한 foundation으로 정리한다.
- 과도하게 넓어진 브랜치 범위를 문서에 명확히 표시한다.
- 확장별 최종 parity는 후속 브랜치에서 다시 진행한다는 기준을 고정한다.
- demo 문서 샘플은 확장별 브랜치에서 필요할 때 추가한다.

검증:

- `yarn build`
- `yarn typecheck`
- `yarn test`
- `yarn lint`

커밋 후보:

- `feat: 마크다운 문법 기반 정리`

### 3. `feature/heading-parity`

목적: heading 확장을 원본 사용자 경험 기준으로 닫는다.

범위:

- ATX heading marker
- heading level 1~6 판별
- 세 칸 이하 들여쓰기 heading 허용과 네 칸 이상 들여쓰기 제외
- heading line surface
- active source 복구
- code block 내부 heading 후보 제외
- light/dark heading style
- readOnly와 긴 문서 viewport 회귀 확인

제외 범위:

- heading section folding
- fold indicator
- fold/unfold interaction
- folded placeholder
- folding 상태와 selection/source visibility 정합성
- outline/sidebar 연동

작업:

- `#` marker 숨김/복구와 selection/caret 동작을 원본과 대조한다.
- heading level별 typography, line height, spacing을 확인한다.
- code block 내부 heading 후보가 렌더링되지 않는지 확인한다.
- readOnly와 긴 문서 viewport에서 표시가 유지되는지 확인한다.
- heading folding은 indentation folding과 별개의 heading section 기반 동작으로
  시나리오에는 유지하되, 이 브랜치에서는 후속 기능 단위로 분리한다.

검증:

- parser 테스트
- editor DOM 테스트
- active source 테스트
- code block 내부 제외 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 헤딩 문법 표시 정리`

### 4. `feature/emphasis-parity`

목적: emphasis 계열 inline formatting을 원본 사용자 경험 기준으로 닫는다.

범위:

- bold
- italic
- bold italic
- highlight
- strikethrough
- escape

작업:

- marker 숨김/복구와 selection/caret active source를 대조한다.
- 중첩/overlap 우선순위를 원본 기준으로 확인한다.
- escape된 문법은 표시 class와 source 숨김을 적용하지 않는다.
- inline code/code block 내부에서는 렌더링하지 않는다.
- light/dark style을 확인한다.

검증:

- parser 테스트
- editor DOM 테스트
- active source 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 강조 문법 표시 정리`

### 5. `feature/inline-code-parity`

목적: inline code 확장을 원본 사용자 경험 기준으로 닫는다.

범위:

- inline code delimiter
- inline code surface
- inline code 내부 다른 inline syntax 차단

작업:

- backtick delimiter 숨김/복구와 active source 동작을 검증한다.
- inline code 내부 bold/link/tag/footnote 후보가 렌더링되지 않는지 확인한다.
- code style의 light/dark 배경, border, foreground를 대조한다.

검증:

- parser 테스트
- editor DOM 테스트
- active source 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 인라인 코드 표시 정리`

### 6. `feature/external-link-parity`

목적: external link 확장을 원본 사용자 경험 기준으로 닫는다.

범위:

- Markdown external link
- autolink
- Obsidian URI
- image 문법과의 소유권 분리

작업:

- label/token/source 표시를 원본과 대조한다.
- URL title, angle bracket, nested parentheses 처리를 검증한다.
- active source와 한 줄의 여러 link 선택 동작을 확인한다.
- inline code/code block 내부 link 후보는 렌더링하지 않는다.

검증:

- parser 테스트
- editor DOM 테스트
- active source 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 외부 링크 표시 정리`

### 7. `feature/internal-link-parity`

목적: internal link 확장을 resolver/action 계약으로 이식하고 원본 사용자 경험 기준으로
닫는다.

범위:

- wiki internal link
- markdown internal link
- alias
- heading/block subpath
- missing note fallback

작업:

- store 의존 없이 resolver/action 계약으로 target 존재 여부와 열기 동작을 처리한다.
- alias, target, subpath source range를 보존한다.
- missing note 표면과 fallback style을 확인한다.
- active source와 한 줄의 여러 internal link 선택 동작을 검증한다.

검증:

- parser 테스트
- editor DOM 테스트
- resolver fallback 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 내부 링크 표시와 resolver 정리`

### 8. `feature/tag-parity`

목적: tag 확장을 원본 사용자 경험 기준으로 닫는다.

범위:

- body tag
- nested tag
- numeric/word-embedded 제외
- URL fragment, heading marker, color code 제외

작업:

- tag parser edge case를 원본 기준으로 확인한다.
- tag 표시, active source, selection 동작을 검증한다.
- frontmatter tags와의 책임 경계는 frontmatter 브랜치에서 다시 확인한다.
- inline code/code block 내부 tag 후보는 렌더링하지 않는다.

검증:

- parser 테스트
- editor DOM 테스트
- active source 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 태그 문법 표시 정리`

### 9. `feature/footnote-parity`

목적: footnote 확장을 원본 사용자 경험 기준으로 닫는다.

범위:

- footnote reference
- footnote definition
- inline footnote

작업:

- reference, definition, inline footnote의 range와 표시를 원본과 대조한다.
- definition line style, inline/reference token style을 확인한다.
- active source와 selection 동작을 검증한다.
- inline code/code block 내부 footnote 후보는 렌더링하지 않는다.

검증:

- parser 테스트
- editor DOM 테스트
- active source 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 풋노트 문법 표시 정리`

### 10. `feature/quote-parity`

목적: quote 확장을 원본 사용자 경험 기준으로 닫는다.

작업:

- quote marker, nested depth, line surface를 원본과 대조한다.
- active source 복구와 selection/caret 동작을 검증한다.
- inline code/code block 내부 quote 후보는 렌더링하지 않는다.
- light/dark quote style을 확인한다.

검증:

- parser 테스트
- editor DOM 테스트
- active source 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 인용문 표시 정리`

### 11. `feature/list-parity`

목적: ordered/unordered list 확장을 원본 사용자 경험 기준으로 닫는다.

작업:

- unordered marker, ordered number/delimiter, nested depth를 보존한다.
- marker widget과 active source 복구를 검증한다.
- task list 후보 라인은 일반 list가 소유하지 않는다.
- light/dark list style을 확인한다.

검증:

- parser 테스트
- editor DOM 테스트
- active marker source 테스트
- task list 소유권 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 리스트 표시 정리`

### 12. `feature/task-list-parity`

목적: task list의 checkbox 표시와 상태 변경을 정리한다.

범위:

- task list parser
- checkbox widget
- checked/unchecked toggle
- readOnly 동작

작업:

- `- [ ]`, `- [x]`, `- [X]` 상태를 지원한다.
- 비표준 상태 문자는 정책을 명확히 한다.
- checkbox click이 Markdown source를 갱신한다.
- readOnly에서는 toggle이 문서를 바꾸지 않는다.
- list와 소유권이 충돌하지 않도록 하고, 선행 exclusion helper를 적용한다.
- indentation과의 시각 조합은 `feature/indentation-folding`에서 최종 확인한다.

검증:

- parser 테스트
- checkbox 사용자 흐름 테스트
- readOnly 테스트
- code context 제외 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 태스크 리스트 위젯과 토글 추가`

### 13. `feature/hr-parity`

목적: horizontal rule 확장을 원본 사용자 경험 기준으로 닫는다.

작업:

- `---`, `***`, `___` 인식과 line surface를 대조한다.
- active source와 code context 제외를 검증한다.
- light/dark divider style을 확인한다.

검증:

- parser 테스트
- editor DOM 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 수평선 표시 정리`

### 14. `feature/frontmatter-parity`

목적: frontmatter 확장을 원본 사용자 경험 기준으로 닫는다.

작업:

- YAML boundary와 metadata range를 안정화한다.
- body tag와 frontmatter tags의 책임 경계를 확인한다.
- active source, readOnly, 깨진 frontmatter fallback을 검증한다.
- light/dark frontmatter style을 확인한다.

검증:

- parser 테스트
- editor DOM 테스트
- fallback 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 프론트매터 표시 정리`

### 15. `feature/callout-parity`

목적: callout 확장을 원본 사용자 경험 기준으로 닫는다.

작업:

- callout type, title, folded marker, nested quote 조합을 대조한다.
- icon과 surface를 패키지 내부 contract로 분리한다.
- active source, readOnly, unknown type fallback을 검증한다.
- light/dark callout style을 확인한다.

검증:

- parser/helper 테스트
- editor DOM 테스트
- fallback 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 콜아웃 표시 정리`

### 16. `feature/comment-parity`

목적: comment 확장을 원본 사용자 경험 기준으로 닫는다.

작업:

- comment 숨김/표시와 active source 복구를 대조한다.
- multi-line comment와 깨진 delimiter fallback을 검증한다.
- code context 내부 comment 후보는 렌더링하지 않는다.

검증:

- parser 테스트
- editor DOM 테스트
- active source 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 주석 문법 표시 정리`

### 17. `feature/math-parity`

목적: math 확장을 원본 사용자 경험 기준으로 닫는다.

작업:

- inline math와 block math range를 대조한다.
- KaTeX 렌더가 어렵다면 placeholder와 known limitation을 명시한다.
- active source, fallback, light/dark style을 확인한다.

검증:

- parser 테스트
- editor DOM 테스트
- fallback 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 수식 문법 표시 정리`

### 18. `feature/mermaid-parity`

목적: mermaid 확장을 원본 사용자 경험 기준으로 닫는다.

작업:

- mermaid code block 소유권과 code block UI와의 경계를 확정한다.
- 완전 렌더가 어렵다면 placeholder와 known limitation을 명시한다.
- 렌더 실패 fallback, readOnly, light/dark style을 확인한다.

검증:

- parser/helper 테스트
- editor DOM 테스트
- fallback 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 머메이드 표시 정리`

### 19. `feature/image-embed-parity`

목적: image embed 확장을 resolver 기반으로 이식하고 원본 사용자 경험 기준으로 닫는다.

작업:

- image embed parser와 size token을 대조한다.
- `resolveEmbedUrl` 성공/실패와 missing attachment fallback을 검증한다.
- active source, readOnly, light/dark style을 확인한다.

검증:

- embed parser 테스트
- editor widget 테스트
- resolver fallback 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 이미지 임베드 표시 정리`

### 20. `feature/note-file-embed-parity`

목적: note/file embed 확장을 resolver/action 기반으로 이식하고 원본 사용자 경험
기준으로 닫는다.

작업:

- note/file target, alias, heading/block subpath를 대조한다.
- file system/store 의존을 resolver/action 계약으로 대체한다.
- missing target, action 미제공, readOnly, light/dark style을 확인한다.

검증:

- embed parser 테스트
- editor widget 테스트
- actions/resolver fallback 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 문서 파일 임베드 표시 정리`

### 21. `feature/pdf-embed-parity`

목적: PDF embed 확장을 resolver/action 기반으로 이식하고 원본 사용자 경험 기준으로
닫는다.

작업:

- PDF target, page, height token을 대조한다.
- `resolvePdfData` 성공/실패와 missing PDF fallback을 검증한다.
- PDF shell/toolbar/menu는 Chakra와 Radix 의존 없이 Ark UI primitive 또는 DOM/CSS로
  구성한다.
- readOnly, light/dark style, action 미제공 상태를 확인한다.

검증:

- embed parser 테스트
- editor widget 테스트
- PDF fallback 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: PDF 임베드 표시 정리`

### 22. `feature/table-parity`

목적: table 관련 복합 기능을 별도 브랜치에서 안정적으로 이식한다.

범위:

- table model
- table widget
- table selection
- table context menu
- table style
- table command/action contract

작업:

- table model 테스트를 현재 parser/editor 구조에 맞게 이전한다.
- table widget의 사용자 표시 결과를 대조한다.
- context menu는 Chakra와 Radix 의존 없이 Ark UI primitive 또는 DOM/CSS로
  구성한다.
- cell selection, alignment, row/column 조작, delete/copy 등 동작을 확인한다.
- 선행 foundation에서 만든 exclusion helper를 적용한다.
- light/dark table 스타일을 적용한다.

검증:

- table model 단위 테스트
- editor integration 테스트
- context menu 사용자 흐름 테스트
- demo 수동 확인
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 테이블 편집 표시와 메뉴 추가`

### 23. `feature/indentation-folding`

목적: indentation surface와 folding을 별도 기능으로 정리한다.

범위:

- leading space surface
- indentation segment
- fold indicator
- collapse/expand
- task/list와 조합

작업:

- leading space 표면을 구현한다.
- fold 가능 조건과 collapse range를 정의한다.
- task list/list/quote와 조합되는 줄에서 시각 충돌을 확인한다.
- source 문자열은 변경하지 않는다.
- 선행 foundation에서 만든 exclusion helper를 적용한다.

검증:

- parser/helper 테스트
- fold indicator DOM 테스트
- collapse/expand 사용자 흐름 테스트
- 조합 테스트
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 들여쓰기 표면과 접힘 동작 추가`

### 24. `feature/code-block-ui`

목적: 모든 주요 확장이 들어온 뒤 code block UI를 완성한다.

범위:

- opening/closing fence 숨김
- language flair
- copy affordance
- code block boundary surface
- 내부 확장 차단 최종 검증

작업:

- 선행 exclusion helper를 기준으로 code block 내부 확장 차단을 재검증한다.
- inactive Live Preview에서 fence를 숨기고 flair/boundary를 표시한다.
- active selection/caret이 code block과 겹치면 Markdown source를 보여준다.
- code block 내부의 inline, link, list, task, embed, table, math 등이 렌더링되지
  않는지 통합 테스트한다.
- light/dark code block 스타일을 보정한다.

검증:

- editor DOM 테스트
- code context 통합 테스트
- demo 수동 확인
- `yarn test`
- `yarn typecheck`

커밋 후보:

- `feat: 코드블럭 라이브 프리뷰 표시 완성`

### 25. `feature/theme-and-visual-parity`

목적: 모든 확장의 최종 시각 동등성과 light/dark theme를 보정한다.

작업:

- 모든 확장에 대해 dark/light 스타일을 확인한다.
- `docs/original.css`를 참고해 Obsidian 스타일의 light/dark 변수를 보강한다.
- Chakra 제거 후 누락된 hover/focus/active/disabled 상태를 보정한다.
- Radix 계열 임시 primitive가 남아 있으면 Ark UI 기반 primitive로 교체할지, 단순
  DOM/CSS로 낮출지 확정하고 Radix 의존성을 제거한다.
- Ark UI를 쓰는 컴포넌트는 controlled/uncontrolled 상태, focus management,
  portal/layer 위치, keyboard navigation을 테스트 기준에 포함한다.
- CSS variable contract를 정리한다.
- Tailwind utility는 패키지 내부 구현 세부사항으로 유지하고, 소비자가 의존해야
  하는 값은 class 이름보다 CSS variable과 public style entry로 노출한다.
- demo에서 theme switch를 기준으로 모든 확장 샘플을 확인한다.
- 패키지 `style.css`가 원본 앱에 과도한 global side effect를 만들지 않는지 확인한다.

검증:

- `yarn build`
- `yarn typecheck`
- `yarn test`
- `yarn lint`
- demo light/dark 수동 확인

커밋 후보:

- `style: 마크다운 에디터 라이트 다크 테마 보정`

### 26. `feature/second-frontend-adapter`

목적: 원본 레포가 분리된 editor 패키지를 import해 사용하도록 전환한다.

대상:

- `/home/codechaser/git_repositories/hakakorea_second_frontend`

작업:

- 기존 `MarkdownEditor` 내부 구현 import를 패키지 import로 교체한다.
- store/router/file system/PDF 관련 동작을 adapter 계층으로 분리한다.
- adapter는 패키지의 `actions`, `resolveEmbedUrl`, `resolvePdfData`, internal link
  resolver 등으로 연결한다.
- 기존 사용자 흐름과 동일하게 동작하는지 확인한다.
- Chakra/theme 의존 제거 가능 범위를 확인한다.
- editor 관련 테스트를 패키지 테스트와 host integration 테스트로 분리한다.
- 패키지 CSS import 위치를 확정한다.

검증:

- 원본 레포 typecheck
- 원본 레포 test
- 원본 앱 실행 후 주요 MarkdownEditor 시나리오 수동 확인
- embed, internal link, PDF, table, context menu, readOnly, theme 확인

커밋 후보:

- `refactor: 분리된 마크다운 에디터 패키지 연동`

## 세션 재개 규칙

여러 세션에서 나누어 진행할 때는 매 세션 시작 시 아래 순서로 현재 위치를 확인한다.

1. `git status --short`
2. 현재 브랜치 확인
3. `docs/plan.md` 확인
4. `.harness/scenarios/editor/index.md` 확인
5. 작업 대상 확장 시나리오 확인
6. 원본 구현 경로 확인
7. 해당 확장의 parser/editor/style/test/demo 상태 확인
8. 이번 브랜치가 소유하지 않는 확장 변경 여부 확인

세션 종료 전에는 아래 내용을 남긴다.

- 완료한 확장 또는 작업 단위
- 실행한 검증 명령과 결과
- 남은 cross-extension 위험
- 다음 세션의 시작 지점
- 커밋 준비 여부
- 커밋 메시지 후보

## 최종 완료 기준

- 원본 앱이 `@codechaser-kr/obsidian-style-markdown-editor`의 `MarkdownEditor`를
  import해서 사용한다.
- 분리 전후 주요 MarkdownEditor 기능과 사용자 경험이 일치한다.
- 모든 확장이 source visibility, selection/caret Markdown source 노출, readOnly,
  fallback/error 상태를 검토받았다.
- Chakra UI와 Radix 의존 없이 Ark UI/Tailwind 방식 UI와 CSS variable theme로
  동작한다.
- light/dark theme가 모든 확장에서 깨지지 않는다.
- editor 패키지가 원본 앱 store/router/file system/theme을 직접 import하지 않는다.
- demo 앱이 실제 소비자처럼 패키지를 import해 주요 시나리오를 확인할 수 있다.
- README는 소비자 사용법 중심으로 정리되어 있다.
- 개발/마이그레이션/테스트/하네스 문서는 `docs`와 `.harness`에 정리되어 있다.
- `yarn build`, `yarn typecheck`, `yarn test`, `yarn lint`가 통과한다.
