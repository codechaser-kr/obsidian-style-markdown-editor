# Obsidian Style Markdown Editor

`hakakorea_second_frontend`의 MarkdownEditor를 독립 패키지로 분리하기 위한 모노레포입니다.

## Workspace

- `packages/editor`: 배포 대상 패키지
- `packages/parser`: Obsidian Markdown 문법 해석용 순수 parser 패키지
- `apps/demo`: 패키지 동작 확인용 Vite demo

## Scripts

```sh
yarn install
yarn typecheck
yarn build
yarn test
yarn demo
```

## Conventions

### 타입 선언

타입은 각 패키지의 `src/types` 아래에서 도메인별로 관리합니다.

```text
src/types/
├─ embed/
├─ internalLink/
└─ tag/
```

외부로 export되는 타입, 인터페이스, enum-like 객체는 각각 하나의 파일로
분리합니다.

- 객체 형태의 데이터 계약은 `interface`를 사용합니다.
  예: `ParsedEmbed`, `ParsedInternalLink`, `ParsedTag`
- 파생 타입, intersection, alias는 `type`을 사용합니다.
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

도메인별 `index.ts`는 해당 디렉터리의 타입을 다시 export하고,
`src/types/index.ts`는 public type export barrel 역할을 합니다.

### 패키지 내부 import

각 workspace package에서 `@/`는 해당 패키지의 `src` 루트를 의미합니다.

```ts
import { ListMarkdownSyntaxKind } from "@/types";
```

두 단계 이상 상위 디렉터리로 올라가는 상대 경로 import는 피합니다.

```ts
import { ListMarkdownSyntaxKind } from "@/types"; // O
import { ListMarkdownSyntaxKind } from "../../../types"; // X
```

원본 앱에서 가져온 `@/...` import는 그대로 사용하지 않습니다. 새 패키지의
`@/...` import는 반드시 해당 패키지 내부 `src`만 가리켜야 합니다.

### 네이밍

이벤트 핸들러, 콜백 props, 액션, 비동기 액션 이름은
`[Target] + Action + [State Change]` 형식으로 작성합니다.

- `Target`: 문맥상 명확하거나 단순한 경우 생략할 수 있습니다.
- `Action`: 반드시 포함합니다.
- `State Change`: 상태 변화가 없거나 이미 명확한 경우 생략할 수 있습니다.

`Target + Action` 패턴을 사용하는 이유는 아래와 같습니다.

- React 공식 문서의 `onSquareClick`, `onMouseEnter` 같은 패턴과 일관됩니다.
- 영어 복합 명사 구조로 자연스럽습니다. 예를 들어 `button click`은 버튼 클릭을
  뜻합니다.
- IDE 자동완성에서 대상별로 이름이 모여 탐색하기 쉽습니다.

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

Getter, setter, boolean 체크 함수는 표준 관용 표현을 우선합니다.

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

### 코드 정렬

코드 정렬은 선언을 역할별 묶음으로 나누고, 각 묶음 안에서는 이름순으로
정렬하는 것을 기본으로 합니다. 빈 줄은 역할이 바뀌는 지점에만 둡니다.

- 서로 다른 선언 묶음 사이에는 빈 줄을 둡니다.
- 같은 묶음 안의 같은 종류 선언 사이에는 빈 줄을 두지 않습니다.
- 같은 묶음 안에서도 내부 전용과 외부 공개처럼 공개 범위가 바뀌면 빈 줄로
  구분합니다.
- Prettier가 허용하는 빈 줄이어도 위 기준과 맞지 않으면 제거합니다.

#### .ts 파일

순수 TypeScript 파일의 선언 묶음은 아래 순서로 배치합니다.

1. import
   - 외부 import와 프로젝트 내부 import를 분리합니다.
   - 두 import 그룹 사이에만 빈 줄을 둡니다.
   - 각 그룹 안의 import문은 `from` path를 기준으로 이름순 정렬합니다.
   - 타입 전용 import는 가능하면 `type`으로 분리합니다.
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

#### .tsx 파일

TSX 파일은 React 컴포넌트의 읽기 흐름을 우선합니다. 파일 내부 선언은 아래
순서로 배치합니다.

