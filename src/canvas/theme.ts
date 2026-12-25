import { rgb, type RGB } from "./math";

export const FAMILIES = ["slab", "sand", "blue", "violet", "orange", "green", "yellow", "red", "slate"] as const;
export type Family = (typeof FAMILIES)[number];
export type Tone = "i" | "j" | "p" | "n";
export type ThemeName = "paper" | "ink";
/** Top, left side, right side, outline. */
export type Shades = [RGB, RGB, RGB, RGB];
export type StageTheme = {
  name: ThemeName;
  bg: RGB;
  bg2: RGB;
  grid: RGB;
  gridAlpha: number;
  shadow: RGB;
  shadowAlpha: number;
  ink: RGB;
  muted: RGB;
  pill: RGB;
  rim: number;
  /** Text on a solid. */
  label: RGB;
  /** Text on the dark slab. */
  onSlab: RGB;
  onTone: RGB;
  tone: Record<Tone, RGB>;
  fam: Record<Family, Shades>;
};

const shades = (...h: string[]) => h.map(rgb) as Shades;

export const THEMES: Record<ThemeName, StageTheme> = {
  paper: {
    name: "paper",
    bg: rgb("#f5efe3"), bg2: rgb("#fbf7ee"), grid: rgb("#cdbf9f"), gridAlpha: 0.55,
    shadow: [84, 60, 24], shadowAlpha: 0.3, ink: rgb("#2b2721"), muted: rgb("#645d50"), pill: rgb("#fffdf8"), rim: 0.85,
    label: rgb("#2b2721"), onSlab: rgb("#645d50"), onTone: rgb("#ffffff"),
    tone: { i: rgb("#176a61"), j: rgb("#a8481c"), p: rgb("#6a4bc4"), n: rgb("#2a64bd") },
    fam: {
      slab: shades("#fffdf8", "#ebe1cd", "#d8cab0", "#a69676"),
      sand: shades("#fffaf0", "#f1e7d5", "#d9cbb0", "#9d8d6d"),
      blue: shades("#dcebff", "#acd0f8", "#7fb1ea", "#4674ab"),
      violet: shades("#ece5ff", "#cabaff", "#a189ee", "#6a51b8"),
      orange: shades("#ffe3cc", "#ffbd8e", "#f0935a", "#ab5a24"),
      green: shades("#dbf5e0", "#a5e0b1", "#6fc486", "#35804b"),
      yellow: shades("#fff1c4", "#fbd878", "#e6b63f", "#96700f"),
      red: shades("#ffe0da", "#fcab9e", "#e5786a", "#a83f31"),
      slate: shades("#e6e8ee", "#bdc3d0", "#98a0b3", "#5d6579"),
    },
  },
  ink: {
    name: "ink",
    bg: rgb("#121317"), bg2: rgb("#1a1c21"), grid: rgb("#4a4f5a"), gridAlpha: 0.5,
    shadow: [0, 0, 0], shadowAlpha: 0.62, ink: rgb("#f3eee4"), muted: rgb("#aaa396"), pill: rgb("#26292f"), rim: 0.45,
    label: rgb("#1b1a18"), onSlab: rgb("#d5cec0"), onTone: rgb("#121317"),
    tone: { i: rgb("#5cc4b7"), j: rgb("#ffb066"), p: rgb("#b59cff"), n: rgb("#6aa8ff") },
    fam: {
      slab: shades("#363a43", "#282b32", "#1e2026", "#0c0d10"),
      sand: shades("#e9e2d4", "#bfb7a6", "#8c8474", "#39352d"),
      blue: shades("#b5d2ff", "#6da2f2", "#3f72c6", "#1b3763"),
      violet: shades("#d9ccff", "#a48bf7", "#6f55cb", "#33236e"),
      orange: shades("#ffcfab", "#f3965b", "#b9602b", "#5c2a0c"),
      green: shades("#aef0c4", "#52ca87", "#2a8f57", "#0f452a"),
      yellow: shades("#ffe9a3", "#f0c84c", "#b18d1c", "#574405"),
      red: shades("#ffbeb5", "#f27463", "#b53d2c", "#58170e"),
      slate: shades("#8d94a5", "#646b7c", "#474d5b", "#1c1f26"),
    },
  },
};
