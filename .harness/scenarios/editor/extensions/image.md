# Image extension scenarios

## 목적

- Markdown image와 Obsidian internal image embed를 resolver 기반 widget으로 렌더링한다.
- 호스트 앱의 attachment store 의존을 제거한다.

## Markdown image

1. `![alt](https://example.com/image.png)`는 image widget으로 렌더링한다.
2. `![alt](path.png "title")`은 alt, target, title을 분리한다.
3. angle bracket URL은 target 값으로 정규화한다.
4. external link 문법과 image 문법의 소유권을 분리한다.

## Obsidian image embed

1. `![[image.png]]`는 image embed widget으로 렌더링한다.
2. `![[image.png|300]]`은 width metadata로 해석한다.
3. `![[image.png|300x200]]`은 width와 height metadata로 해석한다.
4. missing attachment는 fallback 표면으로 렌더링한다.

## resize

1. resize handle drag가 완료되면 문서 source의 size syntax를 갱신한다.
2. drag 중 문서가 외부에서 변경되면 resize 작업을 취소한다.
3. title, angle URL, alias를 유지한 채 size syntax만 갱신한다.

## source visibility

1. caret 또는 selection이 image source range와 겹치면 원문을 표시한다.
2. source mode에서는 image widget을 만들지 않는다.
3. resolver 실패 또는 지연 중에도 editor 입력은 막히지 않는다.
