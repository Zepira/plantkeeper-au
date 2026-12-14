# ADR 0003: Gardens with their areas in one document

- **Status:** accepted, 12 Dec 2026 (M1)
- **Departs from:** `docs/PLAN.md` §4, which has `gardens/{gardenId}/areas/{areaId}` as a sub-collection.

## Context

M1 adds gardens (a person can have several) and areas inside them: beds, plots, pots, window boxes, grow bags, trellises and trees, with exact sizes and positions on a map, plus context shapes (house, fence, path, shed, existing tree). An editor moves, resizes and turns areas many times a session, with undo.

## Decision

- **`users/{uid}/gardens/{gardenId}`** holds `id`, `name`, `postcode`, `northDeg` and **`areas` as a map keyed by area id** (`src/domain/gardenMap.ts`, zod-validated on read).
- An area: `kind`, `shape` (rect or circle), `widthCm` and `lengthCm` or `diameterCm`, `depthCm`, centre `x`, `y` and `rotation` (cm and degrees on the map, north up), `sunHours` (typed in for now), `name`, `notes`.
- **Why a map, not a sub-collection:** one read loads a whole garden; edits from two devices merge per area (studio LEARNINGS L-F2); a typical yard is a few dozen areas, far under Firestore's 1 MiB document limit (the rules cap a garden at 300 areas). Saves are debounced, so dragging doesn't write on every frame.
- **`plans/main` stays** for person-level things: welcome answers, prices, the staggering switch, the selected plants (until M2), plus `gardenId` (the open garden) and `areaId` (the area the plan lays plants out in). It isn't renamed, to avoid a second migration.
- **Migration:** on the first sign-in after M1, a person with a saved plan and no gardens gets "My garden" built from the plan's postcode and its one bed, pots or window box, at the same size (`gardenFromPlan`, tested). A new account gets an empty garden. Old fields are kept.
- **Rules:** owner-only (`ownUserTree`), the id must match, known keys only, a name of 1–60 characters, `areas` as a map; tested on the emulator.

## Consequences

- Plantings (M2) can't live inside the garden document if they grow large (photos, journals). They get their own sub-collection then, keyed to an area id.
- Positions are stored relative to the garden, not to a bed, so plants placed in M2 should store positions relative to their area, so moving a bed moves its plants (PLAN §4).
- Shade from the house, fences and trees on the map isn't worked out yet; `sunHours` is typed in until M2's shade checks.

## Update, 14 Dec 2026: drawn shapes

- Areas can also be drawn with the pen (step 2 of the garden overlay plan; Grenu's "draw an area" was the model). `shape` gains **`poly`** (a closed outline: a house, shed or path) and **`line`** (an open line: a fence, 10 cm thick). Both store `points` in the area's own frame (cm from its centre, before rotation). Their `widthCm` and `lengthCm` are the box around the points, so fitting, moving, turning and resizing work as for rectangles, and resizing stretches the points.
- Beds and plots can be drawn as outlines too (since 14 Dec 2026). `insideArea` keeps plants inside the outline and clear of every side; `footprintInside` stops a patch spanning an inside corner. Overlaps between outlines test real sides (`edgeOf`; a circle as 24 points), and shade samples points inside the outline. Pots, grow bags, boxes and trees stay rectangles or circles.
- A drawn shape is reshaped by its corners (`moveCorner`, `addCorner`, `removeCorner` in `drawing.ts`), which keep its centre and box in step and its turn unchanged.
- Shade (`shade.ts`) counts outlines through `contains`. It tests a fence line's segments against the sun's ray instead of stepping along the ray, which is how a thin line casts a shadow.
- New areas are drawn by dragging (corner to corner, or across for round things), snapped to 10 cm. The pen snaps each side square to the last (within 7°) and rounds its length to 10 cm (`src/domain/drawing.ts`). Placing one at a typical size is still offered.
- No rules change: `areas` was already a map, and each area is checked by the app's schema on read.
- **Pot gardens (14 Dec 2026):** a context kind, `pot garden` (a rectangle or a drawn outline). It casts no shade and is never planted itself. Fill my garden packs new `pot` areas into it (`src/domain/pots.ts`): sized from the plant's `space.pot`, clear of other planting areas by 10 cm, one plant to a pot. Containers are judged by the plant's minimum pot, not its row spacing (`fitsArea`).
- **Snapping and measuring (step 3):** the grid, other shapes' edges and corners, and the pen's right angles can each be switched off (`Snaps`, kept for the session, not saved). Ctrl gives one free move. Areas snap while being dragged, not only when dropped. Distance lines (`src/domain/measure.ts`) measure between bounding boxes. Ruler measurements aren't saved with the garden.
