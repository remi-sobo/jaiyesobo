/**
 * The family pictures behind the slides, from the homeschool style guide. The
 * files are in the private bucket, never in this public repo. Each picture has
 * its left half empty for words, and its own background color, so the slides
 * around it use that same color.
 */
export type Art = { file: string; bg: string; ink: "cream" | "ink"; clip?: boolean };

export const ART = {
  cover: { file: "spinning-ball-and-paintbrush", bg: "EFBE4D", ink: "ink" },
  glance: { file: "looking-at-photos", bg: "49223C", ink: "cream" },
  math: { file: "climbing-to-the-star", bg: "172D20", ink: "cream", clip: true },
  english: { file: "reading-on-giant-books", bg: "193A29", ink: "cream" },
  science: { file: "riding-a-paper-airplane", bg: "4B203C", ink: "cream", clip: true },
  history: { file: "planting-the-flag", bg: "326D7E", ink: "cream" },
  art: { file: "coloring-the-giant-star", bg: "324E3F", ink: "cream", clip: true },
  music: { file: "making-a-video", bg: "15464C", ink: "cream" },
  pe: { file: "leaping-with-the-ball", bg: "E46939", ink: "ink", clip: true },
  money: { file: "podcast-and-market-stand", bg: "192943", ink: "cream", clip: true },
  life: { file: "helping-over-the-wall", bg: "CE6631", ink: "ink" },
  interests: { file: "opening-the-gift", bg: "16484E", ink: "cream", clip: true },
  faith: { file: "family-praying", bg: "EBBF6E", ink: "ink", clip: true },
  close: { file: "at-the-starting-line", bg: "EEC271", ink: "ink" },
} as const satisfies Record<string, Art>;
export type ArtKey = keyof typeof ART;

export const CREAM = "F5F0E8";
export const INK = "0F1F14";
export const GOLD = "E3B54F";
export const wordsOn = (a: Art) => (a.ink === "cream" ? CREAM : INK);
export const stillPath = (k: ArtKey) => `art/${ART[k].file}.jpg`;
export const clipPath = (k: ArtKey) => ((ART[k] as Art).clip ? `art/${ART[k].file}.mp4` : null);
