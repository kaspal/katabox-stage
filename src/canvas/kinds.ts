// An app's own kinds of pieces. The stage knows nothing about them but this: it moves them
// from pose to pose like everything else, orders them by depth together with the solids, and
// asks the kind to draw them. Nothing here is used unless a pose has `custom` pieces.
import type { Camera } from "./camera";
import { boundsOf, clamp, easeInOut, hull, lerp, type Vec2 } from "./math";
import type { StageTheme } from "./theme";

/** A piece of an app's own kind. Any further field belongs to the kind; numbers and lists of
 * numbers move by themselves, everything else changes at once (or as `blend` says). */
export type Custom = {
  id: string;
  kind: string;
  /** Centre on the floor plane and height of the underside, in world units. */
  x: number;
  y: number;
  z?: number;
  /** Its size, for the depth order; a point if left out. */
  w?: number;
  d?: number;
  h?: number;
  /** 0 to 1. */
  a?: number;
  /** Below the solids (< 0), among them (0, by depth), or over them (> 0). */
  layer?: number;
  /** `Stage.hit` finds it. */
  on?: boolean;
  /** Delay and duration in ms, height of the arc on the way. */
  dl?: number;
  du?: number;
  hop?: number;
  /** Where a new one comes from, and where one that leaves goes to. */
  enter?: object;
  exit?: object;
};
export type LiveCustom<T extends Custom = Custom> = T & { z: number; a: number; gone?: boolean };

export type KindContext = {
  g: CanvasRenderingContext2D;
  cam: Camera;
  theme: StageTheme;
  /** 0 isometric to 1 from above. */
  v: number;
  /** Device pixels per CSS pixel. */
  q: number;
  w: number;
  h: number;
  /** Time of the picture in ms: it only runs while the stage draws. */
  clock: number;
  /** No motion of its own (reduced motion, pictures). */
  still: boolean;
};

export type Kind<T extends Custom = Custom> = {
  draw: (c: KindContext, p: LiveCustom<T>) => void;
  /** Drawn before everything of the same layer. */
  shadow?: (c: KindContext, p: LiveCustom<T>) => void;
  /** Its outline on screen. */
  bounds: (p: LiveCustom<T>, c: Pick<KindContext, "cam" | "v" | "w" | "h">) => Vec2[];
  /** How far a point is from it in px, 0 on it; null if not near. Without this, `bounds` decide. */
  hit?: (p: LiveCustom<T>, c: Pick<KindContext, "cam" | "v" | "w" | "h">, at: Vec2) => number | null;
  /** The state between two poses, `t` already eased. */
  blend?: (from: LiveCustom<T>, to: LiveCustom<T>, t: number) => LiveCustom<T>;
  /** It goes on moving while the picture stands (traffic): the stage then keeps drawing. */
  live?: (p: LiveCustom<T>) => boolean;
};
// The registry holds kinds of many types; each one only ever gets pieces of its own.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Kinds = Record<string, Kind<any>>;

/** Numbers and lists of numbers of the same length (points, colours) move, the rest changes. */
export function blendValue(a: unknown, b: unknown, t: number): unknown {
  if (typeof a === "number" && typeof b === "number") return lerp(a, b, t);
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return b.map((v, k) => blendValue(a[k], v, t));
  return b;
}
const FIXED = new Set(["id", "kind", "layer", "on", "dl", "du", "hop", "enter", "exit", "gone"]);
export function blendCustom(a: LiveCustom, b: LiveCustom, t: number): LiveCustom {
  const n = { ...b } as Record<string, unknown>;
  for (const key of Object.keys(b)) if (!FIXED.has(key)) n[key] = blendValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], t);
  return n as LiveCustom;
}

/** The part of `Motion` that moves custom pieces. */
export class CustomMotion {
  now = new Map<string, LiveCustom>();
  private moves: [LiveCustom, LiveCustom][] = [];
  kinds: Kinds = {};

  /** Returns when the last one arrives, in ms. */
  to(list: readonly Custom[], ms: number): number {
    let end = ms;
    const seen = new Set<string>();
    const was = this.now;
    this.moves = list.map((p) => {
      seen.add(p.id);
      const b = { z: 0, a: 1, ...p } as LiveCustom, old = was.get(p.id);
      end = Math.max(end, ms === 0 ? 0 : (p.dl ?? 0) + (p.du ?? ms));
      return [old && old.kind === p.kind ? old : ({ ...b, a: 0, ...p.enter } as LiveCustom), b];
    });
    for (const [id, a] of was) if (!seen.has(id)) this.moves.push([a, { ...a, a: 0, ...a.exit, gone: true, dl: 0, du: Math.min(ms, 260), hop: 0 } as LiveCustom]);
    return end;
  }
  step(t: number, dur: number, done: boolean) {
    this.now = new Map();
    for (const [a, b] of this.moves) {
      const q = done ? 1 : clamp((t - (b.dl ?? 0)) / (b.du ?? (dur || 1)));
      if (q >= 1) {
        if (!b.gone) this.now.set(b.id, b);
        continue;
      }
      const e = easeInOut(q), n = (this.kinds[b.kind]?.blend ?? blendCustom)(a, b, e);
      if (b.hop) n.z += b.hop * Math.sin(Math.PI * e);
      this.now.set(b.id, n);
    }
    if (done) this.moves = [];
  }
  clear() {
    this.now.clear();
    this.moves = [];
  }
}

/** Distance of a point from an outline: 0 inside, else px to its nearest edge. */
export function distanceTo(pts: readonly Vec2[], [x, y]: Vec2): number {
  if (!pts.length) return Infinity;
  const p = hull(pts);
  if (p.length < 3) {
    const b = boundsOf(pts);
    return Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h));
  }
  let inside = true, best = Infinity;
  for (let k = 0; k < p.length; k++) {
    const [ax, ay] = p[k]!, [bx, by] = p[(k + 1) % p.length]!, ex = bx - ax, ey = by - ay;
    if (ex * (y - ay) - ey * (x - ax) < 0) inside = false;
    const u = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1));
    best = Math.min(best, Math.hypot(ax + ex * u - x, ay + ey * u - y));
  }
  return inside ? 0 : best;
}
