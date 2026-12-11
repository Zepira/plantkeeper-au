import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Newsreader_400Regular, Newsreader_400Regular_Italic } from '@expo-google-fonts/newsreader';
import type { Climate, Plant } from './src/domain/types';
import { PLANTS } from './src/data/catalogue';
import { toEnginePlant } from './src/domain/catalogue';
import { DEFAULT_GARDEN, fill, gardenOf } from './src/domain/garden';
import { climateFor } from './src/data/climate';
import { SavedPlan, repository, useUser } from './src/data/backend';
import { Setup } from './src/ui/Setup';
import { Plan } from './src/ui/Plan';
import { keep } from './src/ui/util';
import { T } from './src/ui/theme';

interface Local extends SavedPlan { view: 'setup' | 'plan' }
const KEY = 'plantkeeper-au-v2';
const EMPTY: Local = { view: 'setup', name: 'My garden', postcode: '', garden: DEFAULT_GARDEN, selected: [], counts: {} };

export default function App() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Newsreader_400Regular, Newsreader_400Regular_Italic });
  const { user, ready } = useUser();

  /* The plan: kept in this browser always, and in Firestore when signed in. */
  const [plan, setPlan] = useState<Local>(() => ({ ...EMPTY, ...keep.get<Partial<Local>>(KEY, {}) }));
  const [catalogue, setCatalogue] = useState<Plant[]>(PLANTS);
  // The climate found for a postcode, kept with the postcode it belongs to.
  const [found, setFound] = useState<{ postcode: string; climate: Climate | null } | null>(null);
  const [saving, setSaving] = useState<'saved' | 'saving' | 'error' | null>(null);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => { repository.loadCatalogue().then(list => list && setCatalogue(list.map(toEnginePlant))); }, []);
  useEffect(() => { keep.set(KEY, plan); }, [plan]);

  // Climate follows the postcode.
  useEffect(() => {
    if (!plan.postcode) return undefined;
    let live = true;
    const postcode = plan.postcode;
    climateFor(postcode).then(c => { if (live) setFound({ postcode, climate: c }); });
    return () => { live = false; };
  }, [plan.postcode]);
  const climate = plan.postcode && found?.postcode === plan.postcode ? found.climate : null;
  const looking = !!plan.postcode && found?.postcode !== plan.postcode;

  // On sign-in: take the saved plan if there is one; otherwise save what's on screen.
  useEffect(() => {
    if (!user || loadedFor.current === user.uid) return;
    loadedFor.current = user.uid;
    repository.loadPlan(user.uid).then(saved => {
      if (saved && saved.postcode) setPlan(p => ({ ...p, ...saved, view: p.view }));
      setSaving('saved');
    }).catch(() => setSaving('error'));
  }, [user]);
  useEffect(() => { if (!user) loadedFor.current = null; }, [user]);

  // Save a second after the last change.
  useEffect(() => {
    if (!user || loadedFor.current !== user.uid || !plan.postcode) return undefined;
    setSaving('saving');
    const t = setTimeout(() => {
      const { view: _view, ...data } = plan;
      repository.savePlan(user.uid, data).then(() => setSaving('saved'), () => setSaving('error'));
    }, 1000);
    return () => clearTimeout(t);
  }, [plan, user]);

  const garden = useMemo(() => gardenOf(plan.garden), [plan.garden]);
  const selected = useMemo(() => plan.selected.map(id => catalogue.find(p => p.id === id)).filter(Boolean) as Plant[], [plan.selected, catalogue]);
  const update = useCallback((patch: Partial<Local>) => setPlan(p => ({ ...p, ...patch })), []);
  const toggle = useCallback((p: Plant) => setPlan(prev => {
    const has = prev.selected.includes(p.id), counts = { ...prev.counts };
    delete counts[p.id];
    return { ...prev, selected: has ? prev.selected.filter(id => id !== p.id) : [...prev.selected, p.id], counts };
  }), []);
  const setCount = useCallback((id: string, n: number) => setPlan(p => ({ ...p, counts: { ...p.counts, [id]: Math.max(1, Math.min(60, n)) } })), []);
  const choose = useCallback((ids: string[]) => setPlan(p => ({ ...p, selected: ids, counts: Object.fromEntries(ids.map(id => [id, 1])) })), []);

  if (!fontsLoaded || !ready) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: T.paper }}><ActivityIndicator color={T.green} /></View>;
  }
  return (
    <View style={{ flex: 1, backgroundColor: T.paper }}>
      <StatusBar style="dark" />
      {plan.view === 'setup' || !climate ? (
        <Setup climate={climate} loading={looking} pickPostcode={pc => update({ postcode: pc })} garden={garden}
          setGarden={patch => setPlan(p => { const g = gardenOf({ ...p.garden, ...patch }); return { ...p, garden: { kind: g.kind, size: g.size, sill: g.sill, pot: g.pot, pots: g.pots } }; })}
          onContinue={() => update({ view: 'plan' })} />
      ) : (
        <Plan catalogue={catalogue} climate={climate} garden={garden} selected={selected} counts={plan.counts} saving={user ? saving : null}
          toggle={toggle} setCount={setCount} choose={choose} fillBed={() => update({ counts: fill(garden, selected) })} onBack={() => update({ view: 'setup' })} />
      )}
    </View>
  );
}
