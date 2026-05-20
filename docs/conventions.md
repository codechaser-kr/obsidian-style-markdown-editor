# Conventions

## 타입 선언

타입은 각 패키지의 `src/types` 아래에서 도메인별로 관리합니다.

```text
src/types/
├─ embed/
├─ internalLink/
└─ tag/
```

외부로 export되는 타입, 인터페이스, enum-like 객체는 각각 하나의 파일로
분리합니다.

- 객체 형태의 데이터 계약에는 `interface`를 사용합니다.
  예: `ParsedEmbed`, `ParsedInternalLink`, `ParsedTag`
- 파생 타입, intersection, alias에는 `type`을 사용합니다.
  예: `ParsedEmbedToken`
- 문자열 상수 집합은 TypeScript `enum` 대신 `as const` 객체 enum을 사용합니다.

```ts
const ObsidianEmbedKind = {
  AUDIO: "AUDIO",
  FILE: "FILE",
  IMAGE: "IMAGE",
  NOTE: "NOTE",
  PDF: "PDF",
} as const;

type ObsidianEmbedKind =
  (typeof ObsidianEmbedKind)[keyof typeof ObsidianEmbedKind];

export type { ObsidianEmbedKind };
export default ObsidianEmbedKind;
```

도메인별 `index.ts`는 해당 디렉터리의 타입을 다시 export합니다.
`src/types/index.ts`는 public type export barrel 역할을 맡습니다.

같은 배럴에서 서로 다른 모듈의 같은 이름 식별자를 중복 export하지 않습니다.
동일 모듈에서 정의한 같은 이름의 값과 타입 쌍은 예외로 합니다. DTS 생성과
lint에서 중복 식별자로 처리되는 경우는 배럴 export 방식을 조정합니다.

## 패키지 내부 import

각 workspace package에서 `@/`는 해당 패키지의 `src` 루트를 뜻합니다.

```ts
import { ListMarkdownSyntaxKind } from "@/types";
```

두 단계 이상 상위 디렉터리로 올라가는 상대 경로 import는 피합니다.

```ts
import { ListMarkdownSyntaxKind } from "@/types"; // O
import { ListMarkdownSyntaxKind } from "../../../types"; // X
```

호스트 앱에서 가져온 `@/...` import는 그대로 사용하지 않습니다. 이 저장소의
`@/...` import는 반드시 해당 패키지 내부 `src`만 가리켜야 합니다.

## 네이밍

이벤트 핸들러, 콜백 props, 액션, 비동기 액션 이름은
`[Target] + Action + [State Change]` 형식으로 작성합니다.

- `Target`: 문맥상 명확하거나 단순하면 생략할 수 있습니다.
- `Action`: 반드시 포함합니다.
- `State Change`: 상태 변화가 없거나 이미 명확하면 생략할 수 있습니다.

이벤트 핸들러는 `handle<Target><Action>` 형태를 사용합니다.

```ts
handleButtonClick; // O: Target + Action
handleUserNameChange; // O: Target + Action
handleNodeRenameComplete; // O: Target + Action + State Change
handleClickButton; // X: Action + Target
```

콜백 props는 `on<Target><Action>` 형태를 사용합니다.

```ts
onModalClose; // O: Target + Action
onNodeDrop; // O: Target + Action
onRenameComplete; // O: Action + State Change, Target 생략
onNodeRenameComplete; // O: Target + Action + State Change
```

액션 이름도 `Target + Action` 형태를 사용합니다.

```ts
tabAdd;
tabClose;
tabsCloseAll;
```

비동기 액션은 `Thunk` 접미사를 붙일 수 있습니다.

```ts
tabOpenThunk;
workspaceSplitThunk;
```

Getter, setter, boolean 체크 함수는 관용적인 표현을 우선합니다.

```ts
getAction;
getBookmarkAction;
getState;

setBookmarkState;
setCount;
setState;

isDescendant;
isExpanded;
isLoading;
```

## 코드 정렬

코드는 선언을 역할별 묶음으로 나누고, 각 묶음 안에서는 이름순으로 정렬합니다.
빈 줄은 역할이 바뀌는 지점에만 둡니다.

- 서로 다른 선언 묶음 사이에는 빈 줄을 둡니다.
- 같은 묶음 안의 같은 종류 선언 사이에는 빈 줄을 두지 않습니다.
- 같은 묶음 안에서도 내부 전용과 외부 공개처럼 공개 범위가 바뀌면 빈 줄로
  구분합니다.
- Prettier가 허용하는 빈 줄이어도 이 기준과 맞지 않으면 제거합니다.

## UI 구현 경계

editor 패키지의 UI는 Ark UI/Tailwind와 CSS variable contract를 기준으로 작성합니다.

- Ark UI는 메뉴, 팝오버, 툴팁, 체크박스처럼 접근성, focus management, keyboard
  navigation이 필요한 상호작용 primitive에 사용합니다.
- Radix 계열 primitive는 장기 의존성으로 추가하지 않습니다. 기존 Radix 사용 지점은
  후속 UI 전환 브랜치에서 Ark UI primitive 또는 DOM/CSS로 대체합니다.
- Markdown 문법 표면처럼 CodeMirror decoration/widget이 직접 소유하는 단순
  표시는 React primitive로 감싸기보다 DOM/CSS contract를 우선합니다.
