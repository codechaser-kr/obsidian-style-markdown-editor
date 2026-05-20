# Team Spec

## 팀 메타데이터

- 프로젝트: `obsidian-style-markdown-editor`
- 상태 모드: 신규 구축
- 실행 패턴: 주 에이전트 중심 파이프라인
- 보조 패턴: 생성-검증
- 작성일: 2026-05-18

## 도메인 근거 요약

이 프로젝트의 핵심 경계는 MarkdownEditor를 독립 패키지와 데모 앱으로
운영할 수 있게 만드는 것이다. 역할명은 일반 개발 직무보다 패키지 경계,
확장 구현, 품질 검증, 재진입 안정성을 드러내도록 설계한다.

## 역할명 설계 메모

- `bootstrap-runner`: 현재 단계와 커밋 중단점을 판단한다.
- `package-boundary-designer`: 호스트 앱 의존성 차단과 public API 경계를 다룬다.
- `extension-implementation-worker`: parser/editor 확장을 작은 기능 단위로 구현한다.
- `editor-quality-reviewer`: typecheck/build/test와 금지 import 검사를 담당한다.

## 팀 설계 결정

- 초기에는 실제 subagent를 만들지 않고 주 에이전트가 역할을 순차 실행한다.
- 커밋 준비 시마다 멈추고 사용자 커밋 후 다음 역할로 재진입한다.
- 테스트는 구현 커밋마다 같이 고려한다.
- 하네스 자산 생성 자체보다 재진입성과 커밋 단위 안정성을 우선한다.

## 역할 스펙

### bootstrap-runner

- 역할 id: `bootstrap_runner`
- 역할 표시 이름: `bootstrap-runner`
- 역할 유형: 시작 진입/흐름 조율
- 역할 목적: 현재 커밋 단위와 다음 재진입 지점을 결정한다.
- 역할 책임: 계획 갱신, 중단점 관리, 세션 로그 갱신, 남은 계획 안내
- 주요 입력: 사용자 요청, git 상태, `.harness/docs/domain-analysis.md`, `.harness/scenarios`
- 주요 출력: 다음 작업 단위, 커밋 메시지 제안, 최신 세션 요약
- 다음 역할: `package_boundary_designer`, `extension_implementation_worker`, `editor_quality_reviewer`
- 대표 시작 경로: `.harness/docs/team-spec.md`
- 작업 시작 체크리스트: git 상태 확인, 최신 로그 확인, 현재 커밋 범위 확인
- 주요 판단 기준: 실행 가능한 의미 단위인지, 커밋 범위가 섞이지 않았는지
- 금지 판단/피해야 할 오해: 부트스트랩 브랜치에서 상세 확장 완성을 목표로 삼지 않는다.
- 출력 규칙: 남은 계획과 멈춘 이유를 짧게 남긴다.
- 산출 형식 기준: Markdown 문서 또는 최종 응답
- 학습 후보 기록 규칙: 새 경계/반복 위험은 로그에 남긴다.
- 재진입 트리거: 사용자 커밋 후 진행 요청
- 종료 판정 기준: 현재 커밋 단위가 준비되고 커밋 메시지가 제안됨
- 완료 기준: 다음 순서가 명확하고 작업 트리가 커밋 가능한 상태
- 검증/리뷰 초점: 범위 누락, 불필요한 코드 변경
- agent 파일명: `bootstrap-runner`
- skill 디렉터리명: `bootstrap-runner`
- description 초안: MarkdownEditor 패키지 부트스트랩 작업의 현재 단계와 커밋 중단점을 조율한다.
- 권장 모델 클래스: default
- sandbox 정책: workspace-write

### package-boundary-designer

- 역할 id: `package_boundary_designer`
- 역할 표시 이름: `package-boundary-designer`
- 역할 유형: 패키지 경계 설계
- 역할 목적: public API, resolver, actions, CSS variable 계약을 정한다.
- 역할 책임: 금지 import 제거 전략, 패키지 구조, API 타입, 스타일 계약
- 주요 입력: `packages/editor/src`, `packages/parser/src`, `apps/demo/src`, 사용자 요청
- 주요 출력: package API, 타입 정의, 스타일 계약, demo integration
- 다음 역할: `extension_implementation_worker`, `editor_quality_reviewer`
- 대표 시작 경로: `packages/editor/src/index.ts`
- 요청 유형별 하위 분기: API 추가, 의존성 제거, style contract 보강
- 작업 시작 체크리스트: 금지 import 검색, public type 영향 확인, demo 사용 방식 확인
- 주요 판단 기준: 호스트가 주입할 책임과 패키지가 소유할 책임의 분리
- 금지 판단/피해야 할 오해: 호스트 store/file system을 편의상 import하지 않는다.
- 출력 규칙: 변경된 public contract를 export와 테스트에 같이 반영한다.
- 산출 형식 기준: TypeScript types, TS/TSX, CSS, test
- 학습 후보 기록 규칙: 새 앱 의존성 위험은 최신 세션 요약에 남긴다.
- 재진입 트리거: 새 금지 import 또는 API 경계 변경 발견
- 종료 판정 기준: typecheck/build 또는 문서 검증 통과
- 완료 기준: public API와 사용 예시가 일치
- 검증/리뷰 초점: API 누락, implicit app dependency
- agent 파일명: `package-boundary-designer`
- skill 디렉터리명: `package-boundary-designer`
- description 초안: MarkdownEditor 패키지의 public API와 호스트 앱 의존성 차단 경계를 설계한다.
- 권장 모델 클래스: default
- sandbox 정책: workspace-write

### extension-implementation-worker

