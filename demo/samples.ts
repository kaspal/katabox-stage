// Demo scenes rebuilt on the package: proposal samples A (observability), B (binary
// search, 2D and Iso) and E's Watch · Iso view. Each returns display lists plus the packet
// streams to animate; nothing here touches the DOM.

import {
  Scene,
  SHAPES,
  layersOf,
  P,
  UV,
  S2,
  cell2,
  card2,
  curve2,
  defs,
  loadColour,
  h,
  g,
  type Pt,
  type Theme,
  type VNode,
  FONT_MONO,
} from "../src/index";

export interface Stream {
  path: Pt[];
  n: number;
  col: string;
  rate: number;
  off?: number;
  /** Packets past this share of the path vanish (dropped). */
  die?: number;
}

export interface Built {
  layers: VNode[];
  streams: Stream[];
  /** Short text alternative for this step (a11y). */
  alt: string;
}

const S = (path: Pt[], n: number, col: string, rate = 0.55, o: Partial<Stream> = {}): Stream => ({ path, n, col, rate, ...o });
const rev = (p: Pt[]) => p.slice().reverse();

// --- A: find the slow service --------------------------------------------------------------

export const OBS_STEPS = ["It's slow", "Metrics", "Logs", "Traces", "Fix"] as const;

export function sampleA(t: Theme, s: number): Built {
  const sc = new Scene(t);
  sc.floor({ x0: -11, x1: 8, y0: -8, y1: 7 });
  const N: Record<string, Pt> = { crowd: [-8.5, 3], gw: [-4, 2.5], ord: [0, 0], inv: [-3, -4], pay: [3.5, 3], db: [4, -3.5], fraud: [7, 1] };
  const p99: Record<string, string> = { gw: "40ms", ord: "95ms", inv: "60ms", pay: s === 4 ? "310ms" : "2.3s", db: "8ms", fraud: s === 4 ? "300ms" : "2.1s" };
  const bcol = (k: string) => (s >= 1 && (k === "pay" || k === "fraud") && s < 4 ? t.pkt.bad : s >= 1 ? t.pkt.res : "#fff");
  const B = (k: string) => (s === 0 ? "?" : p99[k]!);
  sc.crowd(N.crowd![0], N.crowd![1], 12);
  const tr = s === 3;
  const W = {
    cg: sc.wire(N.crowd!, N.gw!, { ra: 1.9, rb: 1.1 }),
    go: sc.wire(N.gw!, N.ord!, { yFirst: true }),
    oi: sc.wire(N.ord!, N.inv!),
    op: sc.wire(N.ord!, N.pay!, { yFirst: true, flow: tr, col: tr ? t.pkt.trace : null }),
    od: sc.wire(N.ord!, N.db!, { rb: 1 }),
    pf: sc.wire(N.pay!, N.fraud!, { flow: tr, col: tr ? t.pkt.trace : null, rb: 1.2 }),
  };
  const svc = (k: string, ring: ReturnType<typeof SHAPES.hex>, hh: number, fam: Parameters<typeof sc.prism>[0]["fam"], icon: string, label: string) =>
    sc.prism({ x: N[k]![0], y: N[k]![1], ring, h: hh, fam, icon, label, badge: B(k), badgeCol: bcol(k) });
  svc("gw", SHAPES.hex(1.15), 1.1, "orange", "gateway", "Gateway");
  svc("ord", SHAPES.hex(1.25), 1.2, "blue", "app", "Orders");
  svc("inv", SHAPES.hex(1.1), 1.1, "yellow", "worker", "Inventory");
  svc("pay", SHAPES.hex(1.15), 1.1, "violet", "coin", "Payments");
  svc("db", SHAPES.cyl(0.9), 1.4, "violet", "sql", "orders DB");
  svc("fraud", SHAPES.hex(1.1), 1, "sand", "external", "Fraud API");
  const req = t.pkt.req,
    res = t.pkt.res,
    trc = t.pkt.trace,
    slow = s < 4;
  const streams = [
    S(W.cg, 4, req, 0.5),
    S(rev(W.cg), 3, res, 0.5),
    S(W.go, 3, tr ? trc : req, 0.55),
    S(W.oi, 2, req, 0.6),
    S(W.od, 2, req, 0.6),
    S(rev(W.od), 2, res, 0.6),
    S(W.op, 2, tr ? trc : req, 0.5),
    S(W.pf, slow ? 3 : 2, tr ? trc : req, slow ? 0.18 : 0.6),
    slow ? S(rev(W.pf), 1, t.pkt.bad, 0.18, { die: 0.5 }) : S(rev(W.pf), 2, res, 0.6),
  ];
  const alts = ["Six services with question marks.", "Badges show p99 per service; Payments is slow.", "Payments logs show timeouts.", "Traced packets: the Fraud API span is long.", "Every badge is green."];
  return { layers: layersOf(sc.build()), streams, alt: alts[s]! };
}

