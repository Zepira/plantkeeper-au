import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { Diagram } from '../domain/learn';
import { SANS, T } from './theme';

/*
 * Simple diagrams for Learn how-tos (PLAN §7): drawn, not photos, so they're light, sharp at any size and in the app's
 * colours. Each has a plain-words description for screen readers. A how-to picks one with `diagram:` in its front matter.
 */

const W = 320, H = 170;
const label = (x: number, y: number, s: string, anchor: 'start' | 'middle' | 'end' = 'middle') => (
  <SvgText x={x} y={y} fontSize={11} fontFamily={SANS} fill={T.ink2} textAnchor={anchor}>{s}</SvgText>
);
const leaf = (x: number, y: number, dir: 1 | -1, size = 18) => (
  <Path d={`M${x},${y} q${dir * size * 0.6},${-size * 0.5} ${dir * size},0 q${-dir * size * 0.4},${size * 0.45} ${-dir * size},0 z`} fill={T.canopy} stroke={T.canopyEdge} strokeWidth={1} />
);

function PinchOut() {
  // Before: one stem with its tip; after: two shoots from the leaf pair below the pinch.
  return (
    <>
      <Line x1={90} y1={150} x2={90} y2={40} stroke={T.grow} strokeWidth={4} strokeLinecap="round" />
      {[130, 100, 70].map(y => <G key={y}>{leaf(90, y, -1)}{leaf(90, y, 1)}</G>)}
      <Circle cx={90} cy={40} r={6} fill={T.canopy} stroke={T.canopyEdge} />
      <Line x1={74} y1={55} x2={106} y2={55} stroke={T.red} strokeWidth={2} strokeDasharray="4 3" />
      {label(112, 58, 'pinch here', 'start')}
      {label(90, 166, 'Before')}
      <Path d="M150,90 h24" stroke={T.ink2} strokeWidth={1.5} />
      <Path d="M170,84 l6,6 l-6,6" stroke={T.ink2} strokeWidth={1.5} fill="none" />
      <Line x1={240} y1={150} x2={240} y2={72} stroke={T.grow} strokeWidth={4} strokeLinecap="round" />
      {[130, 100].map(y => <G key={y}>{leaf(240, y, -1)}{leaf(240, y, 1)}</G>)}
      <Path d="M240,74 q-8,-14 -22,-26" stroke={T.grow} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d="M240,74 q8,-14 22,-26" stroke={T.grow} strokeWidth={3} fill="none" strokeLinecap="round" />
      {leaf(218, 48, -1, 14)}{leaf(262, 48, 1, 14)}
      {label(240, 166, 'After: two new shoots')}
    </>
  );
}

function TieIn() {
  return (
    <>
      <Rect x={150} y={18} width={10} height={134} rx={2} fill={T.timber} />
      <Path d="M120,158 C118,120 126,80 124,22" stroke={T.grow} strokeWidth={4} fill="none" strokeLinecap="round" />
      {leaf(122, 120, -1)}{leaf(124, 70, -1)}
      {/* A loose figure eight: one loop round the stem, one round the stake, crossing between them. */}
      <Path d="M124,88 C112,80 112,100 124,96 L150,88 C166,80 166,100 150,96 L124,88" stroke={T.ink} strokeWidth={1.8} fill="none" />
      {label(184, 84, 'cross the tie between', 'start')}
      {label(184, 98, 'stem and stake', 'start')}
      <Line x1={180} y1={90} x2={160} y2={92} stroke={T.ink2} strokeWidth={1} strokeDasharray="3 3" />
      {label(160, 168, 'Loose, so the stem can thicken')}
    </>
  );
}

