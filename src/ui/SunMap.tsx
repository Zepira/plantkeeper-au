import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { X } from 'phosphor-react-native';

import type { Pt } from '../domain/gardenMap';
import { SUN_BANDS, type SunCell, type SunSeason, bandOf } from '../domain/sunMap';
import { F, T, card, chip, round, text } from './theme';

/*
 * The sun map on the garden page (where beds would do best): each patch of ground coloured by its hours of direct sun
 * in the season picked, with the sunniest open spots numbered, and a key beside the map.
 */
export const SUN_COLOURS = [T.sun8, T.sun6, T.sun4, T.sun2, T.sun0] as const;
const SEASON_WORD: Record<SunSeason, string> = { summer: 'Midsummer', spring: 'Spring and autumn', winter: 'Midwinter' };

export function SunLayer({ cells, step, best, toScreen, scale }: { cells: SunCell[]; step: number; best: SunCell[]; toScreen: (p: Pt) => Pt; scale: number }) {
  const s = step * scale;
  return (
    <>
      {cells.map((c, i) => {
        const q = toScreen({ x: c.x - step / 2, y: c.y - step / 2 });
        return <View key={i} pointerEvents="none" style={{ position: 'absolute', left: q.x, top: q.y, width: s + 0.5, height: s + 0.5, backgroundColor: SUN_COLOURS[bandOf(c.hours)], opacity: 0.55 }} />;
      })}
      {best.map((c, i) => {
        const q = toScreen(c);
        return (
          <View key={`b-${i}`} pointerEvents="none" accessibilityLabel={`Sunny spot ${i + 1}: about ${Math.round(c.hours)} hours`}
            style={{ position: 'absolute', left: q.x - 14, top: q.y - 14, width: 28, height: 28, borderRadius: 999, backgroundColor: T.green, borderWidth: 2, borderColor: T.white, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 16, color: T.white }}>{i + 1}</Text>
          </View>
        );
      })}
    </>
  );
}

export function SunPanel({ season, setSeason, best, onClose, noPostcode }: {
  season: SunSeason; setSeason: (s: SunSeason) => void; best: SunCell[]; onClose: () => void; noPostcode: boolean;
}) {
  return (
    <View style={[card, { padding: 18, gap: 10 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={[text.h2, { flex: 1 }]} accessibilityRole="header">Sun map</Text>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close the sun map" style={round}><X size={18} color={T.ink} /></Pressable>
      </View>
      {noPostcode ? <Text style={text.body}>Add the garden's postcode to see where the sun falls.</Text> : <>
        <Text style={text.body}>Hours of direct sun on each part of the garden, from your postcode and the house, fences, sheds, trees and tall crops on the map.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {(['summer', 'spring', 'winter'] as const).map(k => (
            <Pressable key={k} onPress={() => setSeason(k)} accessibilityRole="radio" accessibilityState={{ selected: season === k }}
              style={[chip, { height: 36, backgroundColor: season === k ? T.green : T.tile }]}>
              <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: season === k ? T.white : T.ink }}>{SEASON_WORD[k]}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ gap: 4 }}>
          {SUN_BANDS.map((b, i) => (
            <View key={b.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 18, height: 18, borderRadius: 4, backgroundColor: SUN_COLOURS[i] }} />
              <Text style={text.small}>{b.label}{i === 1 ? ' (full sun for most fruiting crops)' : i === 3 ? ' (leafy greens and herbs cope)' : ''}</Text>
            </View>
          ))}
        </View>
        {best.length > 0 && (
          <View style={{ gap: 4 }}>
            <Text style={text.label}>Sunniest open ground</Text>
            {best.map((c, i) => <Text key={i} style={text.body}>{i + 1}. About {Math.round(c.hours * 2) / 2} hours of sun</Text>)}
            <Text style={text.small}>Good places for a new bed or pot garden. Check winter too: the sun is lower and shadows are longer.</Text>
          </View>
        )}
        <Text style={text.small}>An estimate: real shade depends on heights you haven't drawn, and neighbours' trees and houses.</Text>
      </>}
    </View>
  );
}
