const ObsidianEmbedKind = {
  AUDIO: "AUDIO",
  FILE: "FILE",
  IMAGE: "IMAGE",
  NOTE: "NOTE",
  PDF: "PDF",
} as const;

type ObsidianEmbedKind =
  (typeof ObsidianEmbedKind)[keyof typeof ObsidianEmbedKind];

export type { ObsidianEmbedKind };
export default ObsidianEmbedKind;
