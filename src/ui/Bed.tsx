import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { Cycle, Plant, Stage } from '../domain/types';
import { STAGE_WORD, grownAt, stageAt } from '../domain/windows';
import { COLOUR } from '../domain/plants';
import { Garden, arrange, gridIn, layoutBed, metres, usedIn } from '../domain/garden';
import { dateOfWeek, shortDate } from './util';
import { SANS, T, card, quiet, quietText, text } from './theme';

/* One planting seen from above: a circle as wide as it grows. Dashed in the plant's colour before it starts, a seedling
   while in punnets, a green disc that widens as it grows, the plant's colour when ready, a faint ring when finished. */
function Canopy({ x, y, R, stage, grown, colour }: { x: number; y: number; R: number; stage: Stage; grown: number; colour: string }) {
  const live = stage === 'growing' || stage === 'pick';
  const r = stage === 'growing' ? R * (0.3 + 0.7 * grown) : R;
  const s = live ? Math.min(6, R * 0.25) * (stage === 'pick' ? 1 : 0.25 + 0.75 * grown) : 0;
  return (
    <G x={x} y={y}>
      {live && <Circle cx={s * 0.6} cy={s * 0.8} r={r} fill={T.shade} />}
      <Circle r={r} fill={stage === 'pick' ? colour : live ? T.grow : 'none'} stroke={live ? 'rgba(29,29,31,0.2)' : stage === 'punnets' ? T.grow : colour}
        strokeOpacity={stage === 'done' ? 0.45 : 0.8} strokeWidth={1.2} strokeDasharray={live || stage === 'done' ? undefined : '3 3'} />
      {stage === 'punnets' && <Circle r={Math.max(2.5, Math.min(5, R * 0.24))} fill="#FFFFFF" stroke={T.grow} strokeWidth={1.5} />}
    </G>
  );
}

function Tag({ x, y, word }: { x: number; y: number; word: string }) {
  const w = word.length * 7.2 + 16;
  return (
    <G x={x} y={y}>
      <Rect x={-w / 2} y={-10} width={w} height={20} rx={10} fill="#FFFFFF" stroke="rgba(29,29,31,0.1)" />
      <SvgText y={4.5} textAnchor="middle" fontSize={13} fontWeight="600" fill={T.ink} fontFamily={SANS}>{word}</SvgText>
    </G>
  );
}