// --- B: binary search, 2D and Iso ------------------------------------------------------------

export const ARR = [2, 5, 8, 12, 16, 23, 38, 45, 56, 72, 77, 81, 89, 91, 95, 99];
export const TARGET = 72;

export interface BsState {
  lo: number;
  hi: number;
  mid: number | null;
  looks: number;
  line: number;
  found?: boolean;
  move?: "lo" | "hi";
}

export const BS_STEPS: BsState[] = (() => {
  const st: BsState[] = [{ lo: 0, hi: 15, mid: null, looks: 0, line: 0 }];
  let lo = 0,
    hi = 15,
    c = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    c++;
    st.push({ lo, hi, mid, looks: c, line: 2 });
    if (ARR[mid] === TARGET) {
      st.push({ lo, hi, mid, looks: c, line: 3, found: true });
      break;
    }
    if (ARR[mid]! < TARGET) {
      st.push({ lo, hi, mid, looks: c, line: 4, move: "lo" });
      lo = mid + 1;
    } else {
      st.push({ lo, hi, mid, looks: c, line: 5, move: "hi" });
      hi = mid - 1;
    }
  }
  return st;
})();

export function sampleB(t: Theme, s: number, view: "2d" | "iso"): Built {
  const x = BS_STEPS[s]!;
  const fam = (i: number) => (i === x.mid ? (x.found ? "green" : "orange") : i >= x.lo && i <= x.hi ? "blue" : "sand") as "green" | "orange" | "blue" | "sand";
  const alt = x.mid == null ? `Find ${TARGET} in 16 sorted numbers.` : `Range ${x.lo} to ${x.hi}, middle ${x.mid} holds ${ARR[x.mid]}.`;
  if (view === "iso") {
    const sc = new Scene(t);
    sc.floor({ x0: -10, x1: 10, y0: -2, y1: 4 });
    ARR.forEach((v, i) => {
      const inR = i >= x.lo && i <= x.hi,
        isM = i === x.mid;
      sc.prism({ x: -9 + i * 1.2, y: 1, ring: SHAPES.cube(1), h: isM ? 0.95 : 0.55, z: isM && !x.found ? 0.35 : 0, fam: fam(i), text: String(v), fs: 0.36, thin: !inR });
    });
    if (s > 0) {
      sc.tag(-9 + x.lo * 1.2, 2.3, "lo", t.pkt.info);
      sc.tag(-9 + x.hi * 1.2, 2.3, "hi", t.pkt.trace);
      if (x.mid != null) sc.tag(-9 + x.mid * 1.2, 2.3, "mid", t.pkt.req);
    }
    return { layers: layersOf(sc.build()), streams: [], alt };
  }
  const w = 50,
    gap = 6,
    x0 = -(16 * (w + gap) - gap) / 2;
  const kids: VNode[] = ARR.map((v, i) => {
    const inR = i >= x.lo && i <= x.hi,
      isM = i === x.mid;
    return cell2(t, x0 + i * (w + gap), isM && !x.found ? -30 : -20, { fam: fam(i), text: v, sub: String(i), dim: !inR });
  });
  const ptr = (k: number, label: string, col: string, dy: number) => {
    const X = x0 + k * (w + gap) + w / 2;
    kids.push(
      g({}, [
        h("path", { d: `M${X},${55 + dy} l-7,12 h14z`, fill: col, stroke: t.ink, "stroke-width": 1.6 }),
        h("rect", { x: X - 20, y: 68 + dy, width: 40, height: 20, rx: 10, fill: col, stroke: t.ink, "stroke-width": 1.6 }),
        h("text", { x: X, y: 82 + dy, "text-anchor": "middle", "font-size": 11, "font-weight": 800, "font-family": FONT_MONO, fill: "#fff" }, [], label),
      ]),
    );
  };
  if (s > 0) {
    ptr(x.lo, "lo", t.pkt.info, 0);
    ptr(x.hi, "hi", t.pkt.trace, x.lo === x.hi ? 28 : 0);
    if (x.mid != null) ptr(x.mid, "mid", t.pkt.req, x.mid === x.lo || x.mid === x.hi ? 28 : 0);
  }
  if (x.move) {
    const a = x.move === "lo" ? 0 : x.mid! + 1,
      b = x.move === "lo" ? x.mid! : 15;
    const X1 = x0 + a * (w + gap),
      X2 = x0 + b * (w + gap) + w;
    kids.push(h("rect", { x: X1 - 4, y: -60, width: X2 - X1 + 8, height: w + 44, rx: 14, fill: "none", stroke: t.pkt.bad, "stroke-width": 2.4, "stroke-dasharray": "7 6" }));
    kids.push(h("text", { x: (X1 + X2) / 2, y: -68, "text-anchor": "middle", "font-size": 12, "font-weight": 800, "font-family": FONT_MONO, fill: t.pkt.bad }, [], "ruled out"));
  }
  return { layers: [defs(t), g({ class: "stg-flat" }, kids)], streams: [], alt };
}

