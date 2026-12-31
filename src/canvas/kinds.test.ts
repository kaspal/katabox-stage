// The hook for an app's own kinds. A canvas that writes down every call shows that scenes
// without custom pieces are drawn exactly as they were.
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blendCustom, distanceTo, type Custom, type Kind, type LiveCustom } from "./kinds";
import { Motion } from "./motion";
import { Stage, type StageOptions } from "./stage";
import { THEMES } from "./theme";
import type { Pose, Shot } from "./types";

/** A 2D context that records: every method call and every property set, as text. */
export function recorder(log: string[]) {
  const text = (v: unknown): string => (typeof v === "number" ? v.toFixed(3) : typeof v === "object" && v ? "obj" : String(v));
  const own: Record<string | symbol, unknown> = {};
  return new Proxy(own, {
    get: (t, key) => {
      if (key in t) return t[key];
      if (key === "measureText") return () => ({ width: 10 });
      return (...a: unknown[]) => {
        log.push(`${String(key)}(${a.map(text).join()})`);
        return key === "createLinearGradient" || key === "createRadialGradient" ? { addColorStop: (o: number, c: string) => log.push(`stop(${o.toFixed(3)},${c})`) } : undefined;
      };
    },
    set: (t, key, v) => { t[key] = v; log.push(`${String(key)}=${text(v)}`); return true; },
  }) as unknown as CanvasRenderingContext2D;
}
const canvas = (log: string[]) => ({ clientWidth: 800, clientHeight: 500, width: 0, height: 0, getContext: () => recorder(log) }) as unknown as HTMLCanvasElement;

let frames: FrameRequestCallback[] = [];
let now = 0;
const run = (ms: number) => { for (const end = now + ms; now < end; ) { now += 16; const f = frames; frames = []; for (const q of f) q(now); } };
beforeEach(() => {
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
});
afterEach(() => vi.unstubAllGlobals());

const shot: Shot = { box: [-1, 6, -2, 2, 0, 1], flat: "top", yaw: 45, room: [20, 20, 20, 20], text: null };
const plain: Pose[] = [
  { pieces: { floor: { x: 2, y: 0, w: 8, d: 4, h: 0.1, flat: true }, a: { x: 0, y: 0, t: "4" }, b: { x: 1.1, y: 0, t: "7", f: "orange" }, c: { x: 3, y: 1, h: 2, f: "blue" } }, pins: [{ id: "i", x: 0, y: 0.7, t: "i", c: "i" }], tags: [{ id: "n", x: 0, y: -1, t: "row" }], edges: [{ id: "e", a: "a", b: "c", t: "3" }], lines: [{ id: "l", pts: [[0, 0, 0], [3, 1, 0]], c: "j", under: true }] },
  { pieces: { a: { x: 1.1, y: 0, t: "4", hop: 1 }, b: { x: 0, y: 0, t: "7", glow: 1 } }, call: { at: "a", t: "swap" } },
];
function film(poses: Pose[], o: Partial<StageOptions> = {}) {
  const log: string[] = [];
  vi.stubGlobal("document", { createElement: () => canvas(log) });
  const s = new Stage(canvas(log), { theme: "paper", view: "iso", scale: 1, ...o });
  s.setShot(shot);
  for (const p of poses) { s.show(p); run(900); }
  s.setView("2d");
  run(1200);
  return { s, log };
}

const drawn: LiveCustom[] = [];
type Lamp = Custom & { lit: number; note?: string; pts?: number[][] };
const lamp: Kind<Lamp> = {
  draw: (_, p) => { drawn.push(p); },
  bounds: (p, { cam }) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => cam.project(p.x + a! * 0.5, p.y + b! * 0.5, p.z)),
  live: (p) => p.note === "run",
};
const kinds = { lamp };
const L = (id: string, x: number, o: Partial<Lamp> = {}): Lamp => ({ id, kind: "lamp", x, y: 0, w: 1, d: 1, h: 0.4, lit: 0, ...o });

