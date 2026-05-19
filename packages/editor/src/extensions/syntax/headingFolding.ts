import {
  findCodeBlockRanges,
  hasMarkdownSyntaxContextOverlap,
} from "@codechaser-kr/obsidian-markdown-parser";
import {
  type Extension,
  type Range,
  StateEffect,
  StateField,
} from "@codemirror/state";
import { Decoration, EditorView, WidgetType } from "@codemirror/view";

interface HeadingFoldingState {
  decorations: ReturnType<typeof Decoration.set>;
  foldedLineFroms: ReadonlySet<number>;
  infos: readonly HeadingInfo[];
}
interface HeadingInfo {
  collapseEndLineNumber: number;
  content: string;
  from: number;
  leading: string;
  level: number;
  lineNumber: number;
  to: number;
}

class HeadingFoldPlaceholderWidget extends WidgetType {
  constructor(private readonly lineFrom: number) {
    super();
  }

  eq(other: HeadingFoldPlaceholderWidget) {
    return other.lineFrom === this.lineFrom;
  }

  toDOM() {
    const element = document.createElement("span");
    element.className =
      "cm-foldPlaceholder markdown-editor-fold-placeholder";
    element.contentEditable = "false";
    element.dataset.markdownEditorFoldLineFrom = String(this.lineFrom);
    element.setAttribute("aria-label", "접힌 헤딩 펼치기");
    element.setAttribute("role", "button");
    element.tabIndex = 0;
    element.textContent = "…";

    return element;
  }

  ignoreEvent() {
    return false;
  }
}

class HeadingFoldToggleWidget extends WidgetType {
  constructor(
    private readonly lineFrom: number,
    private readonly collapsed: boolean,
  ) {
    super();
  }

  eq(other: HeadingFoldToggleWidget) {
    return (
      other.lineFrom === this.lineFrom && other.collapsed === this.collapsed
    );
  }

  toDOM() {
    const wrapper = document.createElement("div");
    wrapper.className = this.collapsed
      ? "cm-fold-indicator markdown-editor-fold-indicator is-collapsed"
      : "cm-fold-indicator markdown-editor-fold-indicator";
    wrapper.contentEditable = "false";
    wrapper.dataset.markdownEditorFoldLineFrom = String(this.lineFrom);
    wrapper.setAttribute("aria-expanded", this.collapsed ? "false" : "true");
    wrapper.setAttribute(
      "aria-label",
      this.collapsed ? "헤딩 펼치기" : "헤딩 접기",
    );
    wrapper.setAttribute("role", "button");
    wrapper.tabIndex = 0;

    const indicator = document.createElement("div");
    indicator.className = this.collapsed
      ? "collapse-indicator collapse-icon is-collapsed"
      : "collapse-indicator collapse-icon";

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "svg-icon right-triangle");
    svg.setAttribute("fill", "none");
    svg.setAttribute("height", "24");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "24");
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M3 8L12 17L21 8");

    svg.appendChild(path);
    indicator.appendChild(svg);
    wrapper.appendChild(indicator);

    return wrapper;
  }

  ignoreEvent() {
    return false;
  }
}

