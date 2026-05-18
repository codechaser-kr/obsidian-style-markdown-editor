# External link extension scenarios

## 목적

- Markdown external link 문법을 Obsidian Live Preview처럼 label 중심으로 표시한다.
- URL, title, angle bracket, nested parentheses를 source range로 보존한다.

## 기본 렌더링

1. `[label](https://example.com)`은 `label`만 link 표면으로 렌더링한다.
2. `[label](https://example.com "title")`은 title을 source metadata로 보존한다.
3. `<https://example.com>`은 autolink 표면으로 렌더링한다.
4. `obsidian://open?vault=demo` 같은 Obsidian URI도 external link로 처리한다.

## source visibility

1. caret이 link source range 안에 있으면 `[label](url)` 원문을 표시한다.
2. selection이 label 또는 URL range와 겹치면 전체 link source를 표시한다.
3. 한 줄에 여러 link가 있을 때 활성 link만 source로 열린다.

## edge case

1. URL 안의 nested parentheses는 닫힘 괄호 계산을 깨지 않는다.
2. escaped bracket은 link delimiter로 사용하지 않는다.
3. inline code와 code block 내부의 link 문법은 external link로 처리하지 않는다.
4. image 문법 `![alt](url)`은 image 확장이 소유한다.
