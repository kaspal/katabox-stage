# CLAUDE.md

Guidance for Claude (and any AI pair) working in this repo. Read it at the start of every session.

## What katabox-stage is

The shared stage renderer for KataBox and KataBox Arch: an isometric and 2D SVG scene
vocabulary (prisms, wires, floors, cards, cells), a deterministic step timeline, a pooled
packet layer, and a thin React layer. Both apps vendor it into `packages/stage` with their
`scripts/sync-stage.mjs`, which records the commit in `packages/stage/VERSION`.

## Layout

| Path | What it is |
| --- | --- |
| `src/core/` | Framework-free geometry: `vnode` (display list), `projection`, `outline`, `prism`, `faces`, `floor`, `wires`, `edges` (straight floor edges), `depth`, `scene`, `flat` (2D), `theme`, `catalog` (kind → shape, family, icon) |
| `src/icons/` | Original 24-unit line icons |
| `src/runtime/` | Timeline, packets, sync channels, fit (A3) |
| `src/react/` | `<Stage>` and hooks (A3), `toReact` / `<VNodeView>` (display list → React elements); the only place React is imported |
| `demo/` | `pnpm demo`: the proposal samples rebuilt on the package |

## Rules

- **D4 rendering:** SVG shapes are built once per step (display lists, geometry cached per
  spec and theme); packets live in one pooled layer (SVG or canvas backend); no blur filters;
  gradient ids are suffixed per theme.
- **D7:** scenes never change simulation, judging or content. They read frames, designs and
  catalogue data only. Nothing here talks to a backend.
- **D8:** a self-sizing scene measures itself only once it is visible, and measures again
  until it gets a valid size.
- The core never imports React or touches the DOM except in `vnode.toDom` / `mount`.
- Deterministic: no `Math.random`, no wall-clock in geometry or the timeline; time is passed in.
- TypeScript strict (`noUncheckedIndexedAccess` on). Every module has tests (Vitest); geometry
  changes update snapshots only after review.
- No new npm packages: use versions already pinned in the apps' lockfiles.
- Colours always come with a shape, an icon or a word; red and amber are for status only.
- Small PRs on task branches; never push to `main`; the maintainer merges.
