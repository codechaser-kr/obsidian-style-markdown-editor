# Markdown Editor Escape Extension Scenario

## 책임 범위

- Markdown escape 표면은 `extensions/escape/`가 소유한다.
- escape 확장은 escaped 문자의 `cm-escape cm-hmd-escape-char` 표면과 source 보기의 `cm-formatting-escape cm-hmd-escape-backslash` 표면을 제공한다.
- bold, italic, highlight 같은 개별 문법 확장은 escape 여부만 참조하고 escape 표면을 직접 만들지 않는다.

## 기본 표시

1. `\*기울임\*`은 backslash를 숨기고 escaped 문자 `*`를 `cm-escape cm-hmd-escape-char` 표면으로 표시한다.
2. `\*\*굵게\*\*`은 네 개의 escaped 문자 `*`를 각각 `cm-escape cm-hmd-escape-char` 표면으로 표시한다.
3. escape 표면은 대상 문법 위젯을 만들지 않는다.

## 활성 source 표시

1. 커서가 escaped source 범위 안으로 들어오면 각 escaped 문자 앞의 backslash를 `cm-formatting-escape cm-hmd-escape-backslash` 표면으로 표시한다.
2. 커서가 escaped source 범위 밖으로 나가면 backslash 표면을 숨긴다.
3. selection이 escaped source 범위와 겹치면 source 보기 상태를 유지한다.
4. 마우스 버튼을 누른 채 드래그 selection 중일 때는 source를 열지 않고, 마우스 버튼을 놓은 뒤 selection이 확정되면 source를 연다.
5. 다중 커서가 여러 escaped source 범위에 들어가면 해당 escaped source를 모두 source 보기 상태로 연다.

## 비대상 문맥 제외

1. inline code 내부 escape는 escape 표면을 만들지 않는다.
2. fenced code block 내부 escape는 escape 표면을 만들지 않는다.
3. HTML block 내부 escape는 escape 표면을 만들지 않는다.

## 테이블 셀

1. 비활성 테이블 셀의 escaped emphasis marker도 같은 escape 표면으로 렌더링한다.
