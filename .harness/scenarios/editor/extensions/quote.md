# Quote extension scenarios

## 목적

- Markdown blockquote prefix를 Live Preview에서 Obsidian처럼 숨기고 quote 표면을 렌더링한다.
- nesting depth, active source, code 문맥 제외를 유지한다.

## 기본 렌더링

1. `> quote`는 quote prefix를 숨기고 본문을 quote 표면으로 렌더링한다.
2. `>> nested`는 quote depth를 2로 렌더링한다.
3. quote 표면은 줄 단위 source range를 보존한다.
4. 빈 quote line은 quote block 연속성을 유지한다.

## source visibility

1. caret이 quote prefix 또는 본문 source range와 겹치면 해당 줄 원문을 표시한다.
2. selection이 여러 quote line과 겹치면 선택된 줄의 source를 표시한다.
3. source mode에서는 quote prefix를 숨기지 않는다.

## 제외 문맥

1. code block 내부의 `> quote`는 quote로 처리하지 않는다.
2. 4칸 이상 들여쓰기된 code 문맥의 `>`는 quote로 처리하지 않는다.
3. callout marker가 있는 quote line은 callout 확장과 소유권을 조율한다.
