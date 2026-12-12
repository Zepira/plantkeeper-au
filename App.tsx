import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Newsreader_400Regular, Newsreader_400Regular_Italic } from '@expo-google-fonts/newsreader';

import { SavedPlan, firebaseReady, repository, useUser } from './src/data/backend';
import { RECORDS } from './src/data/catalogue';
import { climateFor } from './src/data/climate';
import { MODEL_DATA } from './src/data/consumption';
import { SOURCES } from './src/data/sources';
import tipsJson from './src/data/tips.json';
import { type Answers, readAnswers, householdFor } from './src/domain/answers';
import { toEnginePlant } from './src/domain/catalogue';
import { checkPlanting } from './src/domain/checks';
import { estimateConsumption, withVarieties } from './src/domain/consumption';
import { DEFAULT_GARDEN, fill, gardenOf } from './src/domain/garden';
import { type Garden, KIND_WORD, gardenFromPlan, isPlanting, layoutInputFor, newId } from './src/domain/gardenMap';
import { recommendStarters } from './src/domain/recommend';
import type { PlantRecord } from './src/domain/schema';
import { seasonAt, seasonsOf } from './src/domain/seasons';
import { type Tip, tipsFor } from './src/domain/tips';
import type { Climate, Plant } from './src/domain/types';
import type { Prices } from './src/domain/value';
import { isOwn } from './src/domain/userPlants';
import { weekClimate } from './src/domain/windows';
import { GardenList } from './src/ui/GardenList';
import { GardenMap, areaSummary, sizeWords } from './src/ui/GardenMap';
import { Plan } from './src/ui/Plan';
import { PlantDetail } from './src/ui/PlantDetail';
import { Settings } from './src/ui/Settings';
import { SignInScreen } from './src/ui/SignInScreen';
import { Setup } from './src/ui/Setup';
import { StartHere } from './src/ui/StartHere';
import { T } from './src/ui/theme';
import { keep } from './src/ui/util';
import { Welcome } from './src/ui/Welcome';
import { YourPlants } from './src/ui/YourPlants';

type Screen = 'welcome' | 'start' | 'settings' | 'plants' | 'detail' | 'setup' | 'plan' | 'gardens' | 'map';
interface Local extends SavedPlan { view: Screen; detail?: string; back?: Screen }
const KEY = 'plantkeeper-au-v2';
const OWN_KEY = 'plantkeeper-au-own-plants';
const GARDENS_KEY = 'plantkeeper-au-gardens';
const EMPTY: Local = { view: 'welcome', name: 'My garden', postcode: '', garden: DEFAULT_GARDEN, selected: [], counts: {} };
const TIPS = tipsJson as Tip[];
const todayISO = () => new Date().toLocaleDateString('en-CA');

/** Only what belongs in the saved plan document (the rules refuse anything else). */
const toSaved = ({ name, postcode, garden, selected, counts, prices, answers, stagger, gardenId, areaId }: Local): SavedPlan =>
  JSON.parse(JSON.stringify({ name, postcode, garden, selected, counts, prices, answers, stagger, gardenId, areaId }));