1. import
   - 외부 import와 프로젝트 내부 import를 분리합니다.
   - 두 import 그룹 사이에만 빈 줄을 둡니다.
   - 각 그룹 안의 import문은 `from` path를 기준으로 이름순 정렬합니다.
   - 타입 전용 import는 가능하면 `type`으로 분리합니다.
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

### 테스트 작성

이 프로젝트의 테스트 코드는 **React Testing Library**의 공식 철학과 권장
패턴을 기준으로 작성합니다.

> React Testing Library의 핵심 원칙:
>
> "테스트는 사용자 경험을 최대한 가깝게 시뮬레이션해야 한다."

#### 기본 원칙

- Vitest를 테스트 러너로 사용하고 React Testing Library를 사용해서 작성할 것
- 모든 새로운 기능에는 단위 테스트를 작성할 것
- 중요한 사용자 흐름에 대한 통합 테스트를 구현할 것
- 단일 테스트에서 UI 변화로 검증이 어렵거나 내부 구현 의존이 불가피한 경우,
  **통합 테스트로 격상**하여 사용자 흐름 기준으로 검증할 것

#### 사용자 관점 테스트

- 실제 사용자처럼 **텍스트 / label / role** 기준으로 요소를 찾습니다.
- UI 렌더링 결과를 기반으로 검증
- UI 내부 구현(state, 함수 호출 여부 등)은 테스트하지 않습니다.
- 함수 호출 여부 검사는 테스트하지 않습니다.
- 스타일 클래스명 변경 여부 검사는 하지 않습니다.

##### 비UI 계층 예외

- `repository`, `codec`, `adapter`, 순수 함수 유틸리티처럼 **UI를 직접 가지지
  않는 계층**은 내부 구현 의존 테스트를 허용합니다.
- 단, 가능하면 함수 내부 세부 구현보다 **입력/출력, 에러 처리,
  파일/스토리지 반영 결과** 같은 외부 계약을 우선 검증합니다.
- 호출 횟수/호출 순서 같은 구현 상세 검증은 필요한 경우에만 최소화합니다.
- 사용자 가치가 큰 시나리오(예: 북마크 로드/저장/동기화)는 비UI 단위
  테스트만으로 끝내지 말고, 가능한 경우 **UI와 묶인 통합 테스트**를 함께
  작성합니다.

#### 쿼리 우선순위

요소 탐색 시 아래 우선순위를 반드시 지킵니다:

1. `getByRole`
2. `getByLabelText`
3. `getByPlaceholderText`
4. `getByText`
5. `getByTestId` (⚠️ 마지막 수단)

#### 비동기 처리

- 비동기 요소 검색 시 → `findBy*`
- `await screen.findByRole(...)` 형태
- `waitFor()`는 다음 경우에만 사용:
  - 애니메이션 딜레이
  - 특정 조건을 반복적으로 감시해야 할 때
  - **사용자가 볼 수 있는 UI 변화가 비동기적으로 발생하는 경우**
    - 예: 이벤트 핸들러가 `requestAnimationFrame`, `setTimeout`, `Promise` 등을
      통해 **사용자가 실제로 볼 수 있는 DOM 변화**(스타일, 텍스트, 요소
      표시/숨김 등)를 업데이트하는 경우

  - **사용자 상호작용 가능 여부가 비동기적으로 바뀌는 경우**
    - 예: `contenteditable`, `aria-disabled` 등 속성 변화로 조작 가능 여부가
      바뀌는 경우

    ```ts
    // ✅ 사용자 상호작용 가능 여부가 바뀌는 경우
    await waitFor(() => {
      expect(editor).toHaveAttribute("contenteditable", "false");
    });
    ```

  - **사용자 UI로는 발생시킬 수 없는 외부 이벤트를 테스트에서 직접
    트리거해야 하는 경우**
    - 예: 파일 시스템 watch 콜백 등록을 기다린 뒤, 콜백을 직접 호출해야 하는
      경우

    ```ts
    // ✅ 외부 이벤트 콜백 준비를 기다리는 경우
    await waitFor(() => {
      expect(watchCallbacks.length).toBeGreaterThan(0);
    });
    watchCallbacks[0]?.("change");
    ```

    ```ts
    // ✅ 사용자가 볼 수 있는 UI 변화를 기다리는 경우
    await user.pointer({ coords: { x: 350, y: 0 } });
    await waitFor(() => {
      expect(sidebar.style.width).toBe("350px"); // 사용자가 보는 사이드바 너비 변경
    });
    ```

    ```ts
    // ✅ 요소가 숨겨져 있다가 보여지는 경우: findBy* 사용
    await user.click(expandButton);
    expect(await screen.findByText("자식 노드")).toBeInTheDocument();
    ```

    ```ts
    // ✅ 요소가 보여져 있다가 숨겨지는 경우: waitFor + getByText + not.toBeVisible() 사용
    await user.click(collapseButton);
    await waitFor(
      () => {
        const childNode = screen.getByText("자식 노드");
        expect(childNode).not.toBeVisible();
      },
      { timeout: 3000 },
    );
    ```

