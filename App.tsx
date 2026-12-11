import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import type { Climate, Plant } from './src/domain/types';
import { byId } from './src/domain/plants';
import { DEFAULT_GARDEN, GardenInput, fill, gardenOf } from './src/domain/garden';
import { STATIONS, climateFor } from './src/data/climate';
import { Setup } from './src/ui/Setup';
import { Plan } from './src/ui/Plan';
import { keep } from './src/ui/util';
import { T } from './src/ui/theme';

interface Saved { view: 'setup' | 'plan'; postcode: string; station: string; garden: GardenInput; selected: string[]; counts: Record<string, number> }
const KEY = 'plantkeeper-au-v1';

export default function App() {
  const saved = useMemo(() => keep.get<Saved | null>(KEY, null), []);
  const [view, setView] = useState<Saved['view']>(saved?.view ?? 'setup');
  const [climate, setClimate] = useState<Climate | null>(() =>
    saved?.postcode ? climateFor(saved.postcode) : saved?.station ? Object.values(STATIONS).find(s => s.place === saved.station) ?? null : null);
  const [gardenRaw, setGardenRaw] = useState<GardenInput>(saved?.garden ?? DEFAULT_GARDEN);
  const [selected, setSelected] = useState<Plant[]>(() => (saved?.selected ?? []).map(byId).filter(Boolean) as Plant[]);
  const [counts, setCounts] = useState<Record<string, number>>(saved?.counts ?? {});
  const garden = useMemo(() => gardenOf(gardenRaw), [gardenRaw]);

  useEffect(() => {
    const s: Saved = { view, postcode: climate?.postcode ?? '', station: climate?.postcode ? '' : climate?.place ?? '', garden: gardenRaw, selected: selected.map(p => p.id), counts };
    keep.set(KEY, s);
  }, [view, climate, gardenRaw, selected, counts]);

  const toggle = useCallback((p: Plant) => {
    setSelected(prev => (prev.some(s => s.id === p.id) ? prev.filter(s => s.id !== p.id) : [...prev, p]));
    setCounts(prev => { const next = { ...prev }; delete next[p.id]; return next; });
  }, []);
  const setCount = useCallback((id: string, n: number) => setCounts(prev => ({ ...prev, [id]: Math.max(1, Math.min(60, n)) })), []);
  const choose = useCallback((ids: string[]) => {
    const picked = ids.map(byId).filter(Boolean) as Plant[];
    if (picked.length) { setSelected(picked); setCounts(Object.fromEntries(picked.map(p => [p.id, 1]))); }
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: T.paper }}>
      <StatusBar style="dark" />
      {view === 'setup' || !climate ? (
        <Setup climate={climate} setClimate={setClimate} garden={garden}
          setGarden={patch => setGardenRaw(prev => { const g = gardenOf({ ...prev, ...patch }); return { kind: g.kind, size: g.size, sill: g.sill, pot: g.pot, pots: g.pots }; })}
          onContinue={() => setView('plan')} />
      ) : (
        <Plan climate={climate} garden={garden} selected={selected} counts={counts} toggle={toggle} setCount={setCount} choose={choose}
          fillBed={() => setCounts(fill(garden, selected))} onBack={() => setView('setup')} />
      )}
    </View>
  );
}