function HandPollinate() {
  const flower = (x: number, y: number) => (
    <G>
      {[0, 72, 144, 216, 288].map(a => (
        <Ellipse key={a} cx={x + 14 * Math.cos((a * Math.PI) / 180)} cy={y + 14 * Math.sin((a * Math.PI) / 180)} rx={10} ry={7}
          transform={`rotate(${a} ${x + 14 * Math.cos((a * Math.PI) / 180)} ${y + 14 * Math.sin((a * Math.PI) / 180)})`} fill={T.heat} opacity={0.85} />
      ))}
      <Circle cx={x} cy={y} r={6} fill={T.plantFallback} />
    </G>
  );
  return (
    <>
      {/* Male: a plain thin stem. */}
      <Line x1={80} y1={150} x2={80} y2={78} stroke={T.grow} strokeWidth={3} />
      {flower(80, 60)}
      {label(80, 166, 'Male: plain thin stem')}
      {/* Female: a tiny fruit behind the flower. */}
      <Line x1={240} y1={150} x2={240} y2={112} stroke={T.grow} strokeWidth={3} />
      <Ellipse cx={240} cy={96} rx={8} ry={16} fill={T.grow} />
      {flower(240, 66)}
      {label(240, 166, 'Female: tiny fruit behind')}
      <Path d="M100,48 Q160,14 220,48" stroke={T.ink} strokeWidth={1.8} fill="none" strokeDasharray="5 4" />
      <Path d="M212,40 l9,8 l-11,3" stroke={T.ink} strokeWidth={1.8} fill="none" />
      {label(160, 22, 'dab pollen onto the centre')}
    </>
  );
}

function Thin() {
  const xs = [30, 52, 74, 96, 118, 140, 162, 184, 206, 228, 250, 272, 294];
  const keep = (i: number) => i % 3 === 0;
  return (
    <>
      <Rect x={14} y={112} width={292} height={16} rx={4} fill={T.soil} />
      {xs.map((x, i) => (
        <G key={x}>
          <Line x1={x} y1={112} x2={x} y2={keep(i) ? 70 : 88} stroke={T.grow} strokeWidth={2} />
          {leaf(x, keep(i) ? 74 : 90, -1, keep(i) ? 14 : 9)}{leaf(x, keep(i) ? 74 : 90, 1, keep(i) ? 14 : 9)}
          {!keep(i) && <Path d={`M${x - 6},${108} l12,-12 M${x + 6},${108} l-12,-12`} stroke={T.red} strokeWidth={2} />}
        </G>
      ))}
      <Line x1={30} y1={44} x2={96} y2={44} stroke={T.ink2} strokeWidth={1} />
      <Line x1={30} y1={40} x2={30} y2={48} stroke={T.ink2} strokeWidth={1} />
      <Line x1={96} y1={40} x2={96} y2={48} stroke={T.ink2} strokeWidth={1} />
      {label(63, 36, 'spacing from the guide')}
      {label(160, 150, 'Keep the strongest; snip the rest at soil level')}
    </>
  );
}

const DRAW: Record<Diagram, { el: () => React.ReactElement; says: string }> = {
  'pinch-out': { el: PinchOut, says: 'Pinch the growing tip just above a pair of leaves; two new shoots grow from below the cut.' },
  'tie-in': { el: TieIn, says: 'Tie the stem to its stake with a loose figure eight, crossing the tie between stem and stake.' },
  'hand-pollinate': { el: HandPollinate, says: 'Take pollen from a male flower, on a plain thin stem, to the centre of a female flower, which has a tiny fruit behind it.' },
  thin: { el: Thin, says: 'In a crowded row, keep the strongest seedlings at the right spacing and snip the others at soil level.' },
};

export function HowToDiagram({ kind, width }: { kind: Diagram; width: number }) {
  const d = DRAW[kind];
  const w = Math.min(width, 480);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={d.says} style={{ alignItems: 'center', backgroundColor: T.tile, borderRadius: 16, paddingVertical: 8 }}>
      <Svg width={w} height={(w * H) / W} viewBox={`0 0 ${W} ${H}`}>{d.el()}</Svg>
    </View>
  );
}
