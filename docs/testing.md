# Testing Guide

이 프로젝트의 테스트 코드는 React Testing Library의 철학과 권장 패턴을 기준으로
작성합니다.

## 기본 원칙

- Vitest를 테스트 러너로 사용합니다.
- React UI는 React Testing Library로 테스트합니다.
- 새로운 기능에는 관련 테스트를 함께 작성합니다.
- 중요한 사용자 흐름은 통합 테스트로 검증합니다.
- 단일 테스트에서 UI 변화로 검증하기 어렵거나 내부 구현 의존이 불가피하면,
  사용자 흐름 기준의 통합 테스트로 격상합니다.
- 테스트 코드도 기본 코드 컨벤션을 따른다.

## 사용자 관점 테스트

- 실제 사용자처럼 text, label, role 기준으로 요소를 찾습니다.
- UI 렌더링 결과를 기준으로 검증합니다.
- UI 내부 구현 state나 함수 호출 여부는 테스트하지 않습니다.
- 스타일 클래스명 변경 여부는 핵심 사용자 결과가 아니라면 테스트하지 않습니다.

### 비UI 계층 예외

- `repository`, `codec`, `adapter`, 순수 함수 유틸리티처럼 UI를 직접 가지지 않는
  계층은 내부 구현 의존 테스트를 일부 허용합니다.
- 가능하면 함수 내부 세부 구현보다 입력/출력, 에러 처리, 파일/스토리지 반영 결과
  같은 외부 계약을 먼저 검증합니다.
- 호출 횟수와 호출 순서 검증은 필요한 경우에만 최소화합니다.

## 쿼리 우선순위

요소를 찾을 때는 아래 순서를 우선합니다.

1. `getByRole`
2. `getByLabelText`
3. `getByPlaceholderText`
4. `getByText`
5. `getByTestId`

`getByTestId`는 마지막 수단으로 사용합니다.

## 비동기 처리

- 비동기 요소 검색에는 `findBy*`를 우선 사용합니다.
- `waitFor()`는 사용자가 볼 수 있는 DOM 변화, 조작 가능 여부 변화, 외부 이벤트
  콜백 준비처럼 특정 조건을 반복해서 확인해야 할 때만 사용합니다.
- 불필요한 `waitFor` 남용을 피합니다.

```ts
await user.click(expandButton);
expect(await screen.findByText("자식 노드")).toBeInTheDocument();
```

## Fixtures

1. 테스트에서 상태와 데이터를 조합하지 말고, 필요한 상태는 fixtures에 명시적으로
   정의합니다.
2. `initialState.ts`, `data.ts`, `response.ts`는 서로 import하지 않고 파일 단위로
   자기완결적으로 작성합니다.
3. fixture를 구성할 때 중간 객체와 helper 조합을 피하고, export되는 객체를 한눈에
   읽히도록 인라인으로 작성합니다.
4. `...baseState` 같은 spread 조합을 피합니다.
5. 테스트에 영향을 주는 상태 조각은 반드시 명시합니다.
6. 파생 데이터는 테스트 내부에서 계산하지 말고 fixtures에 명시적으로 작성합니다.
7. 동작 조건이 다른 케이스는 별도 fixture로 만듭니다.
8. fixture 이름은 의도와 시나리오가 드러나게 구체적으로 짓습니다.
9. 테스트 가독성을 최우선으로 하며 중복은 허용합니다.
10. 외부 의존 값은 테스트에서 설정하되, fixture에는 그 영향이 반영된 결과만 둡니다.
11. 네트워크 응답, 상태, UI 조건은 서로 일치하도록 구성합니다.
12. fixtures 파일은 해당 컴포넌트 또는 기능 디렉터리의 `__test__/fixtures`에 둡니다.

## 이벤트 처리

- 기본적으로 `userEvent`를 사용합니다.
- `fireEvent`는 낮은 수준의 DOM 이벤트가 필요할 때만 사용합니다.

```ts
await userEvent.type(input, "Hello");
await userEvent.click(button);
```

## Mock

- 네트워크 요청과 외부 경계만 mock합니다.
- React 내부 hook, DOM API, 컴포넌트 내부 구현 mock은 피합니다.

## Snapshot 테스트

Snapshot 테스트는 사용하지 않습니다. 대신 사용자가 실제로 보게 되는 결과를
명확히 검증합니다.

## `act()` 사용

- 일반적인 `userEvent`, `fireEvent` 사용에서는 RTL이 자동 처리하므로 `act()`를
  직접 사용하지 않습니다.
- `renderHook`에서 상태 업데이트 함수를 직접 호출할 때는 예외적으로 `act()`를
  사용합니다.
- DnD 라이브러리처럼 JSDOM에서 실제 제스처 재현이 어려워 store dispatch를 직접
  호출해야 할 때는 예외적으로 `act()`를 사용합니다.

## 테스트 케이스 이름

테스트 케이스 이름은 사용자가 볼 수 있는 UI 변화나 사용자 경험을 중심으로
작성합니다.

```ts
it("정렬 메뉴에서 다른 정렬 옵션을 선택하면 메뉴가 닫힌다", async () => {});
it("사용자가 이름을 입력하고 저장 버튼을 누르면 성공 메시지가 표시된다", async () => {});
it("날짜를 선택하면 해당 셀만 선택 상태가 변경된다", async () => {});
```

피해야 할 이름:

```ts
it("정렬 메뉴에서 다른 정렬 옵션을 선택하면 onAppActionChange가 호출되어야 함", async () => {});
it("버튼을 클릭하면 handleClick 함수가 호출되어야 함", async () => {});
it("상태가 변경되면 setState가 호출되어야 함", async () => {});
```

테스트 이름은 `~ 한다`, `~ 된다` 같은 확신 있는 문장 형태로 작성합니다.

## Fake Timers

- `vi.useFakeTimers()`는 필요한 테스트 단위 안에서만 사용합니다.
- 테스트가 끝나면 반드시 `vi.useRealTimers()`로 복구합니다.
- React/Promise 기반 코드와 함께 사용할 때는 `vi.runAllTimersAsync()` 또는
  `vi.advanceTimersByTimeAsync(ms)`를 사용합니다.
- fake timers 환경에서 `waitFor`를 함께 쓰지 않습니다.
- fake timers 환경에서 `userEvent`를 사용할 때는 `userEvent.setup({ delay: null })`
  또는 `advanceTimers` 옵션을 사용합니다.
