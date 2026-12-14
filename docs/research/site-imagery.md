# Aerial photos, street maps and address search for "Find my plot"

_14 Dec 2026, for step 4 of the garden overlay plan (UX-PLAN §5f; ADR 0011). Claude researched it from public pages. Check the live terms before signing up for anything._

## What we need

Someone types their address, the map centres on their plot, and an aerial photo lies under it, so they can trace the house, fences and beds. Three things: **address search** (geocoding), **aerial imagery**, and the right to **trace** it. That last one rules most providers out. Grenu, the app this copies, has no aerial photo in Australia (checked in its demo on 14 Dec 2026).

## Options

| Source | Australia coverage | Tracing allowed? | Cost and terms | Verdict |
|---|---|---|---|---|
| **Esri World Imagery** (ArcGIS Location Platform) | Nearmap aerials (about 20 cm) for Australian metro areas, Airbus 30 cm urban satellite, coarser elsewhere | **Yes.** Esri's terms (quoted on the OSM wiki) grant the right to use World Imagery "to trace features and validate edits in the creation of vector data" | Free tier: 2 million basemap tiles a month, then US$0.15 per 1,000. Pay-as-you-go is off by default, so the free tier is a hard cap. Needs an account and an API key (restricted to our domains). Attribution required | **Recommended** |
| Google Maps Platform (Map Tiles API) | Excellent | **No.** Its policy says not to "trace or digitize features from satellite imagery" | Paid | Ruled out |
| Mapbox Satellite | Good | **No for commercial use.** Tracing and extraction are allowed only for non-commercial purposes and OpenStreetMap | Free tier, then paid | Ruled out (PlantKeeper is meant to be sold) |
| NSW Spatial Services imagery basemap | NSW, good | Probably: Spatial Services defaults to CC BY 4.0, but the basemap's own records say "licence not specified" (one older record says CC BY 3.0) | Free | One state only, licence unclear. Ask before using |
| Vicmap Basemaps aerial (Victoria) | Victoria, good | Under a data access licence | Licensed product; annual fees may apply | Not without a licence |
| Queensland imagery (Latest State Program) | Queensland | Only imagery **older than 3 years** is CC BY 4.0; recent captures are under commercial terms (OSM wiki) | Free for the old imagery | Too old to trace a current yard |
| OpenStreetMap tiles and Nominatim | Street map only, no aerial | Yes for the data (ODbL) | Volunteer servers: heavy app use of tiles needs permission; Nominatim forbids autocomplete and bulk use | Not for an app at scale |
| G-NAF (Geoscape) | Every Australian address | Not imagery | Open data (CC BY 4.0, with an EULA; since Feb 2026 not for compiling mailing addresses). No free hosted API: we'd host it ourselves | Possible later for address search without a third party |

## Recommendation (accepted 14 Dec 2026: ADR 0012)

1. **Esri World Imagery for the aerial photo, and Esri's geocoder for address search,** from one ArcGIS Location Platform account on the free tier with pay-as-you-go off. It's the only source found that allows tracing and covers all of Australia. At around 50 tiles per visit, 2 million tiles a month is about 40,000 visits.
   - **To confirm:** the free allowance for geocoding results we don't store. We'd only centre the map on the result, not store it.
2. **The aerial photo lies under the map at true scale and true north**, worked out from Web Mercator. Unlike a picture of a plan, there's no "set the scale" step. The garden stores the plot's latitude and longitude (owner-only, like everything in the garden document), not the address. The address is typed, sent to the geocoder and forgotten.
3. **Pictures of plans (step 1) stay** the fallback and the way to use council or builder plans.
4. **Needs Alana:**
   - an Esri account and an API key (Claude can't create accounts);
   - an ADR (a new outside service, even if free);
   - the Firestore rules change to allow `site` on gardens;
   - a line in the privacy note that addresses go to Esri for the search.

## Sources

- Esri World Imagery tracing grant: [OSM wiki, Esri](https://wiki.openstreetmap.org/wiki/Esri); [Esri community thread on basemap licensing](https://community.esri.com/t5/imagery-and-remote-sensing/arcgis-online-basemap-imagery-licensing/m-p/257788)
- Esri pricing: [ArcGIS Location Platform pricing](https://location.arcgis.com/pricing/); [developers.arcgis.com/pricing](https://developers.arcgis.com/pricing); [billing help](https://location.arcgis.com/help/billing/)
- Esri Australian sources: [What's new in World Imagery, July 2026](https://www.esri.com/arcgis-blog/products/arcgis-living-atlas/imagery/whats-new-in-world-imagery-july-2026); [geoawesome on Airbus, Vantor and Nearmap in World Imagery](https://geoawesome.com/esri-world-imagery-airbus-vantor-nearmap/)
- Google: [Map Tiles API policies](https://developers.google.com/maps/documentation/tile/policies)
- Mapbox: [Mapbox Satellite imagery](https://www.mapbox.com/imagery); [Mapbox imagery docs](https://docs.mapbox.com/data/tilesets/guides/imagery/)
- NSW: [Spatial Services copyright](https://www.spatial.nsw.gov.au/copyright); [NSW Imagery Basemap on data.gov.au](https://data.gov.au/data/dataset/20ed2ddb-6b6e-47f4-935a-e6bc1e258615)
- Victoria: [Vicmap Basemaps licensing](https://www.land.vic.gov.au/maps-and-spatial/data-services/vicmap-basemaps/licensing-and-copyright)
- Queensland: [Latest State Program basemap](https://data.gov.au/data/dataset/ca5a932c-cdb0-4e57-898a-dd60049341d0); [OSM wiki, Queensland sources](https://wiki.openstreetmap.org/wiki/Australian_Data_Sources/Queensland/NRMMRRD)
- OSM: [tile usage policy](https://operations.osmfoundation.org/policies/tiles/); [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/)
- G-NAF: [data.gov.au](https://data.gov.au/data/dataset/19432f89-dc3a-4ef3-b943-5326ef1dbecc); [industry.gov.au](https://industry.gov.au/publications/geocoded-national-address-file-g-naf-and-administrative-boundaries-ab-data)