describe("an app's own kinds", () => {
  it("change nothing in a scene without them", () => {
    expect(film(plain, { kinds }).log).toEqual(film(plain).log);
  });
  it("leaves the scenes as they were before the hook", () => {
    expect(createHash("sha256").update(film(plain).log.join("\n")).digest("hex")).toBe("38681bd6472efba8546a0f3bf51e995ac7c12fad4177d21324f5760b05c244e8");
  });
  it("travel from where they are, also when the pose changes on the way", () => {
    const m = new Motion();
    const to = (x: number, lit: number) => m.to({ pieces: {}, custom: [L("a", x, { lit, pts: [[x, 0], [x, 2]] })] }, [shot.box], THEMES.paper, 400);
    to(0, 0); m.step(400);
    to(4, 1); m.step(200);
    const mid = m.custom.now.get("a") as LiveCustom<Lamp>;
    expect(mid.x).toBeCloseTo(2);
    expect(mid.lit).toBeCloseTo(0.5);
    expect(mid.pts).toEqual([[2, 0], [2, 2]]);
    to(0, 0); m.step(0);
    expect(m.custom.now.get("a")!.x).toBeCloseTo(2);
    m.step(400);
    expect(m.custom.now.get("a")!.x).toBe(0);
    expect(m.busy).toBe(false);
  });
  it("fade in from `enter`, wait for `dl`, and leave", () => {
    const m = new Motion(), box = [shot.box];
    m.to({ pieces: {}, custom: [L("a", 3, { enter: { x: 0 }, dl: 300, du: 200 })] }, box, THEMES.paper, 100);
    m.step(250);
    expect(m.custom.now.get("a")).toMatchObject({ x: 0, a: 0 });
    m.step(260);
    expect(m.custom.now.get("a")).toMatchObject({ x: 3, a: 1 });
    m.to({ pieces: {} }, box, THEMES.paper, 100);
    m.step(120);
    expect(m.custom.now.size).toBe(0);
  });
  it("a kind may say itself what lies between two states", () => {
    const m = new Motion();
    m.custom.kinds = { lamp: { ...lamp, blend: (a, b, t) => ({ ...blendCustom(a, b, t), note: "between" }) as LiveCustom<Lamp> } };
    m.to({ pieces: {}, custom: [L("a", 0)] }, [shot.box], THEMES.paper, 0);
    m.to({ pieces: {}, custom: [L("a", 1)] }, [shot.box], THEMES.paper, 100);
    m.step(50);
    expect((m.custom.now.get("a") as unknown as Lamp).note).toBe("between");
  });
  it("are ordered by depth, and by layer before that", () => {
    drawn.length = 0;
    const { s } = film([{ pieces: {}, custom: [L("near", 2), L("top", -1, { layer: 1 }), L("far", 0), L("under", 4, { layer: -1 })] }], { kinds, still: true });
    s.setView("iso");
    drawn.length = 0;
    s.draw();
    expect(drawn.map((p) => p.id)).toEqual(["under", "far", "near", "top"]);
  });
  it("are found under the pointer, only where `on` says so", () => {
    const { s } = film([{ pieces: {}, custom: [L("a", 0, { on: true }), L("b", 3)] }], { kinds });
    const cam = s.camera()!;
    expect(s.hit(...cam.project(0, 0, 0))).toBe("a");
    expect(s.hit(...cam.project(3, 0, 0))).toBeNull();
    expect(s.hit(2, 2)).toBeNull();
    expect(distanceTo([[0, 0], [10, 0], [10, 10], [0, 10]], [13, 5])).toBeCloseTo(3);
  });
  it("keep the loop running only while one of them is alive, and never when still", () => {
    let idle = 0;
    const { s } = film([{ pieces: {}, custom: [L("a", 0, { note: "run" })] }], { kinds, onIdle: () => idle++ });
    expect(frames.length).toBe(1);
    expect(idle).toBeGreaterThan(0);
    s.show({ pieces: {}, custom: [L("a", 0)] });
    run(900);
    expect(frames.length).toBe(0);
    film([{ pieces: {}, custom: [L("a", 0, { note: "run" })] }], { kinds, still: true });
    expect(frames.length).toBe(0);
  });
  it("the background can be the app's", () => {
    let calls = 0;
    film([{ pieces: {} }], { backdrop: () => { calls++; } });
    expect(calls).toBeGreaterThan(0);
  });
});
