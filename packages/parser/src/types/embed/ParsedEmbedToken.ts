import type { ParsedEmbed } from "./ParsedEmbed";

type ParsedEmbedToken = ParsedEmbed & {
  from: number;
  to: number;
};

export type { ParsedEmbedToken };