// --- E: the Solve canvas, Edit · 2D and Watch · Iso -------------------------------------------

interface ArchNode {
  id: string;
  name: string;
  sub: string;
  kind: string;
  u: number;
  v: number;
  fam: "sand" | "orange" | "blue" | "yellow" | "violet" | "green";
  icon: string;
  load: number;
}

export const E_NODES: ArchNode[] = [
  { id: "users", name: "Users", sub: "20k rps", kind: "client", u: -13, v: 0, fam: "sand", icon: "users", load: 0 },
  { id: "cdn", name: "CDN", sub: "edge cache", kind: "cdn", u: -8.5, v: -3.2, fam: "orange", icon: "cdn", load: 0.35 },
  { id: "lb", name: "Load bal.", sub: "ALB", kind: "lb", u: -4, v: 0, fam: "orange", icon: "lb", load: 0.4 },
  { id: "api", name: "Feed API", sub: "3 instances", kind: "app", u: 1, v: 0, fam: "blue", icon: "app", load: 0.62 },
  { id: "cache", name: "Redis", sub: "r7g.large", kind: "cache", u: 6, v: -3.5, fam: "yellow", icon: "cache", load: 0.93 },
  { id: "db", name: "Postgres", sub: "primary + 1", kind: "sql", u: 11, v: 0, fam: "violet", icon: "sql", load: 0.48 },
  { id: "kafka", name: "Kafka", sub: "3 brokers", kind: "stream", u: 6, v: 3.5, fam: "green", icon: "stream", load: 0.3 },
  { id: "worker", name: "Fan-out", sub: "2 workers", kind: "worker", u: 11, v: 4, fam: "blue", icon: "worker", load: 0.55 },
];
export const E_EDGES: [string, string][] = [
  ["users", "cdn"],
  ["users", "lb"],
  ["lb", "api"],
  ["api", "cache"],
  ["api", "db"],
  ["api", "kafka"],
  ["kafka", "worker"],
  ["worker", "db"],
];

