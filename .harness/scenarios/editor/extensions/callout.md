# Callout extension scenarios

## 목적

- Obsidian callout 문법을 blockquote 기반 확장으로 해석한다.
- source 문자열은 유지하고, Live Preview에서는 callout type, title, fold state를 구분한 표면을 제공한다.

## 기본 렌더링

1. `> [!note]`는 note callout으로 렌더링한다.
2. `> [!warning] 제목`은 warning callout과 제목을 분리해 렌더링한다.
3. type은 대소문자를 구분하지 않고 표준 type 이름으로 정규화한다.
4. 지원하지 않는 type은 Obsidian 기본 fallback type으로 처리한다.
5. callout 본문은 quote 문법과 충돌하지 않고 callout 내부 콘텐츠로 렌더링한다.

## 접힘 상태

1. `> [!note]+`는 펼쳐진 foldable callout으로 처리한다.
2. `> [!note]-`는 접힌 foldable callout으로 처리한다.
3. 접힌 callout은 제목 영역을 유지하고 본문 표시를 숨긴다.
4. fold marker는 source range 안에 caret 또는 selection이 있을 때 원문으로 표시한다.

## 중첩과 제외 문맥

1. callout 내부의 list, bold, link 같은 하위 문법은 기존 확장 규칙대로 동작한다.
2. 중첩 quote 안의 callout은 quote depth를 유지한다.
3. code block 내부의 `> [!note]`는 callout으로 처리하지 않는다.

## 보강 시나리오

1. parser는 callout marker, type, fold marker, title, body range를 분리해 제공한다.
2. editor는 quote 확장과 callout 확장이 같은 line range를 중복 장식하지 않게 한다.
3. source mode에서는 callout widget을 만들지 않고 원문을 유지한다.
