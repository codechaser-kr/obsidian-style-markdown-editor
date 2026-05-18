# Comment extension scenarios

## 목적

- Obsidian comment 문법 `%%comment%%`를 Live Preview에서 숨김 또는 comment 표면으로 처리한다.
- table cell, inline syntax, source visibility와 충돌하지 않게 한다.

## 기본 렌더링

1. `%%comment%%`는 하나의 comment range로 해석한다.
2. 비활성 Live Preview에서는 comment source를 숨기거나 comment 표면으로 대체한다.
3. caret 또는 selection이 comment range와 겹치면 `%%comment%%` 원문을 표시한다.
4. 닫히지 않은 `%%comment`는 comment로 처리하지 않는다.

## 제외 문맥

1. inline code 내부의 `%%comment%%`는 comment로 처리하지 않는다.
2. code block 내부의 `%%comment%%`는 comment로 처리하지 않는다.
3. escaped marker는 comment delimiter로 사용하지 않는다.

## table 연계

1. 비활성 table cell 내부 comment는 table cell 표시 규칙과 함께 동작한다.
2. table cell 편집 모드에서는 comment 원문을 유지한다.
3. comment가 포함된 cell formatter가 pipe separator를 깨지 않는다.
