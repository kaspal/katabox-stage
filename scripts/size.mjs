// G1 bundle budget: build the package (core + runtime + React layer, React external) and
// report its gzip size. Fails above 60 KB. The canvas stage is a separate entry that shares no
// code with it, so it is built and reported on its own (budget 30 KB).
import { build } from "vite";
import { gzipSync } from "node:zlib";
import { readFileSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

const out = path.resolve("size-dist");
const kb = (n) => (n / 1024).toFixed(1) + " KB";

async function measure(name, entry, budget) {
  rmSync(out, { recursive: true, force: true });
  await build({
    logLevel: "warn",
    build: {
      outDir: out,
      minify: true,
      lib: { entry, formats: ["es"] },
      rollupOptions: { external: ["react", "react/jsx-runtime", "react-dom"] },
    },
  });
  let raw = 0,
    gz = 0;
  for (const f of readdirSync(out)) {
    const b = readFileSync(path.join(out, f));
    raw += b.length;
    gz += gzipSync(b, { level: 9 }).length;
  }
  rmSync(out, { recursive: true, force: true });
  console.log(`${name}: ${kb(raw)} minified, ${kb(gz)} gzip (budget ${budget} KB)`);
  return gz <= budget * 1024;
}

const stage = await measure("stage bundle", { stage: "src/index.ts", react: "src/react/index.ts" }, 60);
const canvas = await measure("canvas bundle", { canvas: "src/canvas/index.ts" }, 30);
if (!stage || !canvas) process.exit(1);
