# AGENTS.md

이 문서는 Codex 같은 AI 에이전트가 이 저장소에서 작업할 때 따라야 할 기준을
정리합니다.

## 작업 기준

- 사용자용 README에는 설치, 사용법, 스타일 적용처럼 패키지 소비자가 바로 보는
  정보만 둡니다.
- 개발 규칙, 테스트 지침, 하네스 시나리오는 사용자용 README가 아니라
  [docs/contributing.md](docs/contributing.md)와 이 문서에서 참조합니다.
- 계획에 없는 작업은 임의로 추가하지 않습니다.
- 기능 단위로 변경을 나누고, 커밋 준비가 되면 작업을 멈춘 뒤 커밋 메시지를
  제안합니다.

## 개발 스크립트

- 의존성 설치: `yarn install`
- 전체 빌드: `yarn build`
- 전체 타입 검사: `yarn typecheck`
- 전체 테스트: `yarn test`
- 전체 린트: `yarn lint`
- 전체 포맷: `yarn format`
- editor 패키지 명령: `yarn editor <script>`
- parser 패키지 명령: `yarn parser <script>`
- demo 앱 명령: `yarn demo <script>`
- demo 앱 실행: `yarn demo run:app`
- Git hook 동작: [docs/contributing.md](docs/contributing.md)의 `Git hook` 섹션을
  확인합니다.

## 패키지 경계

- `packages/editor`는 호스트 앱의 store, router, file system을 직접 import하지
  않습니다.
- 파일 열기, 경로 복사 같은 동작은 `actions`로 주입합니다.
- embed URL과 PDF data는 resolver prop으로 주입합니다.
- 각 workspace package에서 `@/`는 해당 패키지의 `src` 루트를 의미합니다.

## 참고 문서

- 컨트리뷰팅: [docs/contributing.md](docs/contributing.md)
- 에디터 시나리오: [.harness/scenarios/editor/index.md](.harness/scenarios/editor/index.md)