export function Bed({ plants, counts, cycles, garden, week, width, onFill }: {
  plants: Plant[]; counts: Record<string, number>; cycles: Record<string, Cycle | null>; garden: Garden; week: number; width: number; onFill: () => void;
}) {
  const [why, setWhy] = useState(false);
  const ground = garden.unit === 'squares';
  const standUp = ground && width < 420 && garden.cols >= garden.rows * 1.5;
  const [rows, cols] = standUp ? [garden.cols, garden.rows] : [garden.rows, garden.cols];
  const lay = useMemo(() => (ground ? layoutBed(plants, counts, rows, cols) : null), [plants, counts, rows, cols, ground]);
  const used = usedIn(garden, plants, counts), room = garden.capacity - used;
  const canFill = room > 0 && plants.some(p => !garden.misfit(p) && garden.costOf(p) <= room);
  const stage = (p: Plant) => stageAt(cycles[p.id] ?? null, week);
  const alive = plants.some(p => ['punnets', 'growing', 'pick'].includes(stage(p)));
  const thing = garden.kind === 'sill' ? 'box' : garden.kind === 'pots' ? 'pots' : garden.kind;

  const left = 44, top = 40, right = 30, board = garden.kind === 'bed' ? 6 : 0;
  const cell = ground ? Math.max(10, Math.min(56, Math.floor((width - left - right) / cols))) : 0;
  const w = cols * cell, h = rows * cell;

  return (
    <View style={card}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, minHeight: 44 }}>
        <Text style={text.serif}>Your {thing} on {shortDate(dateOfWeek(week))}</Text>
        {canFill && <Pressable onPress={onFill} style={quiet}><Text style={quietText}>Fill the {thing}</Text></Pressable>}
      </View>
      <View style={{ alignItems: 'center', marginTop: 8 }}>
        {ground && lay ? (
          <Svg width={w + left + right} height={h + top + 24}>
            {/* North is up: tall plants are placed along the south (bottom) edge so they don't shade the rest. */}
            <G x={w + left + 14} y={14}>
              <Path d="M0,-9 L5,5 L0,2 L-5,5 Z" fill={T.ink2} />
              <SvgText y={20} textAnchor="middle" fontSize={11} fontWeight="600" fill={T.ink2} fontFamily={SANS}>N</SvgText>
            </G>
            <G>
              <Line x1={left} y1={top - board - 14} x2={left + w} y2={top - board - 14} stroke={T.ink2} />
              <SvgText x={left + w / 2} y={top - board - 20} textAnchor="middle" fontSize={13} fill={T.ink2} fontFamily={SANS}>{metres(cols)}</SvgText>
              <SvgText x={left - board - 8} y={top + h / 2 + 4} textAnchor="end" fontSize={13} fill={T.ink2} fontFamily={SANS}>{metres(rows)}</SvgText>
            </G>
            <G x={left} y={top}>
              {board > 0 && <Rect x={-board + 5} y={-board + 6} width={w + 2 * board} height={h + 2 * board} rx={3} fill={T.shade} />}
              {board > 0 && <Rect x={-board} y={-board} width={w + 2 * board} height={h + 2 * board} rx={3} fill="#FFFFFF" stroke={T.ink} strokeWidth={1.25} />}
              <Rect width={w} height={h} fill={T.paper} />
              {Array.from({ length: cols - 1 }, (_, i) => <Line key={'v' + i} x1={(i + 1) * cell} y1={0} x2={(i + 1) * cell} y2={h} stroke={T.hair2} strokeWidth={0.5} />)}
              {Array.from({ length: rows - 1 }, (_, i) => <Line key={'h' + i} x1={0} y1={(i + 1) * cell} x2={w} y2={(i + 1) * cell} stroke={T.hair2} strokeWidth={0.5} />)}
              {lay.blocks.map(b => {
                const colour = COLOUR[b.plant.id] || '#B8923A', n = counts[b.plant.id] || 1, bw = b.w * cell, bh = b.h * cell;
                const strip = bh >= 50 && bw >= 34 ? 22 : 0, roomH = bh - strip;
                const { across, down } = gridIn(n, bw, roomH);
                const cw = bw / across, ch = roomH / down, R = Math.max(1.5, Math.min(cw, ch) / 2 - Math.max(2, Math.min(cw, ch) * 0.08));
                const c = cycles[b.plant.id] ?? null, st = stageAt(c, week), g = grownAt(c, week);
                const fit = Math.floor((bw - 20) / 7.2);
                return (
                  <G key={b.plant.id} x={b.x * cell} y={b.y * cell}>
                    <Rect x={1.5} y={1.5} width={Math.max(1, bw - 3)} height={Math.max(1, bh - 3)} rx={7} fill={colour} fillOpacity={0.1} stroke={colour} strokeOpacity={0.42} />
                    {Array.from({ length: n }, (_, i) => {
                      const row = Math.floor(i / across), inRow = row === down - 1 ? n - row * across : across;
                      return <Canopy key={i} x={(bw - inRow * cw) / 2 + ((i % across) + 0.5) * cw} y={(row + 0.5) * ch + (strip ? 3 : 0)} R={R} stage={st} grown={g} colour={colour} />;
                    })}
                    {bw >= 30 && bh >= 24 && <Tag x={bw / 2} y={strip ? bh - 15 : bh / 2} word={b.plant.name.length <= fit ? b.plant.name : b.plant.name.slice(0, Math.max(2, fit))} />}
                  </G>
                );
              })}
              <Rect width={w} height={h} fill="none" stroke={T.ink} strokeWidth={1.25} strokeDasharray={board ? undefined : '5 3'} />
            </G>
          </Svg>
        ) : (
          <Slots garden={garden} plants={plants} counts={counts} cycles={cycles} week={week} width={width} />
        )}
      </View>
      {!alive && <Text style={[text.muted, { textAlign: 'center', marginTop: 10 }]}>Nothing is planted on this date.</Text>}
      {ground && lay && lay.over > 0 && <Text style={[text.body, { color: T.red, marginTop: 12 }]}>The plants need {lay.over} more squares than the {thing} has, so the drawing shows them shrunk to fit. Use fewer plantings or a bigger {thing}.</Text>}
      {!ground && used > garden.capacity && <Text style={[text.body, { color: T.red, marginTop: 12 }]}>You chose {used} plantings and there is room for {garden.capacity}. The last {used - garden.capacity} are not shown.</Text>}
      {plants.filter(p => garden.misfit(p)).map(p => <Text key={p.id} style={[text.body, { color: T.red, marginTop: 8 }]}>⊘ {p.name}. {garden.misfit(p)}.</Text>)}
      {lay?.apart.map(([a, b, why], i) => <Text key={'a' + i} style={[text.body, { marginTop: 10 }]}><Text style={{ color: T.red, fontFamily: 'Inter_600SemiBold' }}>⊘ {a.name} and {b.name.toLowerCase()} are side by side and should be apart. </Text>{why}.</Text>)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
        {plants.map(p => {
          const st = stage(p), fill = st === 'pick' ? COLOUR[p.id] : st === 'growing' ? T.grow : st === 'punnets' ? '#FFFFFF' : 'transparent';
          return (
            <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 190 }}>
              <View style={{ width: 12, height: 12, borderRadius: 999, backgroundColor: fill, borderWidth: 1.5, borderColor: st === 'punnets' ? T.grow : T.hair2 }} />
              <Text style={text.body}>{p.name}</Text>
              <Text style={text.muted}>{cycles[p.id] ? STAGE_WORD[st] : 'Not suited here'}</Text>
            </View>
          );
        })}
      </View>
      {lay && lay.together.length > 0 && (
        <View style={{ marginTop: 14 }}>
          <Pressable onPress={() => setWhy(!why)}><Text style={[text.strong, { color: T.green }]}>✓ {lay.together.length} good {lay.together.length === 1 ? 'pair' : 'pairs'} side by side {why ? '▲' : '▼'}</Text></Pressable>
          {why && lay.together.map(([a, b, r], i) => <Text key={i} style={[text.body, { marginTop: 6 }]}><Text style={{ fontFamily: 'Inter_600SemiBold' }}>{a.name} and {b.name.toLowerCase()}. </Text>{r}.</Text>)}
        </View>
      )}
    </View>
  );
}

