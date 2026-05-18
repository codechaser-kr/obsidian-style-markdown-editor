# Internal link extension scenarios

## 목적

- Obsidian wiki link와 markdown internal link를 해석한다.
- 앱의 note index/store 의존은 resolver 또는 action으로 대체한다.

## Wiki link

1. `[[Note]]`는 internal link 표면으로 렌더링한다.
2. `[[Note|Alias]]`는 alias를 표시하고 target을 metadata로 보존한다.
3. `[[Note#Heading]]`은 heading subpath를 분리한다.
4. `[[Note#^block-id]]`는 block subpath를 분리한다.
5. escaped wiki link는 internal link로 처리하지 않는다.

## Markdown internal link

1. `[Alias](Note.md)`는 resolver가 내부 note로 판단하면 internal link 표면으로 렌더링한다.
2. `[Alias](https://example.com)`은 external link가 소유한다.
3. source mode에서는 markdown 원문을 유지한다.

## app-bound 대체

1. target 존재 여부는 앱 store import 없이 resolver 결과로 판단한다.
2. target 열기는 actions로만 호출한다.
3. missing note 표면은 패키지 내부 class와 CSS variable로 표현한다.

## source visibility

1. caret 또는 selection이 link source range와 겹치면 원문을 표시한다.
2. 한 줄의 여러 internal link는 활성 range만 source로 열린다.
3. inline code와 code block 내부 link는 처리하지 않는다.
