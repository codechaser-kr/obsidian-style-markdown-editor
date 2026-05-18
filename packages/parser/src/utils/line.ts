interface LineInfo {
  from: number;
  number: number;
  text: string;
  to: number;
}

export function getLineInfos(markdown: string) {
  const lines: LineInfo[] = [];
  const parts = markdown.split("\n");
  let from = 0;

  for (let index = 0; index < parts.length; index += 1) {
    const text = parts[index] ?? "";
    const to = from + text.length;

    lines.push({
      from,
      number: index + 1,
      text,
      to,
    });

    from = to + 1;
  }

  return lines;
}

export type { LineInfo };