export default function App() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Newsreader_400Regular, Newsreader_400Regular_Italic });
  const { user, ready } = useUser();

  /* The plan: kept in this browser always, and in Firestore when signed in. First visit starts with the welcome. */
  const [plan, setPlan] = useState<Local>(() => {
    const saved = keep.get<Partial<Local>>(KEY, {});
    const done = readAnswers(saved.answers).done;
    return { ...EMPTY, ...saved, view: done ? (saved.view && saved.view !== 'welcome' ? saved.view : 'start') : 'welcome' };
  });
  const [catalogueRecords, setCatalogueRecords] = useState<PlantRecord[]>(RECORDS);
  /* Their own plants: Firestore when signed in, this browser when not. */
  const [own, setOwn] = useState<PlantRecord[]>(() => keep.get<PlantRecord[]>(OWN_KEY, []));
  /* Their gardens (M1): Firestore when signed in, this browser when Firebase isn't set up. */
  const [gardens, setGardens] = useState<Garden[]>(() => (firebaseReady ? [] : keep.get<Garden[]>(GARDENS_KEY, [])));
  const [found, setFound] = useState<{ postcode: string; climate: Climate | null } | null>(null);
  const [saving, setSaving] = useState<'saved' | 'saving' | 'error' | null>(null);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => { repository.loadCatalogue().then(list => list && setCatalogueRecords(list)); }, []);
  useEffect(() => { keep.set(KEY, plan); }, [plan]);
  useEffect(() => { if (!user) keep.set(OWN_KEY, own); }, [own, user]);
  useEffect(() => { if (!firebaseReady) keep.set(GARDENS_KEY, gardens); }, [gardens]);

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

  // Sign-in comes first (ADR 0002). On sign-in: take the saved plan and their own plants, then show the app; with
  // nothing saved yet, what's on screen (a fresh plan) is saved from the first answer on.
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  useEffect(() => {
    if (!user || loadedFor.current === user.uid) return;
    loadedFor.current = user.uid;
    Promise.all([repository.loadPlan(user.uid), repository.listUserPlants(user.uid), repository.listGardens(user.uid)]).then(([saved, plants, found]) => {
      // M1: a D1 plan becomes the first garden (its bed, pots or window box as real areas); a new account starts empty.
      let list = found;
      if (!list.length) {
        const first = saved ? gardenFromPlan(saved) : { ...gardenFromPlan({ postcode: '' }), areas: {} };
        list = [first];
        repository.saveGarden(user.uid, first).catch(() => setSaving('error'));
      }
      const gardenId = saved?.gardenId && list.some(g => g.id === saved.gardenId) ? saved.gardenId : list[0].id;
      setGardens(list);
      if (saved) {
        const done = readAnswers(saved.answers).done;
        setPlan(p => ({ ...p, ...saved, gardenId, view: done ? (p.view === 'welcome' ? 'start' : p.view) : 'welcome' }));
      } else setPlan(p => ({ ...p, gardenId }));
      setOwn(plants);
      setSaving('saved');
    }).catch(() => setSaving('error')).finally(() => setLoadedUid(user.uid));
  }, [user]);
  // Signed out: forget this browser's copy, so the next person to sign in here starts clean.
  const uid = user?.uid ?? null;
  const [lastUid, setLastUid] = useState(uid);
  if (uid !== lastUid) {
    setLastUid(uid);
    if (!uid && lastUid) { setLoadedUid(null); setPlan(EMPTY); setOwn([]); setGardens([]); }
  }
  useEffect(() => { if (!user) loadedFor.current = null; }, [user]);

  // Save a second after the last change.
  useEffect(() => {
    if (!user || loadedUid !== user.uid) return undefined;
    const t = setTimeout(() => {
      setSaving('saving');
      repository.savePlan(user.uid, toSaved(plan)).then(() => setSaving('saved'), () => setSaving('error'));
    }, 1000);
    return () => clearTimeout(t);
  }, [plan, user, loadedUid]);

  /* Derived: records (catalogue + own), the engine's view, answers and what they drive. */
  const records = useMemo(() => [...catalogueRecords, ...own], [catalogueRecords, own]);
  const catalogue = useMemo<Plant[]>(() => records.map(r => ({ ...toEnginePlant(r), own: isOwn(r.id) })), [records]);
  const answers = useMemo(() => readAnswers(plan.answers), [plan.answers]);
  const today = todayISO();
  const picks = useMemo(() => (climate ? recommendStarters(answers, climate, records, today) : { tree: [], herbs: [], season: [] }), [answers, climate, records, today]);
  const tips = useMemo(() => {
    const season = climate ? seasonAt(climate, new Date().getMonth() * 4.35, seasonsOf(climate)) : 'spring';
    return tipsFor(TIPS, { answers, season });
  }, [answers, climate]);
  const family = useMemo(() => {
    if (!Object.keys(answers.foods).length) return null;
    const warmest = climate ? Array.from({ length: 52 }, (_, w) => weekClimate(climate, w).mean).reduce((b, v, w, a) => (v > a[b] ? w : b), 0) : 2;
    const estimate = estimateConsumption(answers, withVarieties(MODEL_DATA, own), warmest);
    return { estimate, names: Object.fromEntries(records.map(r => [r.id, r.identity.names.au])), people: householdFor(answers).people.length };
  }, [answers, climate, own, records]);

  // The open garden, and the area the plan lays plants out in (the plan's own bed until there's a drawn one).
  const current = useMemo(() => gardens.find(g => g.id === plan.gardenId) ?? gardens[0] ?? null, [gardens, plan.gardenId]);
  const plantingAreas = useMemo(() => (current ? Object.values(current.areas).filter(isPlanting) : []), [current]);
  const layoutArea = plantingAreas.find(a => a.id === plan.areaId) ?? plantingAreas[0] ?? null;
  const garden = useMemo(() => gardenOf(layoutArea ? layoutInputFor(layoutArea) : plan.garden), [layoutArea, plan.garden]);
  const saveGarden = useCallback((g: Garden) => {
    setGardens(list => (list.some(x => x.id === g.id) ? list.map(x => (x.id === g.id ? g : x)) : [...list, g]));
    if (user) repository.saveGarden(user.uid, g).catch(() => setSaving('error'));
  }, [user]);
  const setPostcode = useCallback((pc: string) => {
    setPlan(p => ({ ...p, postcode: pc }));
    if (current && current.postcode !== pc) saveGarden({ ...current, postcode: pc });
  }, [current, saveGarden]);
  const selected = useMemo(() => plan.selected.map(id => catalogue.find(p => p.id === id)).filter(Boolean) as Plant[], [plan.selected, catalogue]);
  const update = useCallback((patch: Partial<Local>) => setPlan(p => ({ ...p, ...patch })), []);
  const setAnswers = useCallback((patch: Partial<Answers>) => setPlan(p => ({ ...p, answers: { ...readAnswers(p.answers), ...patch } })), []);
  const go = useCallback((view: Screen) => setPlan(p => ({ ...p, view })), []);
  const open = useCallback((id: string) => setPlan(p => ({ ...p, view: 'detail', detail: id, back: p.view === 'detail' ? p.back : p.view })), []);
  const toggle = useCallback((p: Plant) => setPlan(prev => {
    const has = prev.selected.includes(p.id), counts = { ...prev.counts };
    delete counts[p.id];
    return { ...prev, selected: has ? prev.selected.filter(id => id !== p.id) : [...prev.selected, p.id], counts };
  }), []);
  const setCount = useCallback((id: string, n: number) => setPlan(p => ({ ...p, counts: { ...p.counts, [id]: Math.max(1, Math.min(60, n)) } })), []);
  const choose = useCallback((ids: string[]) => setPlan(p => ({ ...p, selected: ids, counts: Object.fromEntries(ids.map(id => [id, 1])) })), []);
  const saveOwn = useCallback((r: PlantRecord) => {
    setOwn(list => [...list.filter(x => x.id !== r.id), r]);
    if (user) repository.saveUserPlant(user.uid, r).catch(() => setSaving('error'));
  }, [user]);
  const deleteOwn = useCallback((id: string) => {
    setOwn(list => list.filter(x => x.id !== id));
    setPlan(p => ({ ...p, selected: p.selected.filter(s => s !== id) }));
    if (user) repository.deleteUserPlant(user.uid, id).catch(() => setSaving('error'));
  }, [user]);

  if (fontsLoaded && ready && firebaseReady && !user) {
    return <View style={{ flex: 1, backgroundColor: T.paper }}><StatusBar style="dark" /><SignInScreen /></View>;
  }
  if (!fontsLoaded || !ready || (firebaseReady && user && loadedUid !== user.uid)) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: T.paper }}><ActivityIndicator color={T.green} /></View>;
  }
  const place = climate ? `Postcode ${plan.postcode}${climate.demo ? ' (regional stand-in climate)' : ''}` : looking ? 'Looking up your climate…' : undefined;
  const placeShort = plan.postcode ? `postcode ${plan.postcode}` : 'your area';

  let screen: React.ReactNode;
  switch (plan.view) {
    case 'welcome':
      screen = <Welcome answers={answers} set={setAnswers} records={records} postcode={plan.postcode} setPostcode={setPostcode} place={place}
        onDone={how => setPlan(p => ({ ...p, answers: { ...readAnswers(p.answers), done: how }, view: 'start' }))} />;
      break;
    case 'settings':
      screen = <Settings answers={answers} set={setAnswers} records={records} postcode={plan.postcode} setPostcode={setPostcode} place={place}
        prices={plan.prices ?? {}} setPrices={(prices: Prices) => update({ prices })} today={today} family={family} ownCount={own.length}
        onBack={() => go('start')} onYourPlants={() => go('plants')} onWelcome={() => go('welcome')} />;
      break;
    case 'plants':
      screen = <YourPlants own={own} catalogue={catalogueRecords} onSave={saveOwn} onDelete={deleteOwn} onBack={() => go('settings')} onOpen={open} />;
      break;
    case 'detail': {
      const record = records.find(r => r.id === plan.detail);
      if (!record) { screen = null; break; }
      const issues = climate ? checkPlanting({ plant: record, method: record.start.beginnerMethod, plantedOn: today }, climate, answers) : [];
      screen = <PlantDetail record={record} climate={climate} sources={SOURCES} issues={issues} own={isOwn(record.id)} nameOf={id => records.find(r => r.id === id)?.identity.names.au} onBack={() => go(plan.back ?? 'start')} />;
      break;
    }
    case 'start':
      screen = <StartHere picks={picks} tips={tips} place={placeShort} skipped={answers.done === 'skipped'} renting={answers.renting || answers.space === 'pots'} family={family}
        onPlan={ids => setPlan(p => ({ ...p, selected: [...new Set([...p.selected, ...ids])], view: !plantingAreas.length ? 'map' : climate ? 'plan' : 'setup' }))}
        onSettings={() => go('settings')} onOpen={open} onGardens={() => go('gardens')}
        postcode={climate ? undefined : { value: plan.postcode, set: setPostcode, looking }} />;
      break;
    case 'gardens':
      screen = <GardenList gardens={gardens} currentId={current?.id} onBack={() => go('start')}
        onOpen={id => { const g = gardens.find(x => x.id === id); setPlan(p => ({ ...p, gardenId: id, areaId: undefined, postcode: g?.postcode || p.postcode, view: 'map' })); }}
        onAdd={name => { const g: Garden = { id: newId('garden', gardens.map(x => x.id)), name, postcode: plan.postcode, northDeg: 0, areas: {} }; saveGarden(g); setPlan(p => ({ ...p, gardenId: g.id, areaId: undefined, view: 'map' })); }}
        onRename={(id, name) => { const g = gardens.find(x => x.id === id); if (g) saveGarden({ ...g, name }); }}
        onDelete={id => {
          setGardens(list => list.filter(x => x.id !== id));
          if (user) repository.deleteGarden(user.uid, id).catch(() => setSaving('error'));
          if (plan.gardenId === id) setPlan(p => ({ ...p, gardenId: gardens.find(x => x.id !== id)?.id, areaId: undefined }));
        }} />;
      break;
    case 'map':
      screen = current ? (
        <GardenMap key={current.id} garden={current} save={saveGarden} onBack={() => go('gardens')} layoutAreaId={layoutArea?.id}
          onPlan={areaId => setPlan(p => ({ ...p, areaId, view: climate ? 'plan' : 'setup' }))} />
      ) : null;
      break;
    default:
      screen = plan.view === 'setup' || !climate ? (
        <Setup climate={climate} loading={looking} pickPostcode={setPostcode} gardenSummary={current ? `${current.name}: ${areaSummary(Object.values(current.areas))}` : 'Nothing drawn yet.'}
          onMap={() => go('map')} onContinue={() => go(plantingAreas.length ? 'plan' : 'map')} />
      ) : (
        <Plan catalogue={catalogue} climate={climate} garden={garden} selected={selected} counts={plan.counts} saving={user ? saving : null}
          toggle={toggle} setCount={setCount} choose={choose} fillBed={() => update({ counts: fill(garden, selected) })} onBack={() => go('map')}
          onOpen={open} onStart={() => go('start')} stagger={plan.stagger !== false} setStagger={on => update({ stagger: on })}
          layoutAreas={plantingAreas.map(a => ({ id: a.id, label: `${a.name || KIND_WORD[a.kind]} (${sizeWords(a)})` }))} layoutAreaId={layoutArea?.id}
          pickArea={areaId => update({ areaId })} />
      );
  }
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: T.paper }}>
      <StatusBar style="dark" />
      {screen}
    </GestureHandlerRootView>
  );
}