- Tailwind class는 패키지 내부 구현 세부사항으로 다루고, 호스트 앱이 의존해야
  하는 값은 CSS variable과 `style.css` public entry로 노출합니다.
- editor 패키지의 공개 스타일 계약은 Obsidian 호환 CSS variable과 body 또는
  wrapper의 `theme-light`/`theme-dark` class를 우선합니다. `--markdown-editor-*`
  변수는 대응되는 Obsidian 변수가 없거나 기존 소비자 호환을 유지해야 하는
  경우에만 보조적으로 사용합니다.
- 호스트 앱의 UI 라이브러리, theme 객체, global store를 editor 패키지 내부에서
  직접 import하지 않습니다.

### `.ts` 파일

순수 TypeScript 파일의 선언 묶음은 아래 순서로 배치합니다.

1. import
   - 외부 import와 프로젝트 내부 import를 분리합니다.
   - 두 import 그룹 사이에만 빈 줄을 둡니다.
   - 각 그룹 안의 import문은 `from` path를 기준으로 이름순 정렬합니다.
   - 타입 전용 import는 `import type` 또는 인라인 `type` specifier로 표시합니다.
     같은 경로에서 값과 타입을 함께 가져오면 인라인 `type`을 사용할 수 있습니다.
2. 타입
   - 해당 확장이 소유하는 구조를 먼저 둡니다.
   - 내부 전용 타입과 외부 공개 타입을 구분합니다.
3. 클래스
   - 내부 전용 클래스와 외부 공개 클래스를 구분합니다.
4. 상수
   - 숫자, 문자열, 불리언처럼 상태와 동작을 갖지 않는 원시 설정값을 둡니다.
   - 변수와 구분되도록 `UPPER_SNAKE_CASE`를 사용합니다.
5. 변수
   - 상수와 달리 런타임 상태나 참조를 담는 선언을 둡니다.
6. 함수
   - 내부 전용 함수와 외부 공개 함수를 구분합니다.
   - 각 그룹 안에서 이름순으로 정렬합니다.

### `.tsx` 파일

TSX 파일은 React 컴포넌트의 읽기 흐름을 우선합니다. 파일 내부 선언은 아래
순서로 배치합니다.

1. import
   - 외부 import와 프로젝트 내부 import를 분리합니다.
   - 두 import 그룹 사이에만 빈 줄을 둡니다.
   - 각 그룹 안의 import문은 `from` path를 기준으로 이름순 정렬합니다.
   - 타입 전용 import는 `import type` 또는 인라인 `type` specifier로 표시합니다.
     같은 경로에서 값과 타입을 함께 가져오면 인라인 `type`을 사용할 수 있습니다.
2. 타입
   - 컴포넌트 props 타입은 해당 컴포넌트 바로 위에 둡니다.
   - 여러 컴포넌트가 공유하는 타입은 import 다음의 타입 묶음에 둡니다.
   - 내부 전용 타입과 외부 공개 타입을 구분합니다.
3. 상수
   - 컴포넌트 렌더링과 무관한 정적 설정값을 둡니다.
   - 변수와 구분되도록 `UPPER_SNAKE_CASE`를 사용합니다.
4. 보조 함수
   - React hook을 사용하지 않는 순수 보조 함수를 둡니다.
   - 내부 전용 함수와 외부 공개 함수를 구분합니다.
   - 각 그룹 안에서 이름순으로 정렬합니다.
5. 보조 컴포넌트
   - 파일 내부에서만 쓰는 작은 컴포넌트를 둡니다.
   - props 타입은 각 보조 컴포넌트 바로 위에 둡니다.
6. 주 컴포넌트
   - 파일명과 같은 public 컴포넌트를 마지막에 둡니다.
   - props 타입은 주 컴포넌트 바로 위에 둡니다.

컴포넌트 내부 선언은 아래 순서로 배치합니다.

1. 외부 hook
   - `useState`, `useMemo`, `useCallback`, `useEffect`를 제외한 라이브러리 hook을
     먼저 둡니다.
2. 커스텀 hook
   - 프로젝트 내부 hook을 둡니다.
3. 단순 변수
   - 의존성 배열을 갖지 않는 지역 값을 둡니다.
   - 배열, 객체, 계산식이 포함될 수 있습니다.
   - 참조 안정성이나 고비용 계산 때문에 memoization이 필요하면 `useMemo`
     묶음으로 이동합니다.
4. 지역 보조 함수
   - 의존성 배열을 갖지 않는 컴포넌트 내부 함수를 둡니다.
   - 이벤트와 직접 연결되는 함수는 이벤트 핸들러 묶음에 둡니다.
5. `useMemo`
   - 의존성 배열을 갖는 memoized 값을 둡니다.
6. 비이벤트 `useCallback`
   - 이벤트와 직접 연결되지 않는 memoized callback을 둡니다.
7. 이벤트 핸들러
   - 이벤트 처리 함수는 `useCallback` 사용 여부와 관계없이 이 묶음에 둡니다.
   - 이름은 네이밍 컨벤션의 `Target + Action` 패턴을 따릅니다.
8. `useEffect`
   - 앞선 지역 값, 함수, memoized callback, 이벤트 핸들러를 의존성으로 가질 수
     있으므로 렌더링 직전에 둡니다.
9. 렌더링
   - `return` 문을 마지막에 둡니다.
