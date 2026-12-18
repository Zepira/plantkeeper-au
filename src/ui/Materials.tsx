import React, { useMemo } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path } from 'react-native-svg';

import type { Area, Material } from '../domain/gardenMap';
import { soilMarks } from '../domain/texture';
import { T } from './theme';

/*
 * How beds and containers look on the map and in the bed editor: soil painted as soft washes and clods (texture.ts),
 * and the rim or edge in what the thing is made of. Drawing only; nothing here changes what grows where.
 */

/** Each material's colour, for a pot's rim or a raised bed's edge. */
export const MATERIAL_COLOUR: Record<Material, string> = {
  terracotta: T.terracotta, plastic: T.plastic, glazed: T.glazed, concrete: T.concrete, fabric: T.fabric,
  timber: T.timber, steel: T.steel, brick: T.brick, none: T.soilEdge,
};

/** How thick a rim or edge is drawn, cm: pots have thin walls, raised beds thicker sleepers or bricks. */
export function rimCm(a: Area, m: Material): number {
  if (m === 'none') return 0;
  if (a.kind === 'bed') return m === 'brick' ? 11 : m === 'steel' ? 3 : 7;
  const across = a.diameterCm ?? Math.min(a.widthCm ?? 40, a.lengthCm ?? 40);
  return Math.max(1.5, Math.min(5, across * (m === 'fabric' ? 0.04 : 0.07)));
}

/** The soil texture over an area's box (w × h px at s px a cm), clipped to an outline when one is given. */
/** Memoised: panning moves the area, not its soil, so the hundreds of marks aren't redrawn on every frame. */
export const SoilLayer = React.memo(function SoilLayer({ w, h, s, id, clip }: { w: number; h: number; s: number; id: string; clip?: string }) {
  const wCm = Math.round(w / s), hCm = Math.round(h / s);
  const marks = useMemo(() => soilMarks(id, wCm, hCm), [id, wCm, hCm]);
  if (w < 6 || h < 6) return null;
  const clipId = `soil-${id}`;
  const tone = (t: 'dark' | 'light') => (t === 'dark' ? T.soilDark : T.soilLight);
  // Clods too small to see at this zoom are left out; washes always show.
  const clodMin = 0.6 / s;
  return (
    <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      {clip && <Defs><ClipPath id={clipId}><Path d={clip} /></ClipPath></Defs>}
      <G clipPath={clip ? `url(#${clipId})` : undefined}>
        {marks.washes.map((m, i) => <Ellipse key={`w${i}`} cx={m.x * s} cy={m.y * s} rx={m.rx * s} ry={m.ry * s} fill={tone(m.tone)} opacity={m.tone === 'dark' ? 0.16 : 0.22} />)}
        {marks.clods.filter(c => c.r >= clodMin).map((c, i) => <Circle key={`c${i}`} cx={c.x * s} cy={c.y * s} r={c.r * s} fill={tone(c.tone)} opacity={c.tone === 'dark' ? 0.26 : 0.34} />)}
      </G>
    </Svg>
  );
});