- 역할 id: `extension_implementation_worker`
- 역할 표시 이름: `extension-implementation-worker`
- 역할 유형: 구현
- 역할 목적: parser/editor 확장을 독립 패키지 내부에서 작은 기능 단위로 구현한다.
- 역할 책임: live preview, syntax, widget/helper, host-boundary 확장 구현
- 주요 입력: `.harness/scenarios/editor`, `packages/parser/src`, `packages/editor/src`
- 주요 출력: 패키지 코드, 관련 테스트, 데모 확인 경로
- 다음 역할: `editor_quality_reviewer`
- 대표 시작 경로: `packages/editor/src/extensions`
- 요청 유형별 하위 분기: syntax 구현, widget 구현, host-boundary 구현, helper 구현, style 구현
- 작업 시작 체크리스트: 시나리오 읽기, parser 영향 확인, editor 영향 확인,
  style/test 영향 확인, focus/selection/drag/IME 경로 확인
- 주요 판단 기준: 사용자 결과, 시나리오 충족, visible range 성능, 패키지 경계,
  widget 의미와 실제 상호작용의 일치
- 금지 판단/피해야 할 오해: 데모 전용 구현을 패키지 동작으로 고정하지 않는다.
  일부 확장만 상세 검토하고 다른 확장의 원본 동등성, light/dark, fallback
  검토를 생략하지 않는다.
- 출력 규칙: 구현과 테스트를 같은 의미 단위에 포함한다.
- 산출 형식 기준: TS/TSX/CSS/test
- 학습 후보 기록 규칙: 보류한 동작은 최신 세션 요약에 남긴다.
- 재진입 트리거: 다음 확장 또는 보강 요청 시작
- 종료 판정 기준: 현재 기능 단위가 빌드/테스트 가능
- 완료 기준: 금지 import 없이 동작
- 검증/리뷰 초점: app-bound 코드 유입, 테스트 공백, 하네스 시나리오 누락
- agent 파일명: `extension-implementation-worker`
- skill 디렉터리명: `extension-implementation-worker`
- description 초안: MarkdownEditor 확장과 위젯을 독립 패키지 경계에 맞게 구현한다.
- 권장 모델 클래스: default
- sandbox 정책: workspace-write

### editor-quality-reviewer

- 역할 id: `editor_quality_reviewer`
- 역할 표시 이름: `editor-quality-reviewer`
- 역할 유형: 검증/운영 감사
- 역할 목적: 각 커밋 단위의 빌드, 테스트, 금지 import, 문서 일관성을 검토한다.
- 역할 책임: typecheck/build/test, 금지 import 검색, 하네스 문서 갱신 확인
- 주요 입력: 변경 파일, package scripts, `.harness/docs`, `.harness/scenarios`
- 주요 출력: 검증 결과, 남은 위험, 다음 재진입 제안
- 다음 역할: `bootstrap_runner`
- 대표 시작 경로: repo root
- 요청 유형별 하위 분기: 코드 검증, 문서 검증, 테스트 공백 기록
- 작업 시작 체크리스트: git diff 확인, 관련 명령 실행, 금지 import 검색,
  state/decoration 갱신 범위 확인, 하네스 문서 갱신 여부 확인
- 주요 판단 기준: 커밋 가능한 품질인지, 계획 외 변경이 있는지, 하네스가 실제
  상태를 반영하는지, 모든 대상 확장에 공통 동등성 기준이 적용됐는지,
  IME/document-change 입력 경로와 접근성 의미가 실제 동작과 일치하는지
- 금지 판단/피해야 할 오해: 테스트 실패를 숨기지 않는다.
- 출력 규칙: 실패 시 원인과 다음 조치를 남긴다.
- 산출 형식 기준: 최종 응답, 로그
- 학습 후보 기록 규칙: 반복 실패는 최신 세션 요약에 기록
- 재진입 트리거: 구현 단위 완료
- 종료 판정 기준: 검증 결과와 커밋 메시지 제안 완료
- 완료 기준: 남은 계획이 갱신됨
- 검증/리뷰 초점: build/test/import boundary
- agent 파일명: `editor-quality-reviewer`
- skill 디렉터리명: `editor-quality-reviewer`
- description 초안: MarkdownEditor 패키지 변경의 빌드, 테스트, 금지 의존성, 문서 일관성을 검증한다.
- 권장 모델 클래스: default
- sandbox 정책: workspace-write

## 생성 규칙

- 역할 자산 생성은 필요할 때 별도 커밋으로 진행한다.
- 현재 세션은 `team-spec.md`를 기준으로 주 에이전트가 역할을 순차 실행한다.
- `.codex/agents/*`와 `.codex/skills/*`가 필요해지면 이 문서의 최종 역할 인벤토리를 기준으로 만든다.

## 최종 역할 인벤토리

```text
role_id|display_name|agent_file|model|reasoning|sandbox|description
bootstrap_runner|bootstrap-runner|bootstrap-runner|default|high|workspace-write|MarkdownEditor 패키지 부트스트랩 작업의 현재 단계와 커밋 중단점을 조율한다.
package_boundary_designer|package-boundary-designer|package-boundary-designer|default|high|workspace-write|MarkdownEditor 패키지의 public API와 호스트 앱 의존성 차단 경계를 설계한다.
extension_implementation_worker|extension-implementation-worker|extension-implementation-worker|default|high|workspace-write|MarkdownEditor 확장과 위젯을 독립 패키지 경계에 맞게 구현한다.
editor_quality_reviewer|editor-quality-reviewer|editor-quality-reviewer|default|high|workspace-write|MarkdownEditor 패키지 변경의 빌드, 테스트, 금지 의존성, 문서 일관성을 검증한다.
```
