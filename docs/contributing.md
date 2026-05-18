# Contributing

이 문서는 저장소에서 개발 작업을 진행할 때 필요한 기준을 정리합니다.

## 개발 환경 구축

저장소를 처음 받은 뒤 아래 순서로 개발 환경을 준비합니다.

```sh
yarn install
yarn build
yarn typecheck
yarn test
```

데모 앱을 직접 확인할 때는 아래 명령을 사용합니다.

```sh
yarn demo run:app
```

로컬 Git hook이 설치되어 있는 환경에서는 commit과 push 시점에 검증이 실행됩니다.
새 환경에는 hook 파일이 없을 수 있으므로, 작업 전 `.git/hooks` 아래의
`pre-commit`, `commit-msg`, `pre-push` 존재 여부를 확인합니다.

## 개발 스크립트

루트 스크립트는 하위 패키지와 데모 앱의 실행 명령을 연결합니다.

### 루트 검증 명령

```sh
yarn install
yarn build
yarn typecheck
yarn test
yarn lint
yarn format
```

각 명령의 현재 연결 방식은 아래와 같습니다.

| Command          | 실행 내용                                       |
| ---------------- | ----------------------------------------------- |
| `yarn build`     | parser build → editor build → demo build        |
| `yarn typecheck` | parser build → editor build:js → 전체 typecheck |
| `yarn test`      | parser build → parser test → editor test        |
| `yarn lint`      | parser lint → editor lint → demo lint           |
| `yarn format`    | parser format → editor format → demo format     |

### 워크스페이스 명령

특정 패키지나 앱만 실행할 때는 루트 alias를 사용합니다.

```sh
yarn parser <script>
yarn editor <script>
yarn demo <script>
```

예시는 아래와 같습니다.

```sh
yarn parser test
yarn editor build
yarn demo build
```

데모 앱은 아래 명령으로 실행합니다.

```sh
yarn demo run:app
```

## Git hook

현재 로컬에 설치된 Git hook의 역할은 아래와 같습니다.

| Hook         | 실행 시점 | 동작                                                                    |
| ------------ | --------- | ----------------------------------------------------------------------- |
| `pre-commit` | commit 전 | staged 파일이 있을 때 `yarn lint-staged` 실행                           |
| `commit-msg` | commit 중 | Conventional Commits 형식과 마침표 종료 여부 검사                       |
| `pre-push`   | push 전   | JS/TS 계열 파일 변경 시 `yarn lint`, `yarn typecheck`, `yarn test` 실행 |

`lint-staged`는 루트 `package.json` 설정을 사용합니다.

| 대상 파일                           | 검증               |
| ----------------------------------- | ------------------ |
| `*.{json,css,html,md,yml,yaml}`     | `prettier --check` |
| `*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}` | `eslint`           |

Git hook은 Git의 로컬 설정이므로 저장소를 새로 받은 환경에서는 자동으로 설치되지
않을 수 있습니다. hook 설치 스크립트가 추가되면 이 문서의 개발 환경 구축 단계에
연결합니다.

## 컨벤션

코드 작성, 타입 선언, import 경로, 네이밍, 정렬 기준은
[docs/conventions.md](docs/conventions.md)를 따릅니다.

## 테스트

테스트 작성과 fixture 구성 기준은 [docs/testing.md](docs/testing.md)를 따릅니다.

## 하네스 시나리오

에디터 동작은 [.harness/scenarios/editor/index.md](.harness/scenarios/editor/index.md)의
시나리오를 기준으로 점검합니다.