/* A windowsill box or a set of pots: one place per planting, in the same companion-aware order as the bed. */
function Slots({ garden, plants, counts, cycles, week, width }: { garden: Garden; plants: Plant[]; counts: Record<string, number>; cycles: Record<string, Cycle | null>; week: number; width: number }) {
  const items: Plant[] = [];
  arrange(plants, p => counts[p.id] || 1).forEach(p => { for (let i = 0; i < (counts[p.id] || 1); i += 1) items.push(p); });
  const n = garden.capacity, pots = garden.kind === 'pots', gap = pots ? 14 : 6, d = pots ? Math.round(46 + garden.pot * 0.9) : Math.max(40, Math.min(76, Math.floor((width - 20 + gap) / n) - gap));
  const per = Math.max(1, Math.min(n, Math.floor((width - 20 + gap) / (d + gap)))), rowsN = Math.ceil(n / per);
  const W = per * (d + gap) - gap + 20, H = rowsN * (d + 24 + gap) + 20;
  return (
    <Svg width={W} height={H}>
      {!pots && <Rect x={1} y={1} width={W - 2} height={H - 2} rx={12} fill="#FFFFFF" stroke={T.ink} strokeWidth={1.5} />}
      {Array.from({ length: n }, (_, i) => {
        const p = items[i], cx = 10 + (i % per) * (d + gap) + d / 2, cy = 10 + Math.floor(i / per) * (d + 24 + gap) + d / 2, R = d / 2 - 1;
        const c = p ? cycles[p.id] ?? null : null;
        return (
          <G key={i}>
            {pots && <Circle cx={cx + 4} cy={cy + 5} r={R} fill={T.shade} />}
            {pots && <Circle cx={cx} cy={cy} r={R} fill="#FFFFFF" stroke={T.ink} strokeWidth={1.5} />}
            <Circle cx={cx} cy={cy} r={R * 0.82} fill={T.paper} />
            {p ? <Canopy x={cx} y={cy} R={R * 0.66} stage={stageAt(c, week)} grown={grownAt(c, week)} colour={COLOUR[p.id]} />
              : <Circle cx={cx} cy={cy} r={R * 0.45} fill="none" stroke={T.ink2} strokeOpacity={0.5} strokeDasharray="2.5 2.5" />}
            {p && <SvgText x={cx} y={cy + d / 2 + 16} textAnchor="middle" fontSize={13} fontWeight="600" fill={T.ink} fontFamily={SANS}>{p.name.length > 11 ? p.name.slice(0, 10) + '…' : p.name}</SvgText>}
          </G>
        );
      })}
    </Svg>
  );
}
