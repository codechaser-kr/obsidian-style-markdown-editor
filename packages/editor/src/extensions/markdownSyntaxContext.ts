import {
  findMarkdownSyntaxContextRanges,
  type MarkdownSyntaxContextRange,
} from "@codechaser-kr/obsidian-markdown-parser";
import { type EditorState, StateField } from "@codemirror/state";

const findContextRanges = (state: EditorState) =>
  findMarkdownSyntaxContextRanges(state.doc.toString());

export const markdownSyntaxContextRangesField = StateField.define<
  readonly MarkdownSyntaxContextRange[]
>({
  create: findContextRanges,
  update: (ranges, transaction) =>
    transaction.docChanged ? findContextRanges(transaction.state) : ranges,
});

export const getMarkdownSyntaxContextRanges = (state: EditorState) =>
  state.field(markdownSyntaxContextRangesField);
