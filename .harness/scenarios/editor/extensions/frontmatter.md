# Frontmatter extension scenarios

## 목적

- 문서 시작 위치의 YAML frontmatter block을 구조 문법으로 해석한다.
- frontmatter 안의 tags 값을 tag 확장과 연동 가능한 metadata로 제공한다.

## block 인식

1. 문서 첫 줄의 `---`로 시작하고 다음 `---`로 닫히는 영역을 frontmatter로 처리한다.
2. 문서 중간의 `---` block은 frontmatter로 처리하지 않는다.
3. 닫히지 않은 frontmatter는 일반 텍스트로 유지한다.
4. code block 내부의 `---`는 frontmatter로 처리하지 않는다.

## tags metadata

1. `tags: tag`는 단일 tag metadata로 해석한다.
2. `tags: [a, b]`는 inline list metadata로 해석한다.
3. block list 형태의 tags도 metadata로 해석한다.
4. frontmatter tag는 본문 tag 표면과 별도 source range를 갖는다.

## editor 표시

1. Live Preview에서는 frontmatter block을 접거나 metadata 표면으로 표시할 수 있다.
2. source mode에서는 YAML 원문을 유지한다.
3. caret 또는 selection이 frontmatter range와 겹치면 원문 편집을 보장한다.
