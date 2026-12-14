# ADR 0011: Blaze plan, Cloud Storage, and tracing over a plan image

- **Status:** accepted, 14 Dec 2026
- **Changes:** PLAN §4 ("Firebase stays on the Spark plan"; photos deferred), §11 question 3, and CLAUDE.md's Firebase section. **Follows:** ADR 0003 (gardens and areas).

## Context

Drawing a garden from nothing is the hardest step for a beginner. Other planners let you put a picture of your plot under the map and trace over it. Grenu is the one we studied (its guest demo, 14 Dec 2026). It offers "trace a photo of a plan" and "find my plot on the map". In Australia it has no aerial photo and no house outlines, only a street map. Our UX redesign (UX-PLAN §5f) keeps "trace by hand" as the fallback for a Claude-drawn site map, so it's worth building first.

The picture has to be stored somewhere. Since October 2024 a new Cloud Storage bucket for Firebase needs the pay-as-you-go **Blaze** plan. Alana upgraded the shared project `plantkeeper-67879` to Blaze on 14 Dec 2026. The alternatives were a downscaled copy inside the garden's Firestore document (1 MB limit, and every garden read would carry it) or keeping the picture on the device (lost on a second device).

## Decision

- **Blaze plan**, with a budget alert (A$5 a month, studio rule) set in Google Cloud Billing. Spark-plan limits no longer constrain the design, but "no new paid services" still holds: each new service gets its own ADR.
- **Cloud Storage** for user pictures, under our own prefix so they never mix with any files the 2024 app has:
  `plantkeeper-au/users/{uid}/gardens/{gardenId}/plan-{time}.{jpg,png,webp}`. Owner-only, pictures only, at most 3 MB (`storage.rules`, tested on the emulator).
- **`storage.rules` is handled like `firestore.rules`:** it holds only our block and is merged by hand in the console, never published as it is. Neither is in the root `firebase.json`.
- **A garden can have one plan image** (`Garden.plan`): the storage path, the picture's pixel size, its centre and width in map cm, its turn, how see-through it is (25%, 50%, 75%, solid), and whether it's locked. Its height follows from its pixels, so it never stretches out of shape. The Firestore rules require `plan.path` to point into the owner's own garden folder.
- **Lining it up** (`src/domain/planImage.ts`, pure and tested): drag to move, a corner to size it about the opposite corner, a handle to turn it. **Set the scale** by tapping both ends of a length you know and typing its real length; the picture stretches about the first mark, and beds already drawn stay where they are. The same sheet turns the map's **north** in 5° steps, which the shade engine already uses.
- **The browser shrinks pictures before upload** (longest side 2400 px, JPEG). Adding a picture works in the web app only. The phone apps will need `expo-image-picker`, to be added with them (ask first, per CLAUDE.md).
- Deleting a garden deletes its plan images. Deleting an account (ADR 0007) also clears the person's whole `plantkeeper-au/users/{uid}` folder.

## Consequences

- Storage costs: a few hundred KB a garden. On Blaze, the no-cost allowance covers this many times over. The budget alert is the safety net.
- Deploy order matters: set up Storage and merge both rule files **before** deploying this version. Without a bucket, deleting a garden fails, because the app can't list its folder.
- Photos for the journal (PLAN §4) and the Claude site map and diagnosis (UX-PLAN §5f, §6) can now use the same bucket and pattern, each with its own ADR for the server side.
- Not done yet (later steps of the overlay plan):
  - drawing by dragging, with side lengths shown live;
  - a pen for odd shapes;
  - a ruler and snapping options;
  - a street or aerial map by address. That needs an imagery licence check: state open data may allow it, and OpenStreetMap's own tile servers aren't for app use.