- 불필요한 `waitFor` 남용 금지

#### 테스트 fixtures 작성 지침

1. 테스트에서 상태/데이터를 조합하지 말고, 필요한 상태는 fixtures에 명시적으로
   정의합니다.
2. `initialState.ts`, `data.ts`, `response.ts`는 **서로 import하지 않고** 파일
   단위로 자기완결적으로 작성합니다. 중복은 가독성을 위해 허용합니다.
3. fixture를 구성할 때 **중간 객체/헬퍼로 조합하지 않고**, export되는 객체를
   **한 눈에 읽히도록 인라인으로 작성**합니다. (예: `noteRendererParentItem`
   같은 보조 객체로 조합하지 않음) 반복되는 문자열 ID도 **상수로 빼지 말고
   인라인**으로 작성합니다.
4. `...baseState` 같은 스프레드 조합을 피합니다. 각 fixture는 독립적이고
   완결된 상태여야 합니다. (상수/헬퍼로 조립하는 방식도 지양)
5. 테스트에 필요한 슬라이스는 실제 타입과 동일한 형태를 유지합니다.
   - `RenderWithTest`는 내부에서 `createAppStore()`를 사용하므로, 누락된
     슬라이스는 각 reducer의 `initialState`로 채워집니다.
   - 따라서 `Partial<RootState>` 사용은 허용하되, **테스트에 영향을 주는
     슬라이스는 반드시 명시**합니다.
6. 파생 데이터(예: `byId` 맵, 정렬 결과)는 테스트 내부에서 계산하지 말고
   fixtures에 명시적으로 작성합니다.
7. 동작 조건이 다른 케이스(예: 활성 탭, 권한 있음/없음)는 별도 fixture로
   만듭니다.
8. fixture 이름은 의도와 시나리오가 드러나게 구체적으로 짓습니다.
9. 테스트 가독성을 최우선으로 하며 중복은 허용합니다.
10. 외부 의존 값(예: `localStorage`, 시간, 랜덤)은 테스트에서 설정하되,
    fixture에는 그 영향이 반영된 결과만 둡니다.
11. 네트워크 응답, 상태, UI 조건은 서로 일치하도록 fixtures를 구성합니다.
12. fixtures 파일은 **해당 컴포넌트 디렉토리의 `__tests__/fixtures`**에 둡니다.
    - 예: `packages/second/src/routes/layouts/Sidebar/Nav/ErpExplorer/__tests__/fixtures`
    - 테스트에서는 해당 fixtures만 import합니다.
13. fixtures 분류:
    - `response.ts`: API 응답 모킹
    - `data.ts`: API 응답 이외의 데이터 모킹
    - `initialState.ts`: 상태(스토어) 모킹

#### fixtures 상세 예시

**1) `response.ts` (API 응답용 데이터)**

