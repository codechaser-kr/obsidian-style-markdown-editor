export function isMarkdownSyntaxEscaped(markdown: string, index: number) {
  let backslashCount = 0;

  for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
    if (markdown[cursor] !== "\\") {
      break;
    }

    backslashCount += 1;
  }

  return backslashCount % 2 === 1;
}

export function isMarkdownDelimiterBoundary(
  markdown: string,
  startIndex: number,
  endMarkerIndex: number,
  marker: string,
) {
  if (marker.length !== 1) {
    return true;
  }

  const previousCharacter = markdown[startIndex - 1];
  const nextCharacter = markdown[endMarkerIndex + marker.length];

  return previousCharacter !== marker && nextCharacter !== marker;
}
