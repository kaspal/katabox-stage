# Where this folder comes from

Copied from `katabox-mobile`, `src/stage/`, at commit
`5c1f2fb` (0.9.0), 2026-12-25. Same author and licences (MIT OR Apache-2.0).

**This copy is the source from now on.** Change the canvas stage here; KataBox desktop vendors
it with `scripts/sync-stage.mjs`, and KataBox Mobile is to vendor it from here too.

Differences from the copied files:

- `index.ts` is new: the public entry `@katabox/stage/canvas`.
- `canvas.test.ts` holds the renderer's own tests from mobile's `tests/stage.test.ts`. The
  tests there that need topics and scene builders moved to KataBox, with the builders.