```ts
// fixtures/response.ts
import type { Menu, Program } from "@/types";

export const mockMenuData: Menu[] = [
  {
    createdAt: "2025-01-01",
    depth: 0,
    iconId: null,
    id: "menu-1",
    name: "루트 메뉴",
    parentMenuId: null,
    programId: null,
    sortOrder: 1,
    systemType: "MAIN",
    updatedAt: "2025-01-01",
    useYn: "Y",
  },
];

export const mockAccessibleProgramData: Program[] = [
  {
    accessYn: "Y",
    changeYn: "Y",
    exportYn: "Y",
    id: "program-1",
    name: "프로그램 1",
    path: "/program-1",
  },
];
```

**2) `data.ts` (API 응답 이외 데이터)**

```ts
// fixtures/data.ts
export const mockExpandedNodeIds = ["menu-root", "menu-folder-1"];

export const mockTabs = [
  {
    contentId: null,
    contentSource: null,
    contentType: null,
    id: "tab-1",
    name: "새 탭",
    path: null,
  },
];
```

**3) `initialState.ts` (스토어 상태)**

```ts
// fixtures/initialState.ts
import type { RootState } from "@/store";

export const stateWithNestedProgramActiveTab: Partial<RootState> = {
  auth: {
    hasToken: true,
    id: "test-user-id",
  },
  erp: {
    bookmark: { byId: {} },
    explorer: {
      byId: {
        "menu-program": {
          createdAt: "2025-01-01",
          depth: 1,
          disabled: false,
          id: "menu-program",
          isFolder: false,
          name: "중첩된 프로그램",
          parentId: "menu-root",
          programId: "nested-program-1",
          programName: "중첩된 프로그램",
          programSource: "/nested-program",
          sortOrder: 1,
          updatedAt: "2025-01-01",
        },
        "menu-root": {
          createdAt: "2025-01-01",
          depth: 0,
          disabled: false,
          id: "menu-root",
          isFolder: true,
          name: "",
          parentId: null,
          programId: null,
          programName: null,
          programSource: null,
          sortOrder: 1,
          updatedAt: "2025-01-01",
        },
      },
      error: null,
      isLoading: false,
      items: [
        {
          createdAt: "2025-01-01",
          depth: 0,
          disabled: false,
          id: "menu-root",
          isFolder: true,
          name: "",
          parentId: null,
          programId: null,
          programName: null,
          programSource: null,
          sortOrder: 1,
          updatedAt: "2025-01-01",
        },
        {
          createdAt: "2025-01-01",
          depth: 1,
          disabled: false,
          id: "menu-program",
          isFolder: false,
          name: "중첩된 프로그램",
          parentId: "menu-root",
          programId: "nested-program-1",
          programName: "중첩된 프로그램",
          programSource: "/nested-program",
          sortOrder: 1,
          updatedAt: "2025-01-01",
        },
      ],
      lastFetchedAt: null,
    },
  },
  workspace: {
    activeWorkspaceId: "workspace-1",
    draggingTab: null,
    tabsById: {
      "workspace-1": {
        activeTabId: "tab-1",
        tabs: [
          {
            contentId: "nested-program-1",
            contentSource: "/nested-program",
            contentType: "PROGRAM",
            id: "tab-1",
            name: "중첩된 프로그램",
            path: null,
          },
        ],
      },
    },
    workspaceTree: { children: [{ id: "workspace-1" }], id: "root-workspace" },
  },
};
```

#### 이벤트 처리

- `fireEvent` → 낮은 수준의 DOM 이벤트, 비권장
- `userEvent` → 실제 사용자의 입력과 클릭 동작을 시뮬레이션 (공식 권장)

```ts
await userEvent.type(input, "Hello");
await userEvent.click(button);
```

#### 접근성 중심

- role, aria-label 등 접근성 기준으로 요소 찾기
- 텍스트 기반보다 우선

#### Mock 최소화

- 네트워크 요청만 mock
- React 내부 훅, DOM API, 컴포넌트 내부 구현에 대해서는 mock 금지

#### Snapshot 테스트 금지

snapshot 테스트의 문제:

- 쉽게 깨짐
- 변경 원인을 추적하기 어려움
- 의미 없는 변경 검출 증가

스냅샷 대신 **사용자가 실제로 보게 되는 결과**를 명확히 검증하세요.

#### DnD 테스트 예외

##### 예외: react-dnd TestBackend 사용 시 handler id/data 속성 접근

