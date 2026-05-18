# Mermaid extension scenarios

## 목적

- `mermaid` language code block을 일반 code block과 구분한다.
- Mermaid 렌더러가 준비되지 않아도 code block source와 fallback surface를 유지한다.

## 인식

1. ` ```mermaid ` fence는 mermaid block으로 처리한다.
2. language 이름은 대소문자 차이를 허용한다.
3. 닫히지 않은 fence는 일반 원문으로 유지한다.
4. `mermaid`가 아닌 code block은 code block 확장이 소유한다.

## editor 표시

1. Live Preview에서는 mermaid diagram surface 또는 fallback preview를 렌더링한다.
2. source mode에서는 fence 원문을 유지한다.
3. caret 또는 selection이 mermaid block range와 겹치면 source를 표시한다.

## 보강 시나리오

1. 렌더러 로딩 실패는 editor 전체 렌더링을 중단하지 않는다.
2. renderer dependency는 패키지 공개 API와 별도로 옵션화할 수 있어야 한다.
3. large diagram도 viewport 밖에서는 불필요하게 재렌더링하지 않는다.
