// The demo page: three themes side by side for each sample, step buttons, and packets
// animated from a pool (the A3 runtime replaces this loop).

import { THEMES, mount, bounds, SVG_NS, type Theme, type ThemeId } from "../src/index";
import { sampleA, sampleB, sampleE, OBS_STEPS, BS_STEPS, along, type Built } from "./samples";


interface Panel {
  svg: SVGSVGElement;
  layer: SVGGElement;
  built: Built;
  pool: SVGCircleElement[];
  theme: Theme;
}
const panels: Panel[] = [];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

function fit(svg: SVGSVGElement) {
  // Fit the drawing: measure once it is laid out (D8: only when visible, retry until valid).
  const tryFit = () => {
    const b = (svg as unknown as SVGGraphicsElement).getBBox();
    if (b.width <= 0 || b.height <= 0) return requestAnimationFrame(tryFit);
    const pad = 16;
    svg.setAttribute("viewBox", `${b.x - pad} ${b.y - pad} ${b.width + 2 * pad} ${b.height + 2 * pad}`);
  };
  tryFit();
}

function panel(host: Element, id: ThemeId, title: string, steps: readonly string[], render: (t: Theme, step: number) => Built) {
  const t = THEMES[id];
  const sec = document.createElement("section");
  sec.dataset.theme = id;
  sec.innerHTML = `<h3>${title} · ${id}</h3>`;
  const svg = document.createElementNS(SVG_NS, "svg") as SVGSVGElement;
  svg.classList.add("stage");
  svg.setAttribute("role", "img");
  sec.appendChild(svg);
  const ctl = document.createElement("div");
  ctl.className = "ctl";
  sec.appendChild(ctl);
  host.appendChild(sec);
  const p: Panel = { svg, layer: document.createElementNS(SVG_NS, "g") as SVGGElement, built: render(t, 0), pool: [], theme: t };
  const draw = (step: number) => {
    p.built = render(t, step);
    mount(svg, p.built.layers);
    p.layer = document.createElementNS(SVG_NS, "g") as SVGGElement;
    svg.appendChild(p.layer);
    p.pool = [];
    svg.setAttribute("aria-label", p.built.alt);
    fit(svg);
  };
  steps.forEach((s, i) => {
    const b = document.createElement("button");
    b.textContent = `${i + 1} ${s}`;
    b.onclick = () => draw(i);
    ctl.appendChild(b);
  });
  draw(steps.length > 3 ? 1 : 0);
  panels.push(p);
}

const ids: ThemeId[] = ["paper", "ink", "blueprint"];
const rowA = document.querySelector("[data-sample=a]")!;
const rowB = document.querySelector("[data-sample=b]")!;
const rowE = document.querySelector("[data-sample=e]")!;
for (const id of ids) panel(rowA, id, "A", OBS_STEPS, (t, s) => sampleA(t, s));
for (const id of ids)
  panel(
    rowB,
    id,
    "B",
    BS_STEPS.map((_, i) => (i % 2 ? "2D" : "Iso") + " " + i),
    (t, s) => sampleB(t, s, s % 2 ? "2d" : "iso"),
  );
for (const id of ids) panel(rowE, id, "E watch", ["idle", "running"], (t, s) => sampleE(t, "watch", s === 1));

const t0 = performance.now();
function frame(now: number) {
  if (!reduce) {
    const t = (now - t0) / 1000;
    for (const p of panels) {
      let k = 0;
      for (const st of p.built.streams)
        for (let j = 0; j < st.n; j++) {
          const life = (((t * st.rate + j / st.n + (st.off ?? 0)) % 1) + 1) % 1;
          if (st.die != null && life > st.die) continue;
          const [x, y] = along(st.path, life);
          let c = p.pool[k];
          if (!c) {
            c = document.createElementNS(SVG_NS, "circle") as SVGCircleElement;
            c.setAttribute("stroke-width", "1.8");
            p.layer.appendChild(c);
            p.pool[k] = c;
          }
          c.setAttribute("cx", x.toFixed(1));
          c.setAttribute("cy", y.toFixed(1));
          c.setAttribute("r", "5");
          c.setAttribute("fill", st.col);
          c.setAttribute("stroke", p.theme.ink);
          c.style.display = "";
          k++;
        }
      for (let i = k; i < p.pool.length; i++) p.pool[i]!.style.display = "none";
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
void bounds;