react-dnd를 사용하는 컴포넌트에서 JSDOM 환경으로 실제 드래그 제스처를 재현하기
어려운 경우, `react-dnd-test-backend`의 `simulateBeginDrag`/`simulateHover`/
`simulateDrop` 호출을 허용합니다.

이때 드롭 타겟 식별을 위해 `data-drag-handler-id`, `data-drop-handler-id` 같은
data 속성 접근을 예외적으로 허용합니다.

**가이드:**

- 이 예외는 DnD 시뮬레이션 경로에 한정한다.
- handler id 자체(값/호출 여부)는 검증하지 않는다.
- 최종 검증은 사용자 관점 결과(UI 변화/저장 결과)로 한다.
- 예외를 사용한 코드 바로 위에 불가피한 이유를 주석으로 명시한다.

```ts
// ✅ jsdom에서는 실제 드래그 제스처를 재현하기 어려워 TestBackend 시뮬레이션을 사용한다.
const { dragHandlerId, dropHandlerId } = getHandlerIds(element);

await act(async () => {
  backend.simulateBeginDrag([dragHandlerId!]);
  backend.simulateHover([dropHandlerId!], { clientOffset: { x: 100, y: 0 } });
  backend.simulateDrop();
  backend.simulateEndDrag();
});

// Then: 사용자가 보는 트리/저장 결과를 검증한다.
expect(screen.getByText("항목 A")).toBeInTheDocument();
```

#### act() 직접 사용 금지

- `userEvent`, `fireEvent` 등을 사용할 때는 RTL이 자동 처리하므로 `act()`가 필요
  없습니다.

##### 예외: `renderHook` 사용 시

`renderHook`을 사용하여 커스텀 훅을 테스트할 때는 **예외적으로 `act()`를
사용해야 합니다**.

**이유:**

- 훅 테스트는 UI가 없거나 제한적이므로 `userEvent` 같은 사용자 이벤트를 사용할
  수 없습니다.
- 상태 업데이트 함수(`setState` 등)를 직접 호출해야 하는데, 이 경우 RTL이
  자동으로 `act()`를 처리하지 않습니다.
- 따라서 상태 업데이트 함수를 직접 호출할 때는 수동으로 `act()`로 감싸야
  합니다.

```ts
// ✅ renderHook에서 상태 업데이트 함수를 직접 호출할 때는 act() 필요
const { result } = renderHook(() => useNavSortType());

act(() => {
  result.current[1](SortType.NAME_DESC); // setState 함수 직접 호출
});

expect(result.current[0]).toBe(SortType.NAME_DESC);
```

```ts
// ✅ userEvent를 사용하는 경우는 act() 불필요 (RTL이 자동 처리)
await userEvent.click(button);
```

##### 예외: DnD 테스트에서 Redux store dispatch 직접 호출 시

DnD 라이브러리(dnd-kit 등)의 드래그 동작을 JSDOM에서 시뮬레이션하기 어려운 경우,
Redux store의 dispatch를 직접 호출하여 드래그 상태를 변경할 수 있습니다.

**이유:**

- JSDOM 환경에서 드래그 앤 드롭 이벤트를 완벽하게 시뮬레이션하기 어렵습니다.
- Redux store의 상태를 직접 변경하여 드래그 시작/드롭 동작을 테스트할 수
  있습니다.
- 이 경우 RTL이 자동으로 `act()`를 처리하지 않으므로 수동으로 감싸야 합니다.

```ts
// ✅ DnD 테스트에서 Redux store dispatch 직접 호출 시 act() 필요
await act(async () => {
  store.dispatch(tabDragStart({ tabId: "tab-b", workspaceId: "workspace-1" }));
});

await act(async () => {
  store.dispatch(tabDrop({ targetIndex: 0, targetWorkspaceId: "workspace-1" }));
});

// Then: 탭 순서가 변경된다
expect(screen.getAllByRole("tab")[0]).toHaveTextContent("Tab B");
```

#### 테스트는 시나리오 중심으로 작성

- "상황(Given) → 행동(When) → 결과(Then)" 순서로 작성하기
- 테스트 설명은 명확한 문장으로

