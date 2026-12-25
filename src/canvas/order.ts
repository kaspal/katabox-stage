// Painter's order for axis-aligned solids of any size: a solid is behind another when they
// are apart along y, z or x and it is on the far side. Sorting by centres alone fails for
// tall bars next to wide trays.
import type { Vec2 } from "./math";
import type { Solid } from "./motion";

type Shape = Pick<Solid, "x" | "y" | "z" | "w" | "d" | "h">;
const EPS = 0.02;

/** 1: a is in front of b; -1: behind; 0: they overlap in space, so no order. */
export function infront(a: Shape, b: Shape, turned: boolean): number {
  if (a.z >= b.z + b.h - EPS) return 1;
  if (b.z >= a.z + a.h - EPS) return -1;
  const ay0 = a.y - a.d / 2, ay1 = a.y + a.d / 2, by0 = b.y - b.d / 2, by1 = b.y + b.d / 2;
  if (ay0 >= by1 - EPS) return 1;
  if (by0 >= ay1 - EPS) return -1;
  if (turned) {
    const ax0 = a.x - a.w / 2, ax1 = a.x + a.w / 2, bx0 = b.x - b.w / 2, bx1 = b.x + b.w / 2;
    if (ax0 >= bx1 - EPS) return 1;
    if (bx0 >= ax1 - EPS) return -1;
  }
  return 0;
}

/** Back to front. `project` limits the pairs to those that can overlap on screen. */
export function depthOrder<T extends Shape>(items: readonly T[], turned: boolean, project: (x: number, y: number, z?: number) => Vec2): T[] {
  const key = (p: Shape) => (turned ? p.x : 0) + p.y + p.z * 0.9;
  const list = [...items].sort((a, b) => key(a) - key(b));
  const n = list.length;
  const x0 = new Float64Array(n), x1 = new Float64Array(n), y0 = new Float64Array(n), y1 = new Float64Array(n);
  list.forEach((p, k) => {
    const w = p.w / 2, d = p.d / 2;
    x0[k] = project(p.x - w, p.y + d, p.z)[0];
    x1[k] = project(p.x + w, p.y - d, p.z)[0];
    y0[k] = project(p.x - w, p.y - d, p.z + p.h)[1];
    y1[k] = project(p.x + w, p.y + d, p.z)[1];
  });
  // behind[k]: how many solids must be painted before k; after[k]: which ones wait for k.
  const behind = new Int32Array(n);
  const after: number[][] = list.map(() => []);
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++) {
      if (x0[a]! >= x1[b]! || x0[b]! >= x1[a]! || y0[a]! >= y1[b]! || y0[b]! >= y1[a]!) continue;
      const o = infront(list[a]!, list[b]!, turned) || -1;
      if (o > 0) { after[b]!.push(a); behind[a]!++; }
      else { after[a]!.push(b); behind[b]!++; }
    }
  const out: T[] = [];
  const done = new Uint8Array(n);
  for (let left = n; left > 0; left--) {
    // The first free one in centre order; a cycle (solids passing through each other in a
    // move) is broken by taking the farthest.
    let pick = -1;
    for (let k = 0; k < n; k++) if (!done[k] && behind[k] === 0) { pick = k; break; }
    if (pick < 0) for (let k = 0; k < n; k++) if (!done[k]) { pick = k; break; }
    done[pick] = 1;
    out.push(list[pick]!);
    for (const q of after[pick]!) behind[q]!--;
  }
  return out;
}
