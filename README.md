# Obsidian Style Markdown Editor

`hakakorea_second_frontend`의 MarkdownEditor를 독립 패키지로 분리하기 위한 모노레포입니다.

## Workspace

- `packages/editor`: 배포 대상 패키지
- `packages/parser`: Obsidian Markdown 문법 해석용 순수 parser 패키지
- `apps/demo`: 패키지 동작 확인용 Vite demo

## Scripts

```sh
yarn install
yarn typecheck
yarn build
yarn test
yarn demo
```