```ts
describe("MyForm", () => {
  it("사용자가 이름을 입력하고 저장 버튼을 누르면 성공 메시지가 표시된다.", async () => {
    // Given
    renderWithTest(<MyForm />);

    // When
    await userEvent.type(
      screen.getByRole("textbox", { name: /이름/i }),
      "홍길동",
    );
    await userEvent.click(screen.getByRole("button", { name: /저장/i }));

    // Then
    expect(screen.getByText(/저장 완료/)).toBeInTheDocument();
  });
});
```

#### 테스트 케이스 이름 작성 기준

테스트 케이스 이름(`it()`의 첫 번째 인자)은 **사용자가 볼 수 있는 UI 변화나
사용자 경험**을 중심으로 작성해야 합니다.

##### ✅ 올바른 테스트 케이스 이름

- 사용자가 볼 수 있는 결과를 설명
- UI 변화나 사용자 경험을 중심으로 작성

```ts
// ✅ 좋은 예시
it("정렬 메뉴에서 다른 정렬 옵션을 선택하면 메뉴가 닫힌다", async () => {});
it("사용자가 이름을 입력하고 저장 버튼을 누르면 성공 메시지가 표시된다", async () => {});
it("날짜를 선택하면 해당 셀만 선택 상태가 변경된다", async () => {});
```

##### ❌ 잘못된 테스트 케이스 이름

- 함수 호출 여부를 언급하는 이름
- 내부 구현 세부사항을 언급하는 이름
- 사용자가 볼 수 없는 동작을 설명하는 이름

```ts
// ❌ 나쁜 예시
it("정렬 메뉴에서 다른 정렬 옵션을 선택하면 onAppActionChange가 호출되어야 함", async () => {});
it("버튼을 클릭하면 handleClick 함수가 호출되어야 함", async () => {});
it("상태가 변경되면 setState가 호출되어야 함", async () => {});
```

##### 테스트 케이스 이름 문장 형태

테스트 케이스 이름은 **확신을 가지는 문장 형태**로 작성해야 합니다.

- ❌ "~ 해야 함", "~ 되어야 함" 같은 불확실한 표현 사용 금지
- ✅ "~ 한다", "~ 된다" 같은 확신 있는 문장 형태로 작성

```ts
// ❌ 나쁜 예시 - 불확실한 표현
it("기본적으로 렌더링되어야 함", () => {});
it("정렬 버튼을 클릭하면 정렬 메뉴가 표시되어야 함", async () => {});

// ✅ 좋은 예시 - 확신 있는 표현
it("기본적으로 렌더링된다", () => {});
it("정렬 버튼을 클릭하면 정렬 메뉴가 표시된다", async () => {});
it("날짜를 선택하면 해당 셀만 선택 상태가 변경된다", async () => {});
```

**문장 패턴 예시:**

- `(~ 일때) ~ 하면 ~ 한다`
- `~ 하면 ~ 된다`
- `~ 한(된)다`
- `~ 일때 ~ 한(된)다`

##### 테스트 케이스 이름 작성 체크리스트

- [ ] 테스트 이름이 사용자가 볼 수 있는 UI 변화를 설명하는가?
- [ ] 테스트 이름에 함수 호출, 상태 변경 등 내부 구현이 언급되지 않았는가?
- [ ] 테스트 이름이 "~ 한다", "~ 된다" 같은 확신 있는 문장 형태로 작성되었는가?
- [ ] 테스트 이름에 "~ 해야 함", "~ 되어야 함" 같은 불확실한 표현이 없는가?
- [ ] 테스트 이름만 봐도 어떤 사용자 시나리오를 테스트하는지 알 수 있는가?

#### Vitest `useFakeTimers` 사용 시 주의사항

타이머/시간 기반 로직을 테스트할 때 `vi.useFakeTimers()`를 사용할 수 있습니다.
아래 규칙을 **반드시** 지켜주세요.

##### 테스트 단위 안에서만 fake timers 사용 및 `globalThis.jest` 설정

