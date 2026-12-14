# ADR 0012: Find my plot on an aerial photo (Esri)

- **Status:** accepted, 14 Dec 2026 (Alana chose Esri after the licence check)
- **Follows:** ADR 0011 (plan images), ADR 0003 (gardens and areas). **Research:** `docs/research/site-imagery.md`.

## Context

Step 4 of the garden overlay plan: type an address, see the plot from above, trace the house, fences and beds over it. Grenu's version shows no aerial photo in Australia.

Most imagery can't be traced:
- Google's Map Tiles policy forbids tracing satellite imagery.
- Mapbox allows it only for non-commercial use.
- The state services are unclear or licensed: NSW's licence is "not specified", Victoria's is a licensed product, and Queensland releases only imagery over 3 years old openly.

Esri's terms grant the right to use World Imagery "to trace features and validate edits in the creation of vector data". In Australian cities it carries Nearmap aerials, at about 20 cm.

## Decision

- **Esri ArcGIS Location Platform**, free tier, pay-as-you-go off: 2 million basemap tiles a month and the geocoder's free allowance, so it can't bill. One browser API key, `EXPO_PUBLIC_ARCGIS_KEY`, restricted to our domains in the ArcGIS dashboard. It's public by design, like the Firebase web config. `scripts/rules.mjs` allows this one name through its no-secrets-in-`EXPO_PUBLIC_` check, with the reason written beside it.
- **Address search:** the geocoder's `suggest` as you type, then `findAddressCandidates` without `forStorage`, Australia only. Its results only move the map. Storing geocoder results would need Esri's paid "stored" geocoding, so we don't.
- **What's stored:** after a search, the person taps their house on the photo, and the garden keeps **that point**: `site` holds its latitude and longitude, the map point it sits at, and how see-through the photo is. Never the address. Owner-only, and the Firestore rules allow only those fields.
- **The photo:**
  - World Imagery tiles (Web Mercator, 256 px) are drawn under everything, at the map's scale: tile pixels times ground cm per pixel at the site's latitude (`src/domain/site.ts`). So the photo is true to size with no "set the scale" step.
  - It's true north up. When the map's north is turned it turns with it, about the site's point.
  - At most 64 tiles at once, dropping to a coarser zoom when zoomed far out.
  - "Move the photo" shifts the site's map point, to line the photo up with things drawn before it.
- **Attribution:** "Powered by Esri" and the imagery providers, on the map whenever the photo shows.
- **Without a key** (local development, or before the account exists), the feature says it isn't switched on and nothing calls Esri.

## Consequences

- Alana creates the account and the key, and adds the key as the GitHub secret `ARCGIS_KEY`, which the Deploy workflow passes to the build. The Firestore gardens rule needs the `site` block merged.
- The garden document holds a location: personal data, kept like the rest of the garden (owner-only, deleted with the account).
- Tiles aren't cached or stored by us, which Esri's terms require for this layer.
- Usage to watch: on the free tier a busy month could hit the tile cap, and the photo would stop loading until the month turns. The ArcGIS dashboard shows usage. Turning pay-as-you-go on is a decision for later, with its own budget alert.
- **A second opinion on the licence is worth having before launch:** the tracing grant is quoted from Esri's terms via the OSM wiki and Esri's own forum.