const HEADING_LINE_PATTERN = /^(?<leading> {0,3})(?<marks>#{1,6})(?<rest>.*)$/;

const toggleHeadingFoldEffect = StateEffect.define<number>();

const headingFoldingField = StateField.define<HeadingFoldingState>({
  create: (state) => createHeadingFoldingState(state, new Set()),
  update: (value, transaction) => {
    const toggleEffects = transaction.effects.filter((effect) =>
      effect.is(toggleHeadingFoldEffect),
    );

    if (!transaction.docChanged && toggleEffects.length === 0) {
      return value;
    }

    const infos = scanHeadingInfos(transaction.state);
    const foldedLineFroms = new Set<number>();

    for (const lineFrom of value.foldedLineFroms) {
      foldedLineFroms.add(
        transaction.docChanged
          ? transaction.changes.mapPos(lineFrom)
          : lineFrom,
      );
    }

    for (const effect of toggleEffects) {
      if (!effect.is(toggleHeadingFoldEffect)) {
        continue;
      }

      if (foldedLineFroms.has(effect.value)) {
        foldedLineFroms.delete(effect.value);
      } else {
        foldedLineFroms.add(effect.value);
      }
    }

    return createHeadingFoldingState(
      transaction.state,
      normalizeFoldedLineFroms(foldedLineFroms, infos),
      infos,
    );
  },
  provide: (field) =>
    EditorView.decorations.from(field, (value) => value.decorations),
});

function buildCollapsedRanges(
  state: EditorView["state"],
  infos: readonly HeadingInfo[],
  foldedLineFroms: ReadonlySet<number>,
) {
  const ranges: Array<Pick<HeadingInfo, "from" | "to">> = [];

  for (const lineFrom of Array.from(foldedLineFroms).sort(
    (left, right) => left - right,
  )) {
    const info = infos.find((candidate) => candidate.from === lineFrom);

    if (
      !info ||
      info.leading.length > 0 ||
      !info.content ||
      info.collapseEndLineNumber <= info.lineNumber
    ) {
      continue;
    }

    ranges.push({
      from: state.doc.line(info.lineNumber + 1).from,
      to: state.doc.line(info.collapseEndLineNumber).to,
    });
  }

  return ranges;
}

function buildHeadingFoldingDecorations(
  state: EditorView["state"],
  infos: readonly HeadingInfo[],
  foldedLineFroms: ReadonlySet<number>,
) {
  const collapsedRanges = buildCollapsedRanges(state, infos, foldedLineFroms);
  const decorations: Array<Range<Decoration>> = [];

  for (const info of infos) {
    if (
      collapsedRanges.some(
        (range) => info.from >= range.from && info.to <= range.to,
      )
    ) {
      continue;
    }

    if (info.leading.length > 0 || !info.content) {
      continue;
    }

    const isCollapsed = foldedLineFroms.has(info.from);

    decorations.push(
      Decoration.widget({
        side: -1,
        widget: new HeadingFoldToggleWidget(info.from, isCollapsed),
      }).range(info.from),
    );

    if (isCollapsed && info.collapseEndLineNumber > info.lineNumber) {
      decorations.push(
        Decoration.replace({
          widget: new HeadingFoldPlaceholderWidget(info.from),
        }).range(
          state.doc.line(info.lineNumber + 1).from - 1,
          state.doc.line(info.collapseEndLineNumber).to,
        ),
      );
    }
  }

  return Decoration.set(decorations, true);
}

function createHeadingFoldingState(
  state: EditorView["state"],
  foldedLineFroms: ReadonlySet<number>,
  infos = scanHeadingInfos(state),
): HeadingFoldingState {
  return {
    decorations: buildHeadingFoldingDecorations(state, infos, foldedLineFroms),
    foldedLineFroms,
    infos,
  };
}

function finalizeHeadingInfos(
  infos: HeadingInfo[],
  lastLineNumber: number,
): HeadingInfo[] {
  const nextHeadingByLevel: Array<HeadingInfo | null> = Array.from(
    { length: 6 },
    () => null,
  );

  for (let index = infos.length - 1; index >= 0; index -= 1) {
    const info = infos[index]!;
    const levelIndex = info.level - 1;
    let nextBoundary: HeadingInfo | null = null;

    for (
      let candidateLevelIndex = 0;
      candidateLevelIndex <= levelIndex;
      candidateLevelIndex += 1
    ) {
      const candidate = nextHeadingByLevel[candidateLevelIndex];

      if (
        candidate &&
        (!nextBoundary || candidate.lineNumber < nextBoundary.lineNumber)
      ) {
        nextBoundary = candidate;
      }
    }

    info.collapseEndLineNumber = nextBoundary
      ? nextBoundary.lineNumber - 1
      : lastLineNumber;
    nextHeadingByLevel[levelIndex] = info;
  }

  return infos;
}

function getHeadingFoldLineFrom(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return null;
  }

  const foldTarget = target.closest<HTMLElement>(
    ".markdown-editor-fold-indicator, .markdown-editor-fold-placeholder",
  );
  const rawLineFrom = foldTarget?.dataset.markdownEditorFoldLineFrom;

  if (!rawLineFrom) {
    return null;
  }

  const lineFrom = Number(rawLineFrom);

  return Number.isFinite(lineFrom) ? lineFrom : null;
}

function getHeadingInfo(
  lineText: string,
  lineFrom: number,
  lineNumber: number,
): HeadingInfo | null {
  const match = HEADING_LINE_PATTERN.exec(lineText);

  if (!match?.groups) {
    return null;
  }

  const leading = match.groups.leading ?? "";
  const marks = match.groups.marks ?? "";
  const rest = match.groups.rest ?? "";

  if (rest && !/^[ \t]/.test(rest)) {
    return null;
  }

  const spacing = rest.match(/^[ \t]*/)?.[0] ?? "";
  const content = rest.slice(spacing.length);

  return {
    collapseEndLineNumber: lineNumber,
    content,
    from: lineFrom,
    leading,
    level: marks.length,
    lineNumber,
    to: lineFrom + lineText.length,
  };
}

function normalizeFoldedLineFroms(
  foldedLineFroms: ReadonlySet<number>,
  infos: readonly HeadingInfo[],
) {
  const normalizedLineFroms = new Set<number>();

  for (const lineFrom of foldedLineFroms) {
    const info = infos.find((candidate) => candidate.from === lineFrom);

    if (info && info.leading.length === 0 && info.content) {
      normalizedLineFroms.add(lineFrom);
    }
  }

  return normalizedLineFroms;
}

function scanHeadingInfos(state: EditorView["state"]) {
  const codeBlocks = findCodeBlockRanges(state.doc.toString());
  const infos: HeadingInfo[] = [];

  for (let lineNumber = 1; lineNumber <= state.doc.lines; lineNumber += 1) {
    const line = state.doc.line(lineNumber);

    if (hasMarkdownSyntaxContextOverlap(codeBlocks, line.from, line.to)) {
      continue;
    }

    const info = getHeadingInfo(line.text, line.from, line.number);

    if (info) {
      infos.push(info);
    }
  }

  return finalizeHeadingInfos(infos, state.doc.lines);
}

const headingFoldingEventHandlers = EditorView.domEventHandlers({
  mousedown: (event) => {
    const lineFrom = getHeadingFoldLineFrom(event.target);

    if (lineFrom === null) {
      return false;
    }

    event.preventDefault();

    return true;
  },
  click: (event, view) => {
    const lineFrom = getHeadingFoldLineFrom(event.target);

    if (lineFrom === null) {
      return false;
    }

    event.preventDefault();
    view.dispatch({
      effects: toggleHeadingFoldEffect.of(lineFrom),
    });

    return true;
  },
  keydown: (event, view) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return false;
    }

    const lineFrom = getHeadingFoldLineFrom(event.target);

    if (lineFrom === null) {
      return false;
    }

    event.preventDefault();
    view.dispatch({
      effects: toggleHeadingFoldEffect.of(lineFrom),
    });

    return true;
  },
});

export const headingFoldingExtension = (): Extension => [
  headingFoldingField,
  headingFoldingEventHandlers,
];
