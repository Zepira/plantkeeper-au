import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { ArrowsOutCardinal, Eye, EyeSlash, MagnifyingGlass, Trash } from 'phosphor-react-native';

import { type Place, type Suggestion, esriReady, locateAddress, suggestAddresses } from '../data/esri';
import type { Site } from '../domain/gardenMap';
import { Chip, Label } from './kit';
import { LoadingMark } from './Loading';
import { F, T, chip, text } from './theme';

/*
 * Find my plot (ADR 0012): search an Australian address, and the map jumps there with the aerial photo underneath.
 * Then the person taps their house, and that point (not the address, not the search result) is kept with the garden.
 * Once found: how see-through the photo is, hide or show it, move it to line up with what's drawn, or forget it.
 */
export function FindPlot(props: {
  site?: Site; pinning: boolean; moving: boolean;
  onFound: (p: Place) => void; onCancelPin: () => void; onChange: (s: Site) => void; onMove: (on: boolean) => void; onRemove: () => void;
}) {
  const { site } = props;
  const [searching, setSearching] = useState(!site);
  if (!esriReady) {
    return (
      <View style={{ gap: 6 }}>
        <Label>Aerial photo</Label>
        <Text style={text.small}>Finding your plot on an aerial photo isn’t switched on yet. Add a picture of a plan below instead.</Text>
      </View>
    );
  }
  if (props.pinning) {
    return (
      <View style={{ gap: 8, backgroundColor: T.tile, borderRadius: 14, padding: 12 }}>
        <Text style={text.strong}>Tap your house</Text>
        <Text style={text.body} accessibilityLiveRegion="polite">Find your place on the photo (zoom and drag if you need to), then tap your house. That spot is kept with your garden.</Text>
        <Pressable onPress={props.onCancelPin} accessibilityRole="button" style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 18, color: T.green }}>Cancel</Text>
        </Pressable>
      </View>
    );
  }
  if (!site || searching) return <Search onFound={p => { setSearching(false); props.onFound(p); }} onCancel={site ? () => setSearching(false) : undefined} />;
  return (
    <View style={{ gap: 8 }}>
      <Label>Aerial photo</Label>
      <Text style={text.small}>{props.moving ? 'Drag the photo until your house lines up with the one you’ve drawn.' : 'Your garden is pinned on the aerial photo, true to size and north up.'}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {[0.5, 0.75, 1].map(o => <Chip key={o} label={o === 1 ? 'Solid' : `${o * 100}%`} on={Math.abs(site.opacity - o) < 0.01} onPress={() => props.onChange({ ...site, opacity: o, shown: true })} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Small onPress={() => props.onChange({ ...site, shown: !site.shown })} on={!site.shown} icon={site.shown ? <EyeSlash size={18} color={T.ink} /> : <Eye size={18} color={T.green} />} label={site.shown ? 'Hide it' : 'Show it'} />
        <Small onPress={() => props.onMove(!props.moving)} on={props.moving} icon={<ArrowsOutCardinal size={18} color={props.moving ? T.green : T.ink} />} label={props.moving ? 'Done moving' : 'Move the photo'} />
        <Small onPress={() => setSearching(true)} icon={<MagnifyingGlass size={18} color={T.ink} />} label="Find again" />
        <Small onPress={props.onRemove} icon={<Trash size={18} color={T.red} />} label="Remove" danger />
      </View>
      <Text style={text.small}>Imagery: Esri and its partners (Nearmap, Airbus, Maxar).</Text>
    </View>
  );
}

function Small({ onPress, icon, label, on, danger }: { onPress: () => void; icon: React.ReactNode; label: string; on?: boolean; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 14, backgroundColor: on ? T.goSoft : T.tile }]}>
      {icon}<Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: danger ? T.red : on ? T.green : T.ink }}>{label}</Text>
    </Pressable>
  );
}

/** The address box, with suggestions as you type (a moment after you stop). */
function Search({ onFound, onCancel }: { onFound: (p: Place) => void; onCancel?: () => void }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState<Suggestion[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const live = useRef<AbortController | null>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      live.current?.abort();
      if (q.trim().length < 3) { setList([]); return; }
      const c = new AbortController();
      live.current = c;
      suggestAddresses(q, c.signal).then(setList, e => { if (!c.signal.aborted) setError(e instanceof Error ? e.message : String(e)); });
    }, 300);
    return () => clearTimeout(t);
  }, [q]);
  const pick = async (text: string, magicKey?: string) => {
    setBusy(true);
    setError(undefined);
    try {
      const p = await locateAddress(text, magicKey);
      if (p) onFound(p);
      else setError('No match for that address. Try the street and suburb.');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: 8 }}>
      <Label>Find your plot</Label>
      <Text style={text.small}>Type your address and the map jumps there, with an aerial photo underneath to trace over. Your address goes to Esri to find it; PlantKeeper keeps only the spot you tap, not the address.</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput value={q} onChangeText={t => { setQ(t); setError(undefined); }} onSubmitEditing={() => q.trim() && pick(q.trim())} placeholder="12 Example Street, Suburb" placeholderTextColor={T.placeholder}
          accessibilityLabel="Your address" autoComplete="street-address" returnKeyType="search"
          style={{ flex: 1, minHeight: 44, borderRadius: 12, backgroundColor: T.tile, paddingHorizontal: 12, fontFamily: F.sans, fontSize: 16, lineHeight: 22, color: T.ink, outlineStyle: 'none' } as object} />
        {busy && <LoadingMark small />}
      </View>
      {list.length > 0 && (
        <View accessibilityRole="list" style={{ borderRadius: 12, borderWidth: 1, borderColor: T.hair, overflow: 'hidden' }}>
          {list.map(s => (
            <Pressable key={s.magicKey} onPress={() => pick(s.text, s.magicKey)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderBottomWidth: 1, borderColor: T.hair, backgroundColor: T.card }}>
              <Text style={text.body} numberOfLines={2}>{s.text}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {!!error && <Text style={[text.small, { color: T.red }]} accessibilityLiveRegion="polite">{error}</Text>}
      {onCancel && (
        <Pressable onPress={onCancel} accessibilityRole="button" style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 18, color: T.green }}>Keep where it is</Text>
        </Pressable>
      )}
    </View>
  );
}
