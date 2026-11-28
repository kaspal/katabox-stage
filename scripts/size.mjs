// G1 bundle budget: build the package (core + runtime + React layer, React external) and
// report its gzip size. Fails above 60 KB.
import { build } from "vite";
import { gzipSync } from "node:zlib";
import { readFileSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

const out = path.resolve("size-dist");
rmSync(out, { recursive: true, force: true });
await build({
  logLevel: "warn",
  build: {
    outDir: out,
    minify: true,
    lib: { entry: { stage: "src/index.ts", react: "src/react/index.ts" }, formats: ["es"] },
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
const kb = (n) => (n / 1024).toFixed(1) + " KB";
console.log(`stage bundle: ${kb(raw)} minified, ${kb(gz)} gzip (budget 60 KB)`);
if (gz > 60 * 1024) process.exit(1);