- 각 테스트에서 필요할 때만 `vi.useFakeTimers()`를 호출합니다.
- 테스트가 끝나면 반드시 `vi.useRealTimers()`로 복구합니다.
- `vi.useFakeTimers()`를 사용할 때는 React Testing Library가 `jest`의 타이머
  메서드를 호출할 수 있으므로, `globalThis.jest`에 vitest의 타이머 메서드를
  매핑하여 동기화 처리를 해야 합니다.
- 원칙적으로 전역 객체를 수정하지 않으며, **예외적으로** fake timers 동기화를
  위한 `globalThis.jest` 매핑만 허용합니다. 이 경우 **기존 값을 저장하고 테스트
  종료 시 반드시 복원**합니다.

```ts
let originalJest: typeof globalThis.jest | undefined;

beforeEach(() => {
  vi.useFakeTimers();
  originalJest = globalThis.jest;

  // @ts-expect-error jest 전역객체에 vitest를 덮어씌워서 testing-library가
  // fakeTimer의 동기화 처리를 위해 jest의 advanceTimersByTime 메서드를 호출할 때 vitest의
  // advanceTimersByTime가 대신 호출되도록 함
  globalThis.jest = {
    advanceTimersByTime: vi.advanceTimersByTime.bind(vi),
  };
});

afterEach(() => {
  vi.useRealTimers();
  globalThis.jest = originalJest;
});
```

##### Async 버전 타이머 실행 함수 사용

- React/React Query/Promise 기반 코드와 함께 사용할 때는
  - `vi.runAllTimersAsync()`
  - `vi.advanceTimersByTimeAsync(ms)`를 사용하고 `await`로 기다립니다.

```ts
await vi.advanceTimersByTimeAsync(1000);
```

##### `waitFor`와 fake timers를 같이 쓰지 않기

- `useFakeTimers()` 활성화 상태에서 `waitFor`를 사용하면 deadlock이 발생할 수
  있습니다.
- 가능하면 다음 패턴을 사용합니다.

```ts
// ❌ 권장하지 않음
await waitFor(() => {
  // ...
});

// ✅ 권장
await vi.runAllTimersAsync();
expect(...).toBeInTheDocument();
```

##### Promise/마이크로태스크는 타이머 advance만으로 즉시 처리되지 않을 수 있음

- 타이머 콜백 내부에서 Promise를 사용하는 경우,
  - `await vi.runAllTimersAsync();`
  - 그 후에 `expect(...)`를 수행하는 패턴을 사용합니다.
- 필요 시 한 번 더 `await Promise.resolve();` 또는 `await new Promise(setImmediate)`
  같은 "마이크로태스크 flush"를 넣을 수 있습니다.

##### 시간/Date 기반 로직은 `setSystemTime`으로 명시적으로 제어

- 테스트에서 현재 시간을 가정해야 할 때는

```ts
vi.setSystemTime(new Date("2025-01-01T00:00:00Z"));
```

- 시간을 진행시키고 싶다면 `advanceTimersByTimeAsync`로 이동시키고, 그 이후 DOM을
  검증합니다.

##### React Query처럼 타이머 많이 쓰는 라이브러리와 함께 사용할 때

- 테스트에서 예측 가능한 동작을 위해 필요하다면 QueryClient 기본 옵션에서
  retry/staleTime 등을 조정합니다.

```ts
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      staleTime: Infinity,
    },
  },
});
```

- 그 후 `vi.runAllTimersAsync()` + DOM 검증 패턴을 사용합니다.

##### `useFakeTimers` 환경에서 `userEvent` 사용 (⚠️ 중요)

- `vi.useFakeTimers()`가 사용되는 환경에서 `userEvent`를 사용할 때에는
  `userEvent.setup()`에 `delay: null` 옵션을 제공해야 합니다.
- 만약 타이머가 필요하다면 `advanceTimers`에 `vi.advanceTimersByTime`을
  전달해주세요.

```ts
// ❌ useFakeTimers 환경에서 문제 발생
const user = userEvent.setup();
await user.click(button); // 무한 루프나 타임아웃 발생 가능

// ✅ delay:null 옵션 제공
const user = userEvent.setup({ delay: null });
await user.click(button);

// timer가 필요할 경우
const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
```
