# 도메인 분석

## 상태

- 하네스 상태: 신규 구축
- 저장소 상태: Yarn workspaces 기반 parser/editor/demo 모노레포
- 현재 브랜치 목표: MarkdownEditor 패키지 부트스트랩

## 도메인 경계

이 저장소의 1차 목표는 Obsidian 스타일 MarkdownEditor를 독립 패키지로
실행할 수 있는 기반을 만드는 것이다. 실패 경계는 단순 빌드 실패보다 패키지
경계 오염이다. 특히 editor 패키지가 호스트 앱의 store, router, file system,
theme 구현을 직접 import하면 재사용 가능한 패키지가 되지 않는다.

## 확인한 저장소 사실

- 루트는 Yarn workspaces로 구성되어 있다.
- `packages/parser`는 Obsidian 스타일 문법을 패키지 내부에서 해석하기 위한
  1차 parser를 제공한다.
- `packages/editor`는 core shell, live preview source visibility, syntax 표시,
  widget 표면, style 토대를 제공한다.
- `apps/demo`는 실제 소비자처럼 editor 패키지를 import해서 실행한다.
- 확장별 상세 동작 완성은 이 브랜치의 목표가 아니라 후속 기능 단위의 목표다.

## 우선 위험

- 임시 확장 구현을 상세 완성으로 오해하면 후속 기능 브랜치의 기준이 흐려진다.
- 일부 복잡한 확장만 상세 검토하고 다른 확장의 원본 동등성, light/dark,
  fallback 검토를 놓치면 분리 전후 사용자 경험이 어긋난다.
- 호스트 앱 의존을 편의상 editor 패키지 내부로 가져오면 패키지 경계가 깨진다.
- parser와 editor 책임이 섞이면 테스트와 public API가 불안정해진다.
- 데모 전용 동작이 패키지 public contract처럼 굳어질 수 있다.
- CodeMirror widget의 의미와 실제 상호작용이 어긋나면 접근성 속성, 선택,
  커서 이동, 원문 표시가 서로 다른 동작을 말하게 된다.
- keydown으로 관찰되지 않는 IME 조합 입력과 브라우저 기본 입력 경로를 놓치면
  live preview 상태와 문서 상태가 어긋날 수 있다.

## 결정

현재 브랜치는 부트스트랩 브랜치로 유지한다. 구현은 실행 가능한 뼈대와 데모
검증에 집중하고, 확장별 상세 동작은 하네스 시나리오와 후속 기능 브랜치에서
다룬다. 모든 확장은 원본 동작, 원본 스타일, light/dark theme, source
visibility, selection/caret 원문 노출, readOnly, fallback/error 상태를 같은
품질 기준으로 검토한다. 하네스 문서는 저장소 운영 기준과 재진입 기준만 남긴다.

## 운영 기준

- 새 기능은 parser, editor, demo, test 중 영향을 받는 범위를 명확히 나눈다.
- editor 패키지는 호스트 앱 구현을 직접 import하지 않는다.
- resolver/action으로 주입되는 경계는 타입과 테스트를 함께 갱신한다.
- 하네스 시나리오는 구현 전 기대 동작을 고정하는 기준으로 사용한다.
- 상태를 가진 확장은 state 변경, decoration 갱신 범위, focus/selection/drag,
  IME 입력 경로를 함께 검토한다.
- 커밋은 실행 가능한 의미 단위로 준비하고, 준비되면 커밋 메시지를 제안한 뒤 멈춘다.
