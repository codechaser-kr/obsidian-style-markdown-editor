# Tag extension scenarios

## 목적

- Obsidian tag 문법을 parser/editor 계약으로 분리한다.
- 본문 tag와 frontmatter tag metadata의 책임을 구분한다.

## 기본 인식

1. `#tag`는 tag range로 해석한다.
2. `#parent/child`는 nested tag로 해석한다.
3. `#123`처럼 숫자만 있는 token은 tag로 처리하지 않는다.
4. 단어 중간의 `abc#tag`는 tag로 처리하지 않는다.

## 제외 문맥

1. inline code 내부의 `#tag`는 tag로 처리하지 않는다.
2. code block 내부의 `#tag`는 tag로 처리하지 않는다.
3. URL fragment, heading marker, color code 같은 문맥의 `#`는 tag로 처리하지 않는다.
4. HTML attribute 내부의 `#tag`는 tag로 처리하지 않는다.

## editor 표시

1. Live Preview에서는 tag 표면을 렌더링한다.
2. source mode에서는 원문을 유지한다.
3. caret 또는 selection이 tag range와 겹치면 원문을 표시한다.
4. frontmatter tags는 frontmatter 확장의 metadata로 먼저 해석하고 필요 시 tag surface와 연결한다.
