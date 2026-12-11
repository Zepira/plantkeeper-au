import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import countries from 'world-atlas/countries-50m.json';
import type { Climate } from '../domain/types';
import { ZONES, zoneOf } from '../domain/windows';
import { T } from './theme';

/*
 * Australia, with each place we have climate for drawn as a dot in its zone's colour. Before the postcode data is built
 * these are the nine BOM stations; after, every postcode (about 2,600 dots, which reads as a zone map).
 * Outline: Natural Earth via world-atlas (public domain).
 */
const W = 600, H = 520;
const AUS = (() => {
  const topo = countries as unknown as Parameters<typeof feature>[0];
  const all = feature(topo, (topo as any).objects.countries) as unknown as { features: any[] };
  return all.features.find(f => f.id === '036');
})();

export function AusMap({ points, chosen, onPick, width }: { points: Climate[]; chosen: Climate | null; onPick: (c: Climate) => void; width: number }) {
  const geo = useMemo(() => {
    // Fit to the mainland and Tasmania; the outlying islands in the outline would shrink the map.
    const frame = { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[112.5, -44], [112.5, -10.5], [154, -10.5], [154, -44], [112.5, -44]]] } };
    const projection = geoMercator().fitExtent([[12, 12], [W - 12, H - 12]], frame as any);
    return { projection, outline: geoPath(projection)(AUS) || '' };
  }, []);
  const dense = points.length > 60;
  const scale = width / W;
  return (
    <View style={{ width, height: H * scale }}>
      <Svg width={width} height={H * scale} viewBox={`0 0 ${W} ${H}`} accessibilityLabel="Map of Australia. Type a postcode or choose a place.">
        <Path d={geo.outline} fill="#FFFFFF" fillOpacity={0.55} stroke={T.sage2} strokeOpacity={0.5} strokeWidth={1} />
        <G>
          {points.map(p => {
            const xy = geo.projection([p.lon, p.lat]);
            if (!xy) return null;
            const on = chosen && chosen.lat === p.lat && chosen.lon === p.lon;
            const colour = ZONES[zoneOf(p)].colour;
            return dense ? (
              <Circle key={p.postcode || p.place} cx={xy[0]} cy={xy[1]} r={2.4} fill={colour} onPress={() => onPick(p)} />
            ) : (
              <G key={p.place} onPress={() => onPick(p)}>
                <Circle cx={xy[0]} cy={xy[1]} r={on ? 13 : 10} fill={colour} stroke="#FFFFFF" strokeWidth={2.5} />
                {on && <Circle cx={xy[0]} cy={xy[1]} r={18} fill="none" stroke={T.ink} strokeWidth={2} />}
              </G>
            );
          })}
        </G>
        {dense && chosen && (() => {
          const xy = geo.projection([chosen.lon, chosen.lat]);
          return xy ? (
            <G>
              <Circle cx={xy[0]} cy={xy[1]} r={9} fill={ZONES[zoneOf(chosen)].colour} stroke="#FFFFFF" strokeWidth={2.5} />
              <Circle cx={xy[0]} cy={xy[1]} r={14} fill="none" stroke={T.ink} strokeWidth={2} />
            </G>
          ) : null;
        })()}
      </Svg>
    </View>
  );
}
