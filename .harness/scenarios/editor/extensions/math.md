# Math extension scenarios

## 목적

- inline math와 block math를 구분하고 source range를 안정적으로 제공한다.
- 렌더러 의존성은 후속 구현에서 결정하되 parser/editor 계약을 먼저 고정한다.

## Inline math

1. `$x + y$`는 inline math range로 해석한다.
2. 닫히지 않은 `$x + y`는 math로 처리하지 않는다.
3. escaped dollar는 delimiter로 사용하지 않는다.
4. code 문맥 내부의 `$x$`는 math로 처리하지 않는다.

## Block math

1. `$$`로 시작하고 `$$`로 닫히는 block은 block math로 처리한다.
2. block math 내부 줄은 inline syntax 확장이 소유하지 않는다.
3. 닫히지 않은 block math는 원문을 유지한다.

## editor 표시

1. Live Preview에서는 math 표면을 렌더링한다.
2. source mode에서는 원문을 유지한다.
3. caret 또는 selection이 math range와 겹치면 원문을 표시한다.