const E_SHAPE: Record<string, [ReturnType<typeof SHAPES.hex>, number]> = {
  cdn: [SHAPES.hex(0.95), 0.8],
  lb: [SHAPES.hex(0.95), 0.7],
  api: [SHAPES.hex(1.2), 1.2],
  cache: [SHAPES.cube(1.6), 0.9],
  db: [SHAPES.cyl(0.9), 1.4],
  kafka: [SHAPES.slab(2, 1.3, 0.35), 0.7],
  worker: [SHAPES.hex(1), 1],
};

export function sampleE(t: Theme, view: "edit" | "watch", run: boolean, selected = "api"): Built {
  const streams: Stream[] = [];
  if (view === "watch") {
    const sc = new Scene(t);
    sc.floor({ x0: -9, x1: 13, y0: -9, y1: 8 });
    const at = (id: string) => {
      const n = E_NODES.find((x) => x.id === id)!;
      return UV(n.u, n.v) as Pt;
    };
    for (const [a, b] of E_EDGES) {
      const path = sc.wire(at(a), at(b), { ra: a === "users" ? 2 : 1.1, flow: run, col: run ? t.pkt.req : null, yFirst: a === "worker" });
      if (run) {
        streams.push(S(path, 3, t.pkt.req, 0.45));
        if (!/kafka|worker/.test(a + b)) streams.push(S(rev(path), 2, t.pkt.res, 0.45, { off: 0.5 }));
      }
    }
    sc.crowd(...at("users"), 12);
    for (const n of E_NODES) {
      if (n.id === "users") continue;
      const [x, y] = at(n.id);
      const [ring, hh] = E_SHAPE[n.id]!;
      sc.prism({ x, y, ring, h: hh, fam: n.fam, icon: n.icon, label: n.name, fill: run ? n.load : null, badge: run ? `${Math.round(n.load * 100)}%` : null, badgeCol: run ? loadColour(t, n.load) : null, id: n.id });
    }
    return { layers: layersOf(sc.build()), streams, alt: "The feed design on the stage; Redis is at 93%." };
  }
  const W = 112,
    H = 56;
  const pos = Object.fromEntries(E_NODES.map((n) => [n.id, S2(n.u, n.v)])) as Record<string, Pt>;
  const edges: VNode[] = [];
  for (const [a, b] of E_EDGES) {
    const w = curve2(t, pos[a]!, pos[b]!, W, H, { flow: run });
    edges.push(...w.nodes);
    if (run) streams.push(S(w.path, 3, t.pkt.req, 0.45));
  }
  const cards = E_NODES.map((n) => card2(t, pos[n.id]!, { fam: n.fam, icon: n.icon, title: n.name, sub: n.sub, selected: n.id === selected, load: run && n.id !== "users" ? n.load : null, id: n.id }));
  return { layers: [defs(t), g({ class: "stg-edges" }, edges), g({ class: "stg-cards" }, cards)], streams, alt: "The feed design as cards." };
}

/** Where a packet is along a path at life 0–1 (by length). */
export function along(path: Pt[], life: number): Pt {
  let tot = 0;
  const seg: number[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const d = Math.hypot(path[i + 1]![0] - path[i]![0], path[i + 1]![1] - path[i]![1]);
    seg.push(d);
    tot += d;
  }
  let u = life * tot,
    i = 0;
  while (i < seg.length - 1 && u > seg[i]!) {
    u -= seg[i]!;
    i++;
  }
  const f = seg[i] ? u / seg[i]! : 0;
  const a = path[i]!,
    b = path[i + 1] ?? a;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

export { P };
