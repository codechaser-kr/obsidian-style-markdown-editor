# @codechaser-kr/obsidian-markdown-parser

## 1. 패키지 개요

Obsidian-flavored Markdown 문법을 해석하는 순수 parser 패키지입니다.

이 패키지는 MarkdownEditor 렌더링과 분리되어 있으며, 파일 시스템, 앱 store,
DOM, React에 접근하지 않습니다. 입력은 문자열과 필요한 context로 제한하고,
출력은 editor 패키지가 decoration/widget 생성에 사용할 수 있는 구조화된
데이터입니다.

parser는 하이브리드 구조를 전제로 합니다.

- Markdown 구조 경계는 CodeMirror/Lezer 생태계를 활용합니다.
- Obsidian 특화 문법은 패키지 내부 순수 함수 parser로 구현합니다.
- host 앱의 파일 확인, URL 변환, 열기 동작은 parser가 아니라 editor/host
  integration에서 처리합니다.

현재 1차 구현 범위는 아래 문법입니다.

- embed: `![[target#fragment|label]]`
- internal link: `[[target#fragment|alias]]`, `[label](target#fragment)`
- tag: `#tag`, `#nested/tag`

## 2. 패키지 구조

```text
src/
├─ index.ts
├─ parseEmbed.ts
├─ parseEmbed.test.ts
├─ parseInternalLink.ts
├─ parseInternalLink.test.ts
├─ parseTag.ts
├─ parseTag.test.ts
└─ types/
   ├─ index.ts
   ├─ embed/
   ├─ internalLink/
   └─ tag/
```

- `src/index.ts`: public API entry입니다.
- `src/parseEmbed.ts`: Obsidian embed source를 해석합니다.
- `src/parseInternalLink.ts`: wiki link와 Markdown local link를 해석합니다.
- `src/parseTag.ts`: Obsidian-style tag를 찾고 해석합니다.
- `src/types/`: parser public type을 도메인별로 관리합니다.

## 3. 테스트

- parser는 순수 함수 단위 테스트를 작성합니다.
- source range가 있는 parser는 `from`/`to`를 검증합니다.
- Obsidian 문법 edge case는 작고 독립적인 케이스로 추가합니다.
- host 앱 동작, 파일 존재 여부, UI 렌더링은 parser 테스트에서 다루지 않습니다.
