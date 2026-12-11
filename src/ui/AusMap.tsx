import React, { memo, useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import countries from 'world-atlas/countries-50m.json';
import type { Climate } from '../domain/types';
import type { MapPoint } from '../data/climate';
import { ZONES, zoneOf } from '../domain/windows';
import { T } from './theme';

/*
 * Australia, with every postcode we have climate for drawn as a dot in its zone's colour, which reads as a zone map
 * (the original drew the USDA zone polygons). Tap a dot to choose that postcode.
 * Outline: Natural Earth via world-atlas (public domain).
 */
const W = 600, H = 520;
const AUS = (() => {
  const topo = countries as unknown as Parameters<typeof feature>[0];
  const all = feature(topo, (topo as any).objects.countries) as unknown as { features: any[] };
  return all.features.find(f => f.id === '036');
})();
const projection = (() => {
  // Fit to the mainland and Tasmania; the outlying islands in the outline would shrink the map.
  const frame = { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[112.5, -44], [112.5, -10.5], [154, -10.5], [154, -44], [112.5, -44]]] } };
  return geoMercator().fitExtent([[12, 12], [W - 12, H - 12]], frame as any);
})();
const OUTLINE = geoPath(projection)(AUS) || '';

/* The 2,600 dots are drawn once and only redrawn when the list changes, not when the chosen postcode does. */
const Dots = memo(function Dots({ points, onPick }: { points: MapPoint[]; onPick: (pc: string) => void }) {
  return (
    <G>
      {points.map(p => {
        const xy = projection([p.lon, p.lat]);
        return xy ? <Circle key={p.postcode} cx={xy[0]} cy={xy[1]} r={2.5} fill={ZONES[p.zone].colour} onPress={() => onPick(p.postcode)} /> : null;
      })}
    </G>
  );
});

export function AusMap({ points, chosen, onPick, width }: { points: MapPoint[]; chosen: Climate | null; onPick: (pc: string) => void; width: number }) {
  const pin = useMemo(() => (chosen ? projection([chosen.lon, chosen.lat]) : null), [chosen]);
  const scale = width / W;
  return (
    <View style={{ width, height: H * scale }}>
      <Svg width={width} height={H * scale} viewBox={`0 0 ${W} ${H}`} accessibilityLabel="Map of Australia's growing zones. Type a postcode or tap the map.">
        <Path d={OUTLINE} fill="#FFFFFF" fillOpacity={0.6} stroke={T.sage2} strokeOpacity={0.45} strokeWidth={1} />
        <Dots points={points} onPick={onPick} />
        {pin && chosen && (
          <G>
            <Circle cx={pin[0]} cy={pin[1] + 3} r={11} fill="rgba(22,22,23,0.25)" />
            <Circle cx={pin[0]} cy={pin[1]} r={10} fill="#FFFFFF" stroke="#161617" strokeWidth={2} />
            <Circle cx={pin[0]} cy={pin[1]} r={4.5} fill={ZONES[zoneOf(chosen)].colour} />
          </G>
        )}
      </Svg>
    </View>
  );
}
