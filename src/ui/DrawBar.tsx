import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { ArrowCounterClockwise, Check, PenNib, Selection, X } from 'phosphor-react-native';

import { canFinish, sideLengths } from '../domain/drawing';
import { type AreaKind, KIND_WORD, PEN_KINDS, PRESETS, type Pt } from '../domain/gardenMap';
import { lengthWords } from '../domain/planImage';
import { Button } from './kit';
import { F, T, card, chip, round, text } from './theme';

/*
 * Drawing a new area on the map: drag a box (or a circle for pots, grow bags and trees), or, for the house, a shed, a
 * path or a fence, tap the corners with the pen. The map does the drawing; this sheet says how, and finishes or
 * cancels it. A typical-size shape is still one tap away for anyone who'd rather drag corners afterwards.
 */
export type DrawTool = 'box' | 'pen';

const an = (w: string) => (/^your /i.test(w) ? '' : /^[aeiou]/i.test(w) ? 'an ' : 'a ');

export function DrawBar({ kind, tool, pts, onTool, onFinish, onUndo, onTypical, onCancel }: {
  kind: AreaKind; tool: DrawTool; pts: Pt[];
  onTool: (t: DrawTool) => void; onFinish: () => void; onUndo: () => void; onTypical: () => void; onCancel: () => void;
}) {
  const word = KIND_WORD[kind].toLowerCase();
  const pen = PEN_KINDS[kind];
  const web = Platform.OS === 'web';
  const round_ = PRESETS[kind].shape === 'circle';
  const sides = tool === 'pen' ? sideLengths(pts, false) : [];
  return (
    <View style={[card, { padding: 18, gap: 10, flexShrink: 1 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={[text.h2, { flex: 1 }]} numberOfLines={1}>Draw {an(word)}{word}</Text>
        <Pressable onPress={onCancel} accessibilityRole="button" accessibilityLabel="Stop drawing" style={round}><X size={18} color={T.ink} /></Pressable>
      </View>
      {pen && (
        <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="radiogroup">
          <ToolChip on={tool === 'box'} label="Drag a box" icon={<Selection size={16} color={tool === 'box' ? T.green : T.ink} />} onPress={() => onTool('box')} />
          <ToolChip on={tool === 'pen'} label={pen === 'line' ? 'Draw a line' : 'Pen'} icon={<PenNib size={16} color={tool === 'pen' ? T.green : T.ink} />} onPress={() => onTool('pen')} />
        </View>
      )}
      <Text style={text.body} accessibilityLiveRegion="polite">
        {tool === 'box' && (round_
          ? `Drag across where it sits on the map, from one edge to the other.`
          : `Drag on the map from one corner to the other.${web ? ' Hold Shift for a square, Alt to draw from the middle.' : ''}`)}
        {tool === 'pen' && pen === 'poly' && (pts.length < 3
          ? `Tap each corner in turn. Sides snap square and to 10 cm${web ? ' (hold Ctrl for a free corner)' : ''}.`
          : 'Tap the first corner again to close it, or Finish.')}
        {tool === 'pen' && pen === 'line' && (pts.length < 2
          ? `Tap where the fence starts, then each corner along it${web ? ' (hold Ctrl for a free corner)' : ''}.`
          : 'Keep tapping along it, or Finish.')}
      </Text>
      {sides.length > 0 && <Text style={text.small}>Sides so far: {sides.map(lengthWords).join(', ')}.</Text>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {tool === 'pen' && (
          <>
            <Button label="Finish" onPress={onFinish} disabled={!canFinish(kind, pts)} icon={<Check size={18} color={canFinish(kind, pts) ? T.white : T.ink2} />} />
            <Pressable onPress={onUndo} disabled={!pts.length} accessibilityRole="button" accessibilityState={{ disabled: !pts.length }} style={[chip, { height: 48, paddingHorizontal: 16, opacity: pts.length ? 1 : 0.4 }]}>
              <ArrowCounterClockwise size={18} color={T.ink} /><Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.ink }}>Undo corner</Text>
            </Pressable>
          </>
        )}
      </View>
      <Pressable onPress={onTypical} accessibilityRole="button" style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 18, color: T.green }}>Add one at a typical size instead</Text>
      </Pressable>
    </View>
  );
}

function ToolChip({ on, label, icon, onPress }: { on: boolean; label: string; icon: React.ReactNode; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }}
      style={[chip, { height: 40, paddingHorizontal: 14, backgroundColor: on ? T.goSoft : T.tile, borderWidth: on ? 1.5 : 0, borderColor: T.green }]}>
      {icon}<Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: on ? T.green : T.ink }}>{label}</Text>
    </Pressable>
  );
}
