# ADR 0014: Plant illustrations are watercolour stickers (WebP), not SVG

- **Status:** accepted, 17 Dec 2026 (Alana chose the look from Recraft tests)
- **Replaces:** the SVG format in `docs/ILLUSTRATIONS.md` (PR #71). **Follows:** the 16 Dec decision to keep the current design and illustrate the food plants.

## Context

The first plan was flat vector illustrations as SVG, checked and bundled as text. Tests in Recraft on 17 Dec showed two problems:

- Flat vectors looked computer-made, which isn't the feel the app wants.
- Recraft's SVGs were 150–370 KB each, over the 120 KB limit, even after rounding the numbers.

A hand-drawn watercolour look, framed close on the fruit or vegetable itself, was the one Alana liked. Watercolour can't be a vector: its washes and paper texture are pixels.

## Decision

- **The look:** watercolour with a clean, loose ink outline, framed close on the produce (the fruit, root, bunch or flower, not the whole plant), on plain white paper, no text. The style line and prompts are in `docs/ILLUSTRATIONS.md`.
- **The format:** a 512 × 512 WebP with transparency, at most 60 KB, cut out like a sticker: the drawing and the white paper just around it stay, everything outside a rounded white border is transparent. Highlights inside the fruit stay solid white, so it reads the same on any background, including dark.
- **The sticker step:** `scripts/sticker.py` (Python with Pillow) turns the tool's square image into the sticker. It runs on Alana's machine only; the finished `.webp` files are committed, so CI and the app build never need Python. The tool's originals stay in `art/raw/`, which git ignores.
- **In the app:** `npm run illustrations:build` checks each WebP (`src/domain/illustrations.ts`: square, 512 px, has transparency, under the size limit) and writes `src/data/illustrations.ts`, which `require`s each file so Metro bundles it. `PlantArt` draws it with React Native's `Image`. No new dependency.

## Consequences

- About 60 plants at 25–40 KB each is roughly 2 MB in the app download for the grown set; seedling and growing stages would triple it. Fine for now; worth checking before the stages are made.
- A WebP doesn't scale up sharply past 512 px. The app shows plants at 32–64 px, so there's headroom; a hero-sized picture later would need a bigger export.
- Python and Pillow are a tool on Alana's machine, not a project dependency. If that becomes a problem, the same step can be done in Node with `sharp` (which would need adding).
- The licence still depends on the plan the images are made on: free-plan Recraft images aren't licensed for commercial use, so only images from a paid plan are committed.
