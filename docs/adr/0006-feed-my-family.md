# ADR 0006: Feed my family is worked out from the plan's answers; releases wait for source permissions

- **Status:** accepted, 12 Dec 2026 (M6)
- **Departs from:** `docs/PLAN.md` §4, which sketches `users/{uid}/household/{memberId}` documents.

## Context

M6 compares what the family eats with what the garden should give, week by week (PLAN §6). The household, the foods the family eats, how they eat and their preserving already live in the plan document's `answers` (D1, `src/domain/answers.ts`), edited in Settings › About us. Separately, 37 of the 43 per-food consumption baselines partly rest on Hort Innovation's Handbook, whose terms forbid use without written consent. That was logged in D1, but nothing stopped a deploy.

## Decision

- **The household stays in `answers`** on `users/{uid}/plans/main`. There is no `household/{memberId}` collection. It's a handful of people with an age band, an optional sex and an appetite. One document keeps it private to the account and saved with the rest of the questionnaire, and the rules already cap it (`answers` at most 20 keys).
- **Need, supply and coverage are worked out each time, not stored** (`src/domain/family.ts`), as with dates (ADR 0004) and forecasts (ADR 0005):
  - need comes from `estimateConsumption`
  - supply is each planting's forecast spread over its picking days, plus its keeping days for storage crops
  - a week counts as covered only up to that week's need
- **The season-end answers are stored** on the plan as `feedback` (food id → planting id → too much / about right / not enough), at most 100 foods (rules). They scale each food's estimate through `feedbackMultiplier` (model step 9).
- **Release gate:** a source in `data/sources.json` may be marked `needsPermission: true`. `npm run release:check` (`scripts/releaseGate.ts`) fails while anything shipped cites such a source without `permission: { grantedOn, by }`. "Shipped" means the built catalogue, the Learn content and the consumption data. The Deploy workflow runs it before building. Hort Innovation's Handbook is marked.

## Consequences

- The app can't go live until Hort Innovation agrees in writing or its figures are replaced by ABS group figures only. That includes "Your family's year" on Start here, which already used them.
- **Update, 13 Dec 2026:** the baselines were rebuilt from ABS group figures only, split by stated assumptions, so release:check passes and the app can go live. The Hort-based version stays in git history in case permission is granted.
- Coverage depends on yield figures (13 of 48 plants). Foods without one are named, never suggested.
- Development, CI and the emulator are unaffected by the gate.
