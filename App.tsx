import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { AppState, Platform, View, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Newsreader_400Regular, Newsreader_400Regular_Italic } from '@expo-google-fonts/newsreader';

import { SavedPlan, deleteLogin, firebaseReady, minutesSinceSignIn, repository, signOut, useUser } from './src/data/backend';
import { ALL_RECORDS, RECORDS } from './src/data/catalogue';
import { GENERAL_CARE } from './src/data/generalCare';
import { climateFor } from './src/data/climate';
import { MODEL_DATA } from './src/data/consumption';
import { SOURCES } from './src/data/sources';
import learnJson from './src/data/learn.json';
import tipsJson from './src/data/tips.json';
import { type Answers, TIME_MINUTES, readAnswers, householdFor, priorityOf } from './src/domain/answers';
import { GOAL } from './src/domain/choose';
import { type Want, autoArrange, wantsFromPlan } from './src/domain/arrange';
import { stateOfPostcode, toEnginePlant, weedIn } from './src/domain/catalogue';
import { careTasksFor, glanceOf } from './src/domain/care';
import { GENERAL_MARK, makeGeneralPlant } from './src/domain/generalCare';
import { addPlace, addPlant, ageWords, myPlants, placesOf } from './src/domain/myPlants';
import { checkPlanting } from './src/domain/checks';
import { type Feedback, applyFeedback, estimateConsumption, readFeedback, tastes, withVarieties } from './src/domain/consumption';
import { type Idea, evenItOut } from './src/domain/evenOut';
import { feedMyFamily, feedbackDue, gapExtras, tooMuch } from './src/domain/family';
import { DEFAULT_GARDEN, fill, gardenOf } from './src/domain/garden';
import { type Area, type Garden, KIND_WORD, areaM2, gardenFromPlan, isPlanting, layoutInputFor, newId, quickBeds } from './src/domain/gardenMap';
import { journey } from './src/domain/journey';
import { type SummaryInput, growingSummary, withMostKeeping } from './src/domain/summary';
import { GrowingSummary } from './src/ui/GrowingSummary';
import { type JournalEntry, makeEntry } from './src/domain/journal';
import { type Planting, footprints, heightOf, inGround, inGroundOn, overlapsInTime } from './src/domain/plantings';
import { plantedByJob } from './src/domain/planner';
import { stageOn } from './src/domain/picture';
import { toPlace } from './src/domain/placing';
import { areaSun, plantedCasters } from './src/domain/shade';
import { type Job, type SnoozeFor, type TaskDoc, newJobId, skip, snooze, staleStates, tick, todayList, untick } from './src/domain/today';
import { recommendStarters } from './src/domain/recommend';
import { type CatalogueRecord, type PlantRecord, isFoodRecord } from './src/domain/schema';
import { seasonAt, seasonsOf } from './src/domain/seasons';
import { type HarvestEntry, calibrate, forecastPlanting, harvestSummary, loggedFor, makeHarvest, weightWords } from './src/domain/harvests';
import { addDays, daysBetween, toDay } from './src/domain/dates';
import { seasonOf } from './src/domain/seasonPlan';
import { type LearnDoc, course, howToFor, setLearned } from './src/domain/learn';
import { type Tip, tipsFor } from './src/domain/tips';
import type { Climate, Plant } from './src/domain/types';
import { type Prices, harvestSavings, roughly } from './src/domain/value';
import { isOwn } from './src/domain/userPlants';
import { weekClimate } from './src/domain/windows';
import { AreaEditor } from './src/ui/AreaEditor';
import { GardenList } from './src/ui/GardenList';
import { Journal } from './src/ui/Journal';
import { GardenMap, type MiniPlant, areaSummary } from './src/ui/GardenMap';
import { Loading } from './src/ui/Loading';
import { pickPlanImage } from './src/ui/planFile';
import { Plan } from './src/ui/Plan';
import { DeleteAccount, type DeleteState } from './src/ui/DeleteAccount';
import { FeedFamily, coverageWords } from './src/ui/FeedFamily';
import { Harvests } from './src/ui/Harvests';
import { LearnDocView, LearnHome, docKey } from './src/ui/Learn';
import type { HarvestInfo } from './src/ui/QuickLog';
import { PlantDetail } from './src/ui/PlantDetail';
import { Settings } from './src/ui/Settings';
import { SignInScreen } from './src/ui/SignInScreen';
import { Frame } from './src/ui/Frame';
import { Setup } from './src/ui/Setup';
import { StartHere } from './src/ui/StartHere';
import { type Tab, Tabs } from './src/ui/Tabs';
import { DESK_MIN_W, type SideLink, Sidebar } from './src/ui/Sidebar';
import { Today } from './src/ui/Today';
import { MyGarden } from './src/ui/MyGarden';
import { type AddPlantResult, AddPlant } from './src/ui/AddPlant';
import { PlantCare } from './src/ui/PlantCare';
import { RemindersCard } from './src/ui/RemindersCard';
import { loadPrefs, onOpened, remindersAvailable, savePrefs, schedule } from './src/ui/notify';
import { DEFAULT_PREFS, type ReminderPrefs, lastReminderDay, remindersFor } from './src/domain/reminders';
import { T } from './src/ui/theme';
import { keep } from './src/ui/util';
import { Welcome } from './src/ui/Welcome';
import { YourPlants } from './src/ui/YourPlants';
import { Shed } from './src/ui/Shed';
import { WhatYouNeed } from './src/ui/WhatYouNeed';
import { GettingStarted, GettingStartedPage } from './src/ui/GettingStarted';
import { type Ambition, type Proposal, autoPlan, makeGarden, spareRoom, whatYouNeed } from './src/domain/whatYouNeed';
import { fillGarden, quickPotGarden } from './src/domain/pots';
import { shoppingList } from './src/domain/shed';
import { bestValue, breakEven, newCostId, setItemCost, spent, valueToCome } from './src/domain/costs';

type Screen = 'welcome' | 'start' | 'settings' | 'plants' | 'detail' | 'setup' | 'plan' | 'gardens' | 'map' | 'area' | 'today' | 'journal' | 'learn' | 'lesson' | 'harvests' | 'family' | 'delete' | 'shed' | 'need' | 'doors' | 'summary' | 'mine' | 'addPlant' | 'care';
interface Local extends SavedPlan { view: Screen; detail?: string; /** The planting whose care page is open (G5). */ care?: string; back?: Screen; doc?: string; docBack?: Screen; mapPlant?: boolean }
// The browser tab's title (Expo's web build takes the project slug otherwise).
if (Platform.OS === 'web' && typeof document !== 'undefined') document.title = 'PlantKeeper';
const KEY = 'plantkeeper-au-v2';
const OWN_KEY = 'plantkeeper-au-own-plants';
/** Their own garden plants, cared for by their kind (G4), in this browser when not signed in. */
const OWN_GARDEN_KEY = 'plantkeeper-au-own-garden-plants';
/** Ornamentals and natives from the catalogue: cared for, never planned (ADR 0017). */
const ORNAMENTALS = ALL_RECORDS.filter(r => !isFoodRecord(r));
const GARDENS_KEY = 'plantkeeper-au-gardens';
const PLANTINGS_KEY = 'plantkeeper-au-plantings';
const TASKS_KEY = 'plantkeeper-au-tasks';
const JOURNAL_KEY = 'plantkeeper-au-journal';
const HARVESTS_KEY = 'plantkeeper-au-harvests';
/** Account deletion waiting on a fresh sign-in: the uid it's for (ADR 0007). */
const DELETE_PENDING_KEY = 'plantkeeper-au-delete-pending';
/** Whose plan this browser's copy is (a uid): another account signing in here starts clean, not from it. */
const OWNER_KEY = 'plantkeeper-au-owner';
/** Firebase deletes a login only soon after signing in; ask for a fresh sign-in after this many minutes. */
const FRESH_SIGN_IN_MINUTES = 4;
/** Opened at the web deletion link (?delete), read once at start, before an email-link sign-in tidies the address. */
const ASKED_TO_DELETE = /[?&]delete\b/.test(globalThis.location?.search ?? '');
const EMPTY: Local = { view: 'welcome', name: 'My garden', postcode: '', garden: DEFAULT_GARDEN, selected: [], counts: {} };
const TIPS = tipsJson as Tip[];
const LEARN = learnJson as LearnDoc[];
/** Foods that keep for weeks after picking (the consumption baselines' storage flag). */
const STORAGE = new Set(MODEL_DATA.baselines.foods.filter(f => f.storage).map(f => f.id));
const todayISO = () => new Date().toLocaleDateString('en-CA');

/** Only what belongs in the saved plan document (the rules refuse anything else). */
const toSaved = ({ name, postcode, garden, selected, counts, prices, answers, stagger, gardenId, areaId, placed, learned, feedback, shed, costs }: Local): SavedPlan =>
  JSON.parse(JSON.stringify({ name, postcode, garden, selected, counts, prices, answers, stagger, gardenId, areaId, placed, learned, feedback, shed, costs }));

/**
 * Moves on from a screen that can't be shown, such as a bed, plant or lesson that no longer exists, or a garden
 * deleted on another device. The saved view would otherwise give a blank page. Runs after render, so no state is set
 * while rendering.
 */
function Redirect({ onGo }: { onGo: () => void }) {
  useEffect(() => { onGo(); }, [onGo]);
  return null;
}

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
  const [gardenOwn, setGardenOwn] = useState<CatalogueRecord[]>(() => keep.get<CatalogueRecord[]>(OWN_GARDEN_KEY, []));
  /* Their gardens (M1): Firestore when signed in, this browser when Firebase isn't set up. */
  const [gardens, setGardens] = useState<Garden[]>(() => (firebaseReady ? [] : keep.get<Garden[]>(GARDENS_KEY, [])));
  /* The open garden's plantings (M2). */
  const [plantings, setPlantings] = useState<{ gardenId: string; list: Planting[] } | null>(null);
  /* The open garden's job states and own jobs, and its journal (M3). */
  const [extras, setExtras] = useState<{ gardenId: string; tasks: Record<string, TaskDoc>; journal: JournalEntry[]; harvests: HarvestEntry[] } | null>(null);
  /* Bumped when plantings arrive from outside the editor (a load, the one-time move), so it starts afresh. */
  const [plantingsLoad, setPlantingsLoad] = useState(0);
  const [found, setFound] = useState<{ postcode: string; climate: Climate | null } | null>(null);
  const [saving, setSaving] = useState<'saved' | 'saving' | 'error' | null>(null);
  // Tell me what I need: building the garden (saving its plantings before it opens).
  const [making, setMaking] = useState(false);
  // Getting started: whether the growing summary has been opened (this visit; a plan completes the step anyway).
  const [seenSummary, setSeenSummary] = useState(false);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => { repository.loadCatalogue().then(list => list && setCatalogueRecords(list)); }, []);
  useEffect(() => { keep.set(KEY, plan); }, [plan]);
  useEffect(() => { if (!user) keep.set(OWN_KEY, own); }, [own, user]);
  useEffect(() => { if (!user) keep.set(OWN_GARDEN_KEY, gardenOwn); }, [gardenOwn, user]);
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
  // Account deletion (ADR 0007): while it runs nothing saves, and afterwards the sign-in screen says it's done.
  const deleting = useRef(false);
  const [deleteState, setDeleteState] = useState<DeleteState>('idle');
  const [deletedNotice, setDeletedNotice] = useState<string | undefined>();
  useEffect(() => {
    if (!user || loadedFor.current === user.uid) return;
    loadedFor.current = user.uid;
    // This browser's copy is only theirs if they were the last to sign in here. Otherwise (another account's session
    // ended without signing out, or a copy from before this was recorded) start clean, so nobody's plan is shown to,
    // or saved into, someone else's account, even if loading theirs fails.
    const mine = keep.get<string | null>(OWNER_KEY, null) === user.uid;
    keep.set(OWNER_KEY, user.uid);
    const start = (p: Local) => (mine ? p : EMPTY);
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
        setPlan(p => { const b = start(p); return { ...b, ...saved, gardenId, view: done ? (b.view === 'welcome' ? 'start' : b.view) : 'welcome' }; });
      } else setPlan(p => ({ ...start(p), gardenId }));
      // The planner's own plants are food plants; garden plants cared for by their kind (G4) wait for My garden (G5).
      setOwn(plants.filter(isFoodRecord));
      setGardenOwn(plants.filter(r => !isFoodRecord(r)));
      setSaving('saved');
    }).catch(() => { setPlan(start); setSaving('error'); }).finally(() => {
      setLoadedUid(user.uid);
      // Back from signing in again to delete, or opened at the web deletion link (?delete).
      const pending = keep.get<string | null>(DELETE_PENDING_KEY, null) === user.uid;
      if (pending || ASKED_TO_DELETE) {
        globalThis.localStorage?.removeItem(DELETE_PENDING_KEY);
        setPlan(p => ({ ...p, view: 'delete' }));
      }
    });
  }, [user]);
  // Signed out: forget this browser's copy, so the next person to sign in here starts clean.
  const uid = user?.uid ?? null;
  const [lastUid, setLastUid] = useState(uid);
  if (uid !== lastUid) {
    setLastUid(uid);
    if (!uid && lastUid) { setLoadedUid(null); setPlan(EMPTY); setOwn([]); setGardenOwn([]); setGardens([]); setPlantings(null); setExtras(null); }
  }
  useEffect(() => { if (!user) loadedFor.current = null; }, [user]);

  // Save a second after the last change.
  useEffect(() => {
    if (!user || loadedUid !== user.uid || deleting.current) return undefined;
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
  const picks = useMemo(() => (climate ? recommendStarters(answers, climate, records, today, tastes(answers, MODEL_DATA)) : { tree: [], herbs: [], season: [] }), [answers, climate, records, today]);
  const tips = useMemo(() => {
    const season = climate ? seasonAt(climate, new Date().getMonth() * 4.35, seasonsOf(climate)) : 'spring';
    return tipsFor(TIPS, { answers, season });
  }, [answers, climate]);
  const family = useMemo(() => {
    const warmest = climate ? Array.from({ length: 52 }, (_, w) => weekClimate(climate, w).mean).reduce((b, v, w, a) => (v > a[b] ? w : b), 0) : 2;
    // M6: the family's season-end answers tune each food (model step 9).
    // Their own figures (answers.amounts) are exact: season-end feedback doesn't rescale them.
    const feedback = Object.fromEntries(Object.entries(readFeedback(plan.feedback)).filter(([food]) => answers.amounts[food] == null));
    const estimate = applyFeedback(estimateConsumption(answers, withVarieties(MODEL_DATA, own), warmest), feedback);
    return { estimate, names: Object.fromEntries(records.map(r => [r.id, r.identity.names.au])), people: householdFor(answers).people.length };
  }, [answers, climate, own, records, plan.feedback]);

  // The open garden, and the area the plan lays plants out in (the plan's own bed until there's a drawn one).
  const current = useMemo(() => gardens.find(g => g.id === plan.gardenId) ?? gardens[0] ?? null, [gardens, plan.gardenId]);
  const plantingAreas = useMemo(() => (current ? Object.values(current.areas).filter(isPlanting) : []), [current]);
  // The open garden's plan image (ADR 0011): a URL to show it, fetched when its stored path changes.
  const planPath = current?.plan?.path;
  const [planUrl, setPlanUrl] = useState<{ path: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!planPath) return undefined;
    let live = true;
    repository.planImageUrl(planPath).then(url => { if (live) setPlanUrl({ path: planPath, url }); }, () => undefined);
    return () => { live = false; };
  }, [planPath]);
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
  /*
   * The open garden's plantings (M2): loaded when the garden opens, saved 0.8 s after the last change (only what
   * changed), and flushed before another garden loads. On the first load after M2, the plan's chosen plants are laid
   * out in its bed once (plan.placed).
   */
  const savedPlantings = useRef(new Map<string, Map<string, string>>());
  const pendingPlantings = useRef<{ gardenId: string; list: Planting[] } | null>(null);
  const plantingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushPlantings = useCallback(() => {
    const job = pendingPlantings.current;
    pendingPlantings.current = null;
    if (!job || deleting.current) return;
    if (!firebaseReady || !user) {
      keep.set(PLANTINGS_KEY, { ...keep.get<Record<string, Planting[]>>(PLANTINGS_KEY, {}), [job.gardenId]: job.list });
      return;
    }
    const before = savedPlantings.current.get(job.gardenId) ?? new Map<string, string>();
    const now = new Map(job.list.map(p => [p.id, JSON.stringify(p)]));
    const changed = job.list.filter(p => before.get(p.id) !== now.get(p.id));
    const removed = [...before.keys()].filter(id => !now.has(id));
    if (!changed.length && !removed.length) return;
    setSaving('saving');
    repository.savePlantings(user.uid, job.gardenId, changed, removed).then(() => {
      savedPlantings.current.set(job.gardenId, now);
      setSaving('saved');
    }, () => setSaving('error'));
  }, [user]);
  const changePlantings = useCallback((gardenId: string, list: Planting[]) => {
    setPlantings({ gardenId, list });
    if (pendingPlantings.current && pendingPlantings.current.gardenId !== gardenId) flushPlantings();
    pendingPlantings.current = { gardenId, list };
    if (plantingTimer.current) clearTimeout(plantingTimer.current);
    plantingTimer.current = setTimeout(flushPlantings, 800);
  }, [flushPlantings]);
  // What the loader needs to lay out the old plan, without reloading whenever the plan changes.
  const latest = useRef({ plan, records, layoutArea, current, today: todayISO() });
  useEffect(() => { latest.current = { plan, records, layoutArea, current, today: todayISO() }; });
  const currentId = current?.id;
  const signedInAndLoaded = !firebaseReady || (!!user && loadedUid === user.uid);
  useEffect(() => {
    if (!currentId || !signedInAndLoaded) return undefined;
    let live = true;
    if (plantingTimer.current) clearTimeout(plantingTimer.current);
    flushPlantings();
    const load = firebaseReady && user
      ? repository.listPlantings(user.uid, currentId)
      : Promise.resolve(keep.get<Record<string, Planting[]>>(PLANTINGS_KEY, {})[currentId] ?? []);
    // M3: the garden's job states and journal, tidying tick states older than 60 days. M5: its harvest log.
    Promise.all(firebaseReady && user
      ? [repository.listTasks(user.uid, currentId), repository.listJournal(user.uid, currentId), repository.listHarvests(user.uid, currentId)]
      : [Promise.resolve(keep.get<Record<string, TaskDoc[]>>(TASKS_KEY, {})[currentId] ?? []), Promise.resolve(keep.get<Record<string, JournalEntry[]>>(JOURNAL_KEY, {})[currentId] ?? []),
        Promise.resolve(keep.get<Record<string, HarvestEntry[]>>(HARVESTS_KEY, {})[currentId] ?? [])],
    ).then(([taskList, journal, harvests]) => {
      if (!live) return;
      const tasks = Object.fromEntries((taskList as TaskDoc[]).map(t => [t.id, t]));
      const stale = staleStates(tasks, todayISO());
      stale.forEach(id => delete tasks[id]);
      if (stale.length && firebaseReady && user) repository.saveTasks(user.uid, currentId, [], stale).catch(() => setSaving('error'));
      setExtras({ gardenId: currentId, tasks, journal: journal as JournalEntry[], harvests: harvests as HarvestEntry[] });
    }).catch(() => setSaving('error'));
    load.then(async list => {
      if (!live) return;
      // Home is Today once something is planted.
      if (list.length && latest.current.plan.view === 'start') setPlan(p => ({ ...p, view: 'today' }));
      savedPlantings.current.set(currentId, new Map(list.map(p => [p.id, JSON.stringify(p)])));
      setPlantings({ gardenId: currentId, list });
      setPlantingsLoad(n => n + 1);
      // M2's one-time move: the plan's chosen plants and amounts, laid out in its bed.
      const { plan: pl, records: recs, layoutArea: area, current: g, today: day } = latest.current;
      if (pl.placed || !g || g.id !== currentId) return;
      const postcode = g.postcode || pl.postcode;
      const c = postcode ? await climateFor(postcode) : null;
      if (!live) return;
      if (area && c && pl.selected.length && !list.some(p => p.areaId === area.id)) {
        const byId = Object.fromEntries(recs.map(r => [r.id, r]));
        const arranged = autoArrange({ area, northDeg: g.northDeg, wants: wantsFromPlan(pl.selected, pl.counts), plantings: list, records: byId, climate: c, from: day, stagger: pl.stagger !== false });
        changePlantings(currentId, arranged.plantings);
        setPlantingsLoad(n => n + 1);
      }
      if (c || !pl.selected.length) setPlan(p => ({ ...p, placed: true }));
    }).catch(() => setSaving('error'));
    return () => { live = false; };
  }, [currentId, signedInAndLoaded, user, flushPlantings, changePlantings]);
  /* Jobs (M3): tick, snooze, skip, own jobs; and the journal. Each change is saved straight away. */
  const gardenExtras = extras && extras.gardenId === currentId ? extras : null;
  const writeTasks = useCallback((changed: TaskDoc[], removed: string[] = []) => {
    if (!currentId) return;
    setExtras(x => {
      if (!x || x.gardenId !== currentId) return x;
      const tasks = { ...x.tasks };
      changed.forEach(d => { tasks[d.id] = d; });
      removed.forEach(id => delete tasks[id]);
      if (!firebaseReady || !user) keep.set(TASKS_KEY, { ...keep.get<Record<string, TaskDoc[]>>(TASKS_KEY, {}), [currentId]: Object.values(tasks) });
      return { ...x, tasks };
    });
    if (firebaseReady && user) repository.saveTasks(user.uid, currentId, changed, removed).catch(() => setSaving('error'));
  }, [currentId, user]);
  const addNote = useCallback((input: { text: string; kind?: 'note' | 'problem'; areaId?: string; plantingId?: string }): string | null => {
    if (!currentId || !gardenExtras) return 'Your garden is still loading.';
    const made = makeEntry({ ...input, date: todayISO() }, gardenExtras.journal.map(e => e.id));
    if (!made.ok) return made.error;
    const journal = [...gardenExtras.journal, made.entry];
    setExtras(x => (x && x.gardenId === currentId ? { ...x, journal } : x));
    if (firebaseReady && user) repository.saveJournalEntry(user.uid, currentId, made.entry).catch(() => setSaving('error'));
    else keep.set(JOURNAL_KEY, { ...keep.get<Record<string, JournalEntry[]>>(JOURNAL_KEY, {}), [currentId]: journal });
    return null;
  }, [currentId, gardenExtras, user]);
  const deleteNote = useCallback((id: string) => {
    if (!currentId || !gardenExtras) return;
    const journal = gardenExtras.journal.filter(e => e.id !== id);
    setExtras(x => (x && x.gardenId === currentId ? { ...x, journal } : x));
    if (firebaseReady && user) repository.deleteJournalEntry(user.uid, currentId, id).catch(() => setSaving('error'));
    else keep.set(JOURNAL_KEY, { ...keep.get<Record<string, JournalEntry[]>>(JOURNAL_KEY, {}), [currentId]: journal });
  }, [currentId, gardenExtras, user]);

  const gardenPlantings = useMemo(() => (plantings && plantings.gardenId === currentId ? plantings.list : []), [plantings, currentId]);
  const recordsById = useMemo(() => Object.fromEntries(records.map(r => [r.id, r])), [records]);
  /** Everything that can be cared for: food, ornamentals and natives, and their own garden plants (ADR 0017). */
  const careById = useMemo<Record<string, CatalogueRecord>>(() => ({ ...Object.fromEntries([...ORNAMENTALS, ...gardenOwn].map(r => [r.id, r])), ...recordsById }), [recordsById, gardenOwn]);

  /* Harvests (M5): log one against a planting, remove one, and what each planting has given and should give. */
  const addHarvest = useCallback((plantingId: string, grams: number): string | null => {
    const planting = gardenPlantings.find(p => p.id === plantingId);
    if (!currentId || !gardenExtras || !planting) return 'Your garden is still loading.';
    const made = makeHarvest({ date: todayISO(), planting, grams }, gardenExtras.harvests.map(e => e.id));
    if (!made.ok) return made.error;
    const harvests = [...gardenExtras.harvests, made.entry];
    setExtras(x => (x && x.gardenId === currentId ? { ...x, harvests } : x));
    if (firebaseReady && user) repository.saveHarvest(user.uid, currentId, made.entry).catch(() => setSaving('error'));
    else keep.set(HARVESTS_KEY, { ...keep.get<Record<string, HarvestEntry[]>>(HARVESTS_KEY, {}), [currentId]: harvests });
    return null;
  }, [currentId, gardenExtras, gardenPlantings, user]);
  const deleteHarvest = useCallback((id: string) => {
    if (!currentId || !gardenExtras) return;
    const harvests = gardenExtras.harvests.filter(e => e.id !== id);
    setExtras(x => (x && x.gardenId === currentId ? { ...x, harvests } : x));
    if (firebaseReady && user) repository.deleteHarvest(user.uid, currentId, id).catch(() => setSaving('error'));
    else keep.set(HARVESTS_KEY, { ...keep.get<Record<string, HarvestEntry[]>>(HARVESTS_KEY, {}), [currentId]: harvests });
  }, [currentId, gardenExtras, user]);
  const harvestCalibration = useMemo(() => (climate && gardenExtras
    ? calibrate(gardenExtras.harvests, gardenPlantings, recordsById, climate, todayISO()) : {}), [climate, gardenExtras, gardenPlantings, recordsById]);
  // Feed my family (M6): the family's need against the garden's forecasts, and the season-end check.
  const familyPicture = useMemo(() => (family && climate ? feedMyFamily({
    estimate: family.estimate, plantings: gardenPlantings, records: recordsById, climate, today: todayISO(), calibration: harvestCalibration, storage: STORAGE, keeping: answers.keeping,
  }) : null), [family, climate, gardenPlantings, recordsById, harvestCalibration, answers.keeping]);
  const feedbackAsks = useMemo(() => (family && climate
    ? feedbackDue(gardenPlantings, recordsById, climate, todayISO(), new Set(family.estimate.foods.map(f => f.id)), readFeedback(plan.feedback)) : []),
  [family, climate, gardenPlantings, recordsById, plan.feedback]);
  const recordFeedback = useCallback((foodId: string, plantingId: string, answer: Feedback) => setPlan(p => {
    const log = readFeedback(p.feedback);
    return { ...p, feedback: { ...log, [foodId]: { ...(log[foodId] ?? {}), [plantingId]: answer } } };
  }), []);
  const harvestInfo = useCallback((plantingId: string): HarvestInfo => {
    const p = gardenPlantings.find(x => x.id === plantingId);
    const r = p && recordsById[p.plantId];
    const f = p && r && climate ? forecastPlanting(p, r, climate, todayISO(), harvestCalibration[p.plantId]?.multiplier ?? 1) : null;
    return { logged: loggedFor(gardenExtras?.harvests ?? [], plantingId), forecast: f ? { low: f.low, typical: f.typical, high: f.high } : null };
  }, [gardenPlantings, recordsById, climate, harvestCalibration, gardenExtras]);
  const wants = useMemo(() => wantsFromPlan(plan.selected, plan.counts), [plan.selected, plan.counts]);
  // The planner's suggestions (ADR 0013): what the family eats, as plants, for how much of it to grow.
  const [ambition, setAmbition] = useState<Ambition>('half');
  // Beds, pots or both: all the suggestions need from the garden, so moving a bed doesn't recompute them.
  const gardenWhere = useMemo(() => {
    const kinds = Object.values(current?.areas ?? {}).map(a => a.kind);
    const pots = kinds.some(k => k === 'pot garden' || k === 'pot' || k === 'bag' || k === 'box');
    const beds = kinds.some(k => k === 'bed' || k === 'plot');
    return pots && beds ? 'mix' : pots ? 'pots' : 'beds';
  }, [current?.areas]);
  const where = gardenWhere;
  const hasGarden = !!current;
  const suggested = useMemo(() => {
    if (!family || !climate || !hasGarden) return null;
    const prop = whatYouNeed({ estimate: family.estimate, records: recordsById, climate, today: todayISO(), ambition, where, spaceM2: null, keeping: answers.keeping });
    return prop.lines.flatMap(l => (recordsById[l.plantId] ? [{ record: recordsById[l.plantId], count: l.count, kgYear: l.kgYear, why: l.why }] : []));
  }, [family, climate, hasGarden, recordsById, ambition, answers.keeping, where]);
  // Plan health (PANTRY-MODEL step 6): crops grown past what the family eats or keeps.
  const overgrown = useMemo(() => (familyPicture && climate ? tooMuch(familyPicture, gardenPlantings, recordsById, climate, todayISO(), answers.keeping) : []), [familyPicture, climate, gardenPlantings, recordsById, answers.keeping]);
  // What the garden map plans with, made once per change (not on every render): the map's heavy sums key on it.
  const placeSetPlantings = useCallback((list: Planting[]) => { if (currentId) changePlantings(currentId, list); }, [currentId, changePlantings]);
  const placeChoose = useCallback(() => setPlan(p => ({ ...p, view: 'plan', mapPlant: false })), []);
  const placeGrow = useCallback((grown: Want[]) => setPlan(p => ({
    ...p, selected: [...new Set([...p.selected, ...grown.map(w => w.plantId)])],
    counts: { ...p.counts, ...Object.fromEntries(grown.map(w => [w.plantId, Math.max(p.counts[w.plantId] ?? 0, w.count)])) },
  })), []);
  const placeGaps = useMemo(() => (familyPicture ? gapExtras(familyPicture, recordsById) : undefined), [familyPicture, recordsById]);
  const stagger = plan.stagger !== false;
  // Confirming the plan turns on its sowing and planting jobs on Home (ADR 0013); Plan it for me's new plan turns them off again.
  const confirmPlan = useCallback(() => { if (current) saveGarden({ ...current, confirmedOn: todayISO() }); }, [current, saveGarden]);
  // Plan it for me, from Grow's planner: the growing summary (ADR 0016), which shows what the garden could give first.
  const placePlanIt = useCallback(() => { setSeenSummary(true); setPlan(p => ({ ...p, view: 'summary', mapPlant: false })); }, []);
  // Even it out (Feed my family): ideas worked out on demand; doing one changes the plantings and the plan's counts,
  // and Undo puts both back.
  const findIdeas = useCallback((): Idea[] => (family && climate && current && plantings?.gardenId === current.id ? evenItOut({
    family: { estimate: family.estimate, records: recordsById, climate, today: todayISO(), calibration: harvestCalibration, storage: STORAGE, keeping: answers.keeping },
    place: { garden: current, plantings: gardenPlantings, records: recordsById, climate, household: answers, from: todayISO(), stagger },
  }) : []), [family, climate, current, plantings?.gardenId, recordsById, harvestCalibration, answers, gardenPlantings, stagger]);
  const [evenUndo, setEvenUndo] = useState<{ gardenId: string; plantings: Planting[]; selected: string[]; counts: Record<string, number> } | null>(null);
  const applyIdea = useCallback((idea: Idea) => {
    if (!current) return;
    setEvenUndo({ gardenId: current.id, plantings: gardenPlantings, selected: plan.selected, counts: plan.counts });
    changePlantings(current.id, idea.plantings);
    setPlan(p => ({ ...p, selected: [...new Set([...p.selected, ...Object.keys(idea.counts)])], counts: { ...p.counts, ...idea.counts } }));
  }, [current, gardenPlantings, plan.selected, plan.counts, changePlantings]);
  const undoIdea = useCallback(() => {
    if (!evenUndo) return;
    changePlantings(evenUndo.gardenId, evenUndo.plantings);
    setPlan(p => ({ ...p, selected: evenUndo.selected, counts: evenUndo.counts }));
    setEvenUndo(null);
  }, [evenUndo, changePlantings]);
  const mapPlace = useMemo(() => (climate && currentId && plantings?.gardenId === currentId ? {
    input: { plantings: gardenPlantings, records: recordsById, climate, household: answers, stagger },
    wants, today, setPlantings: placeSetPlantings, onChoose: placeChoose, gaps: placeGaps, onGrow: placeGrow, onPlanIt: placePlanIt,
  } : undefined), [climate, currentId, plantings?.gardenId, gardenPlantings, recordsById, answers, stagger, wants, today, placeSetPlantings, placeChoose, placeGaps, placeGrow, placePlanIt]);
  // Bumped when the app comes back to the front, so a phone left for days works out today's jobs afresh (G6).
  const [woke, setWoke] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s === 'active') setWoke(n => n + 1); });
    return () => sub.remove();
  }, []);
  const jobs = useMemo(() => (current && climate && gardenExtras
    ? todayList({ garden: current, plantings: gardenPlantings, records: careById, climate, docs: gardenExtras.tasks, today: todayISO() })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- woke only asks for a fresh today
    : null), [current, climate, gardenExtras, gardenPlantings, careById, woke]);
  // Job reminders on the phone (G6, ADR 0018): scheduled from the job list whenever it or the settings change.
  const [remind, setRemind] = useState<ReminderPrefs>(DEFAULT_PREFS);
  useEffect(() => {
    let live = true;
    loadPrefs().then(p => { if (live) setRemind(p); }).catch(() => undefined);
    return () => { live = false; };
  }, []);
  const reminders = useMemo(() => (jobs ? remindersFor(jobs, remind, todayISO(), new Date().getHours()) : []), [jobs, remind]);
  useEffect(() => { if (remindersAvailable && jobs) schedule(reminders).catch(() => undefined); }, [jobs, reminders]);
  useEffect(() => onOpened(() => setPlan(p => ({ ...p, view: 'today' }))), []);
  const changeRemind = (p: ReminderPrefs) => { setRemind(p); savePrefs(p).catch(() => undefined); };
  // The plants in each area in the month from a day, drawn on the map (the month picked on the dashboard): anything in
  // the ground at some time in those 30 days, at its stage on the day (or the day it goes in), planned or planted.
  const plantsAt = useCallback((day: string) => {
    const out: Record<string, MiniPlant[]> = {};
    if (!climate) return out;
    const month = { from: day, to: addDays(day, 30) };
    for (const p of gardenPlantings) {
      const r = recordsById[p.plantId];
      if (!r || !overlapsInTime(month, inGround(p, r, climate))) continue;
      const st = stageOn(p, r, climate, toDay(p.plantedOn) > toDay(day) ? p.plantedOn : day).stage;
      const stage = st === 'flowering' || st === 'picking' ? st : st === 'growing' ? 'grown' : 'seedling';
      const base = { colour: r.identity.colour, id: p.id, name: r.identity.names.au, plantId: r.id, variantOf: r.identity.variantOf, stage, planted: !!p.planted } as const;
      footprints(p, r).forEach((f, spot) => {
        (out[p.areaId] ??= []).push(f.kind === 'circle'
          ? { ...base, x: f.x, y: f.y, w: f.r * 2, h: f.r * 2, round: true, spot }
          : { ...base, x: f.x, y: f.y, w: f.w, h: f.h, round: false, spot });
      });
    }
    return out;
  }, [gardenPlantings, recordsById, climate]);
  const miniPlants = useMemo(() => {
    const out: Record<string, MiniPlant[]> = {};
    if (!climate) return out;
    for (const p of inGroundOn(gardenPlantings, recordsById, climate, todayISO())) {
      const r = recordsById[p.plantId];
      for (const f of footprints(p, r)) {
        (out[p.areaId] ??= []).push(f.kind === 'circle'
          ? { x: f.x, y: f.y, w: f.r * 2, h: f.r * 2, round: true, colour: r.identity.colour }
          : { x: f.x, y: f.y, w: f.w, h: f.h, round: false, colour: r.identity.colour });
      }
    }
    return out;
  }, [gardenPlantings, recordsById, climate]);
  // The tallest plant in each planting area, for the shade it casts on other beds (shade.ts).
  const casters = useMemo(() => (climate
    ? plantedCasters(inGroundOn(gardenPlantings, recordsById, climate, todayISO()).map(p => {
      const r = recordsById[p.plantId];
      return { areaId: p.areaId, plantId: p.plantId, heightCm: heightOf(r), deciduous: r.life.deciduous };
    }))
    : {}), [gardenPlantings, recordsById, climate]);

  // The Shed (U4): what to get for the open garden as planned.
  const shedItems = useMemo(() => (climate && current ? shoppingList(Object.values(current.areas), gardenPlantings, recordsById, climate, todayISO()) : []),
    [climate, current, gardenPlantings, recordsById]);
  /*
   * Make my garden (Tell me what I need): a new garden with the proposal's beds and pots, planted. Its plantings are
   * saved before it opens, so the loader finds them; the plan takes the proposal's plants and counts.
   */
  const makeMyGarden = async (p: Proposal) => {
    if (!climate || making) return;
    setMaking(true);
    const base = { id: newId('garden', gardens.map(x => x.id)), name: gardens.length ? 'Food garden' : plan.name || 'My garden', postcode: plan.postcode };
    const { garden: g, plantings: list } = makeGarden(p, base, { records: recordsById, climate, household: answers, from: todayISO(), stagger: plan.stagger !== false });
    try {
      saveGarden(g);
      if (firebaseReady && user) await repository.savePlantings(user.uid, g.id, list, []);
      else keep.set(PLANTINGS_KEY, { ...keep.get<Record<string, Planting[]>>(PLANTINGS_KEY, {}), [g.id]: list });
      setPlan(pl => ({
        ...pl, gardenId: g.id, areaId: undefined, view: 'map', mapPlant: true, placed: true,
        // The ticked foods take the proposal's verdict (left out ones leave the plan); plants added by hand stay.
        selected: [...new Set([...pl.selected.filter(id => !p.dropped.some(d => d.plantId === id)), ...p.lines.map(l => l.plantId)])],
        counts: { ...pl.counts, ...Object.fromEntries(p.lines.map(l => [l.plantId, l.count])) },
      }));
    } catch {
      setSaving('error');
    } finally {
      setMaking(false);
    }
  };
  const selected = useMemo(() => plan.selected.map(id => catalogue.find(p => p.id === id)).filter(Boolean) as Plant[], [plan.selected, catalogue]);
  const update = useCallback((patch: Partial<Local>) => setPlan(p => ({ ...p, ...patch })), []);
  const setAnswers = useCallback((patch: Partial<Answers>) => setPlan(p => ({ ...p, answers: { ...readAnswers(p.answers), ...patch } })), []);
  const go = useCallback((view: Screen) => setPlan(p => ({ ...p, view, mapPlant: false })), []);
  /**
   * Settings › About us saves here, all at once. With "auto-calculate everything" on, the plan's plants and counts are
   * worked out again from the new answers (whatYouNeed's autoPlan: as much of the year as the house can eat, store or
   * preserve); plants that aren't foods stay as they were.
   */
  const saveAnswers = useCallback((next: Answers) => setPlan(p => {
    if (!next.autoPlan || !climate) return { ...p, answers: next };
    const warmest = Array.from({ length: 52 }, (_, w) => weekClimate(climate, w).mean).reduce((b, v, w, a) => (v > a[b] ? w : b), 0);
    const feedback = Object.fromEntries(Object.entries(readFeedback(p.feedback)).filter(([food]) => next.amounts[food] == null));
    const estimate = applyFeedback(estimateConsumption(next, withVarieties(MODEL_DATA, own), warmest), feedback);
    const kinds = Object.values(current?.areas ?? {}).map(a => a.kind);
    const pots = kinds.some(k => k === 'pot garden' || k === 'pot' || k === 'bag' || k === 'box');
    const beds = kinds.some(k => k === 'bed' || k === 'plot');
    const where = pots && beds ? 'mix' : pots ? 'pots' : 'beds';
    const sized = autoPlan({ estimate, records: recordsById, climate, today: todayISO(), where, keeping: next.keeping }, { selected: p.selected, counts: p.counts });
    return { ...p, answers: next, ...sized };
  }), [climate, own, current, recordsById]);
  const { width: winWidth } = useWindowDimensions();
  const desk = winWidth >= DESK_MIN_W;
  const open = useCallback((id: string) => setPlan(p => ({ ...p, view: 'detail', detail: id, back: p.view === 'detail' ? p.back : p.view })), []);
  // A lesson or how-to (M4), by its key (course/<id> or how/<id>). Back returns to where the first one was opened from.
  const openDoc = useCallback((key: string) => setPlan(p => ({ ...p, view: 'lesson', doc: key, docBack: p.view === 'lesson' ? p.docBack : p.view })), []);
  const toggle = useCallback((p: Plant) => setPlan(prev => {
    const has = prev.selected.includes(p.id), counts = { ...prev.counts };
    delete counts[p.id];
    return { ...prev, selected: has ? prev.selected.filter(id => id !== p.id) : [...prev.selected, p.id], counts };
  }), []);
  const setCount = useCallback((id: string, n: number) => setPlan(p => ({ ...p, counts: { ...p.counts, [id]: Math.max(1, Math.min(60, n)) } })), []);
  const choose = useCallback((ids: string[]) => setPlan(p => ({ ...p, selected: ids, counts: Object.fromEntries(ids.map(id => [id, 1])) })), []);
  /** Add a plant they already have (G5): a new place if asked, a general-care plant if it isn't in the catalogue. */
  const addMine = (res: AddPlantResult) => {
    if (!current) return;
    let g = current, whereId: string;
    if ('newPlace' in res.where) { const made = addPlace(g, res.where.newPlace); g = made.garden; whereId = made.place.id; saveGarden(g); }
    else whereId = res.where.id;
    let record: CatalogueRecord;
    if ('general' in res.record) {
      record = makeGeneralPlant({ name: res.record.name, kind: res.record.general.kind }, res.record.general, [...Object.keys(careById)], todayISO());
      const made = record;
      setGardenOwn(list => [...list, made]);
      if (user) repository.saveUserPlant(user.uid, made).catch(() => setSaving('error'));
    } else record = res.record;
    const added = addPlant({ record, whereId, age: res.age, count: res.count, heightCm: res.heightCm, today: todayISO(), taken: gardenPlantings.map(x => x.id) });
    changePlantings(g.id, [...gardenPlantings, added]);
    setPlan(p => ({ ...p, view: 'care', care: added.id }));
  };
  const saveOwn = useCallback((r: PlantRecord) => {
    setOwn(list => [...list.filter(x => x.id !== r.id), r]);
    if (user) repository.saveUserPlant(user.uid, r).catch(() => setSaving('error'));
  }, [user]);
  const deleteOwn = useCallback((id: string) => {
    setOwn(list => list.filter(x => x.id !== id));
    setPlan(p => ({ ...p, selected: p.selected.filter(s => s !== id) }));
    if (user) repository.deleteUserPlant(user.uid, id).catch(() => setSaving('error'));
  }, [user]);

  /* Delete my account (ADR 0007): this app's data, then the login. Nothing saves while it runs. */
  const deleteAccount = async () => {
    if (!user) return;
    deleting.current = true;
    setDeleteState('deleting');
    if (plantingTimer.current) clearTimeout(plantingTimer.current);
    pendingPlantings.current = null;
    try {
      await repository.deleteAllData(user.uid);
      const result = await deleteLogin();
      if (result === 'sign in again') {
        // Rare: the sign-in went stale while deleting. The data is gone; finish once they sign in again.
        keep.set(DELETE_PENDING_KEY, user.uid);
        await signOut();
      } else {
        setDeletedNotice('Your account and everything PlantKeeper kept for you have been deleted.');
      }
      for (const k of Object.keys(globalThis.localStorage ?? {})) if (k.startsWith('plantkeeper-au') && k !== DELETE_PENDING_KEY) globalThis.localStorage.removeItem(k);
      setDeleteState('idle');
    } catch {
      setDeleteState('error');
    } finally {
      deleting.current = false;
    }
  };

  // The growing summary (ADR 0016): a dry run of the plan for this garden, worked out only while its page is open.
  const summaryOpen = plan.view === 'summary';
  // Places to plant: beds, pots and the like, and pot gardens (space the plan fills with pots).
  const potGardens = useMemo(() => (current ? Object.values(current.areas).filter(a => a.kind === 'pot garden') : []), [current]);
  const growPlaces = plantingAreas.length + potGardens.length;
  const summaryInput = useMemo<SummaryInput | null>(() => {
    if (!summaryOpen || !climate || !current || !growPlaces) return null;
    // The sun each place to plant gets (the sun map's estimate), so shaded beds aren't planned as sunny.
    const sun = Object.fromEntries([...plantingAreas, ...potGardens].flatMap(a => { const e = areaSun(a, current, climate.lat, casters); return e ? [[a.id, e] as const] : []; }));
    return {
      estimate: family.estimate, garden: current, plantings: gardenPlantings, records: recordsById, climate, household: answers,
      today: todayISO(), keeping: answers.keeping, calibration: harvestCalibration, prices: plan.prices ?? {}, goal: GOAL[priorityOf(answers)], sun,
      // Only once they've been asked: someone who skipped the questions isn't held to the default hour.
      minutesAWeek: answers.done === 'finished' ? TIME_MINUTES[answers.time] : undefined,
      pins: answers.grow, people: householdFor(answers).people.length,
    };
  }, [summaryOpen, climate, current, plantingAreas, potGardens, growPlaces, family, gardenPlantings, recordsById, answers, harvestCalibration, plan.prices, casters]);
  const summaryShown = useMemo(() => (summaryInput ? growingSummary(summaryInput) : null), [summaryInput]);
  // Plan it for me can be taken back while its page stays open.
  const [planUndo, setPlanUndo] = useState<{ garden: Garden; plantings: Planting[]; selected: string[]; counts: Record<string, number>; added: number } | null>(null);
  if (fontsLoaded && ready && firebaseReady && !user) {
    return <Frame><StatusBar style="dark" /><SignInScreen notice={deletedNotice} /></Frame>;
  }
  if (!fontsLoaded || !ready || (firebaseReady && user && loadedUid !== user.uid)) {
    return <Frame><Loading full label={fontsLoaded ? 'Loading your garden…' : undefined} /></Frame>;
  }
  // Plant your beds, for the Plan tab: how many of the plan's plants are in a bed so far.
  const bedsRows = climate ? toPlace(wants, gardenPlantings, recordsById, climate, today) : [];
  const bedsWanted = bedsRows.reduce((n, r) => n + r.wanted, 0), bedsPlaced = bedsRows.reduce((n, r) => n + Math.min(r.placed, r.wanted), 0);
  const bedsLine = !bedsWanted ? 'Choose some plants first.' : bedsPlaced >= bedsWanted ? 'Everything on your list is in a bed.' : `${bedsPlaced} of ${bedsWanted} on your list ${bedsPlaced === 1 ? 'is' : 'are'} in a bed.`;
  // The tab bar shows on the main screens (not in the bed editor, a plant's page, settings or the welcome).
  const TAB_OF: Partial<Record<Screen, Tab | null>> = { need: 'plan', shed: 'plan', today: 'today', journal: 'today', harvests: 'today', family: 'plan', summary: 'plan', learn: 'learn', start: null, map: 'garden', gardens: 'garden', plan: 'plan', setup: 'plan', mine: 'garden' };
  const tab = plan.view in TAB_OF ? TAB_OF[plan.view] : undefined;
  const place = climate ? `Postcode ${plan.postcode}${climate.demo ? ' (regional stand-in climate)' : ''}` : looking ? 'Looking up your climate…' : undefined;
  const placeShort = plan.postcode ? `postcode ${plan.postcode}` : 'your area';

  // A bed's editor: its own screen on a phone, or opened in place on the dashboard's garden page (one canvas, U2).
  const bedEditor = (area: Area, onBack: () => void, embedded = false) => (!current || !climate ? null : (
    <AreaEditor key={`${current.id}-${area.id}-${plantingsLoad}`} garden={current} area={area} plantings={gardenPlantings} casters={casters} embedded={embedded}
      setPlantings={list => changePlantings(current.id, list)} records={recordsById} catalogue={catalogueRecords} climate={climate}
      household={answers} today={today} wants={wants} stagger={plan.stagger !== false}
      notes={gardenExtras?.journal.filter(e => e.areaId === area.id) ?? []} addNote={(t, plantingId) => addNote({ text: t, areaId: area.id, plantingId })}
      harvestInfo={harvestInfo} onLog={addHarvest} beginner={answers.experience === 'none'}
      onBack={onBack} onChoosePlants={() => go('plan')} onOpen={open} />
  ));
  // The garden canvas: the Garden page's layout, or (on a big screen) Grow's planner (ADR 0013).
  const mapEl = (g: Garden, purpose: 'layout' | 'plan') => (
        <GardenMap key={`${g.id}-${purpose}-${plan.mapPlant ? 'plant' : 'draw'}`} garden={g} purpose={purpose}
          onSwitch={() => go(purpose === 'plan' ? 'map' : climate ? 'plan' : 'setup')}
          planner={purpose === 'plan' ? { suggested, ambition, tooMuch: overgrown, onAmbition: setAmbition, onAccept: (id, n) => setPlan(p => ({ ...p, selected: p.selected.includes(id) ? p.selected : [...p.selected, id], counts: { ...p.counts, [id]: n } })) } : undefined} save={saveGarden} onBack={() => go(purpose === 'plan' ? 'today' : 'gardens')} layoutAreaId={layoutArea?.id} plantsIn={miniPlants} casters={casters} lat={climate?.lat}
          onPlan={(areaId, fromPlanting) => setPlan(p => ({ ...p, areaId, mapPlant: !!fromPlanting, view: climate ? 'area' : 'setup' }))}
          renderBed={climate && plantings?.gardenId === g.id ? (areaId, back) => (g.areas[areaId] ? bedEditor(g.areas[areaId], back, true) : null) : undefined} startPlanting={plan.mapPlant}
          desk={desk} plantsAt={plantsAt} catalogue={records}
          onAddPlant={id => setPlan(p => ({ ...p, selected: p.selected.includes(id) ? p.selected : [...p.selected, id], counts: { ...p.counts, [id]: p.counts[id] ?? 1 } }))}
          onSetCount={setCount}
          planImage={user ? {
            url: planUrl && planUrl.path === planPath ? planUrl.url : null,
            pick: async () => {
              const picked = await pickPlanImage();
              if (!picked) return null;
              const path = await repository.savePlanImage(user.uid, g.id, picked.blob);
              return { path, pxW: picked.pxW, pxH: picked.pxH };
            },
            remove: path => { repository.deletePlanImage(path).catch(() => undefined); },
          } : undefined}
          place={g.id === current?.id ? mapPlace : undefined} />
  );
  const planFromSummary = (fresh = false) => {
    if (!summaryInput || !current) return;
    // Starting completely fresh replaces plants placed by hand too, so it's a plan of its own, worked out now.
    const summary = fresh ? growingSummary({ ...summaryInput, fresh: true }) : summaryShown;
    if (!summary) return;
    setPlanUndo({ garden: current, plantings: gardenPlantings, selected: plan.selected, counts: plan.counts, added: summary.plantings.length });
    const foods = new Set(family.estimate.foods.map(f => f.id));
    // Plants in the plan that aren't foods (flowers) stay; the foods are the ones chosen for this space, best first.
    setPlan(p => {
      const keep = p.selected.filter(id => !foods.has(id));
      return { ...p, selected: [...keep, ...summary.selected], counts: { ...Object.fromEntries(keep.filter(id => p.counts[id] != null).map(id => [id, p.counts[id]])), ...summary.counts } };
    });
    // A new plan isn't confirmed yet (Home asks), and any pots it needs join the garden.
    if (summary.pots.length || current.confirmedOn) saveGarden({ ...current, confirmedOn: undefined, areas: { ...current.areas, ...Object.fromEntries(summary.pots.map(a => [a.id, a])) } });
    changePlantings(current.id, summary.plantings);
  };
  const undoPlanFromSummary = () => {
    if (!planUndo) return;
    saveGarden(planUndo.garden);
    changePlantings(planUndo.garden.id, planUndo.plantings);
    setPlan(p => ({ ...p, selected: planUndo.selected, counts: planUndo.counts }));
    setPlanUndo(null);
  };
  // Getting started (ADR 0016): the four steps, what's done and what's next.
  const steps = journey({
    postcode: !!climate,
    answered: answers.done === 'finished' || Object.keys(answers.amounts).length > 0 || Object.keys(answers.household).length > 0 || Object.keys(answers.foods).length > 0,
    places: growPlaces, seenSummary, plantings: gardenPlantings.length,
  });
  const people = householdFor(answers).people.length;
  // Growing space: beds and pots in full, half a pot garden's floor (pots don't cover it all).
  const m2 = plantingAreas.reduce((n, a) => n + areaM2(a), 0) + potGardens.reduce((n, a) => n + areaM2(a) * 0.5, 0);
  const gettingStarted = (
    <GettingStarted journey={steps}
      status={{
        eat: steps.steps[0].done ? `${people} ${people === 1 ? 'person' : 'people'} in ${plan.postcode}, with what you eat.` : undefined,
        garden: growPlaces ? `${growPlaces} ${growPlaces === 1 ? 'place' : 'places'} to plant, about ${m2 < 10 ? m2.toFixed(1) : Math.round(m2)} m².` : undefined,
        plan: gardenPlantings.length ? `${gardenPlantings.length} plantings in your plan.` : undefined,
      }}
      onEat={() => go(steps.steps[0].done ? 'settings' : 'welcome')}
      onMap={() => go(current ? 'map' : 'gardens')} onNeed={() => go('need')}
      onSummary={() => { setSeenSummary(true); go('summary'); }} onPlan={() => go(gardenPlantings.length ? 'plan' : 'summary')}
      onMakeBeds={(count, w, l) => {
        const g: Garden = current ?? { id: newId('garden', gardens.map(x => x.id)), name: 'My garden', postcode: plan.postcode, northDeg: 0, areas: {} };
        const beds = quickBeds(count, w, l, Object.values(g.areas));
        saveGarden({ ...g, areas: { ...g.areas, ...Object.fromEntries(beds.map(b => [b.id, b])) } });
        if (!current) setPlan(p => ({ ...p, gardenId: g.id }));
      }}
      onMakePots={(count, d) => {
        const g: Garden = current ?? { id: newId('garden', gardens.map(x => x.id)), name: 'My garden', postcode: plan.postcode, northDeg: 0, areas: {} };
        const zone = quickPotGarden(count, d, Object.values(g.areas));
        saveGarden({ ...g, areas: { ...g.areas, [zone.id]: zone } });
        if (!current) setPlan(p => ({ ...p, gardenId: g.id }));
      }} />
  );
  let screen: React.ReactNode;
  const redirect = (to: Screen) => <Redirect key={`to-${to}`} onGo={() => setPlan(p => ({ ...p, view: to }))} />;
  /** No climate yet: still looking it up, or no postcode (setup asks for one). */
  const noClimate = () => (looking ? <Loading label="Looking up your climate…" /> : redirect('setup'));
  switch (plan.view) {
    case 'welcome':
      screen = <Welcome answers={answers} set={setAnswers} records={records} postcode={plan.postcode} setPostcode={setPostcode} place={place}
        onDone={how => setPlan(p => ({ ...p, answers: { ...readAnswers(p.answers), done: how }, view: 'doors' }))} />;
      break;
    case 'summary':
      screen = <GrowingSummary summary={summaryShown} nameOf={id => recordsById[id]?.identity.names.au ?? id} beginner={answers.experience === 'none'}
        priority={priorityOf(answers)} onPriority={priority => setAnswers({ priority })}
        about={`${growPlaces} ${growPlaces === 1 ? 'place' : 'places'} to plant, about ${m2 < 10 ? m2.toFixed(1) : Math.round(m2)} m², for ${people} ${people === 1 ? 'person' : 'people'}${plan.postcode ? ` in ${plan.postcode}` : ''}`}
        onBack={() => go(steps.complete ? 'family' : 'doors')} backLabel={steps.complete ? 'Feed my family' : undefined} onEat={() => go('settings')} onGarden={() => go(current ? 'map' : 'gardens')} onPlan={planFromSummary}
        planned={planUndo && current && planUndo.garden.id === current.id ? { plantings: planUndo.added, onGrow: () => { setPlanUndo(null); go('plan'); }, onUndo: undoPlanFromSummary } : undefined}
        onKeepMore={summaryInput ? () => { const m = withMostKeeping(summaryInput); return m ? { vegShare: answers.experience === 'none' ? m.veg.low : m.veg.typical, worthAud: m.worthAud } : null; } : undefined}
        onPin={(id, pin) => { const grow = { ...answers.grow }; if (pin) grow[id] = pin; else delete grow[id]; setAnswers({ grow }); }} />;
      break;
    case 'doors':
      screen = <GettingStartedPage onLater={() => go('start')} onMine={current ? () => go('mine') : undefined}>{gettingStarted}</GettingStartedPage>;
      break;
    case 'shed': {
      if (!current) { screen = redirect('gardens'); break; }
      const costs = plan.costs ?? [];
      const harvested = harvestSavings(gardenExtras?.harvests ?? [], recordsById, plan.prices ?? {}, '2000-01-01');
      const toCome = climate ? valueToCome(gardenPlantings, recordsById, climate, plan.prices ?? {}, today) : [];
      const spentAud = spent(costs);
      const shedMoney = {
        costs, spentAud, saved: harvested, toComeAud: toCome.reduce((n, c) => n + c.aud, 0), records: recordsById, today,
        breakEven: breakEven(spentAud, (harvested.low + harvested.high) / 2, toCome, today), best: bestValue(toCome),
        onItemCost: (key: string, label: string, aud: number | null) => setPlan(p => ({ ...p, costs: setItemCost(p.costs ?? [], key, label, aud, today) })),
        onAdd: (label: string, aud: number) => setPlan(p => ({ ...p, costs: [...(p.costs ?? []), { id: newCostId((p.costs ?? []).map(c => c.id)), label, aud, date: today }].slice(-300) })),
        onRemove: (id: string) => setPlan(p => ({ ...p, costs: (p.costs ?? []).filter(c => c.id !== id) })),
      };
      screen = <Shed gardenName={current.name} items={shedItems} got={plan.shed ?? []} onGarden={() => go('map')} money={shedMoney}
        onToggle={key => setPlan(p => { const had = new Set(p.shed ?? []); if (had.has(key)) had.delete(key); else had.add(key); return { ...p, shed: [...had].slice(-500) }; })} />;
      break;
    }
    case 'need':
      screen = <WhatYouNeed estimate={family?.estimate ?? null} records={recordsById} climate={climate} today={todayISO()} space={answers.space} keeping={answers.keeping}
        onFoods={() => go('settings')} onBack={() => go(current ? 'plan' : 'start')} making={making} onMake={makeMyGarden}
        spare={current && climate && familyPicture && Object.values(current.areas).some(a => a.kind === 'pot garden') ? {
          gardenName: current.name,
          room: spareRoom(current, gardenPlantings, recordsById, climate, today, familyPicture.foods.map(f => ({ plantId: f.id, gapKg: Math.max(0, f.needKg - f.covered.typical) }))),
          onAdd: () => {
            const room = spareRoom(current, gardenPlantings, recordsById, climate, today, familyPicture.foods.map(f => ({ plantId: f.id, gapKg: Math.max(0, f.needKg - f.covered.typical) })));
            const res = fillGarden({ garden: current, plantings: gardenPlantings, records: recordsById, climate, household: answers, from: today, stagger: plan.stagger !== false },
              room.picks.map(x => ({ plantId: x.plantId, count: x.pots + (wants.find(w => w.plantId === x.plantId)?.count ?? 0) })));
            if (res.pots.length) saveGarden({ ...current, areas: { ...current.areas, ...Object.fromEntries(res.pots.map(a => [a.id, a])) } });
            changePlantings(current.id, res.plantings);
            setPlan(p => ({ ...p, selected: [...new Set([...p.selected, ...room.picks.map(x => x.plantId)])], counts: { ...p.counts, ...Object.fromEntries(room.picks.map(x => [x.plantId, (p.counts[x.plantId] ?? 0) + x.pots])) } }));
            const put = Object.entries(res.placed).filter(([id]) => room.picks.some(x => x.plantId === id)).map(([id, n]) => `${n} ${recordsById[id]?.identity.names.au.toLowerCase() ?? id}`);
            return put.length ? `Added ${put.join(', ')}${res.pots.length ? ` in ${res.pots.length} new ${res.pots.length === 1 ? 'pot' : 'pots'}` : ''}. See them on the map.` : 'Nothing could go in yet: they’ll be in season later.';
          },
        } : undefined} />;
      break;
    case 'settings':
      screen = <Settings key={JSON.stringify(answers)} answers={answers} onSave={saveAnswers} records={records} postcode={plan.postcode} setPostcode={setPostcode} place={place}
        prices={plan.prices ?? {}} setPrices={(prices: Prices) => update({ prices })} today={today} family={family} ownCount={own.length}
        onBack={() => go('start')} onYourPlants={() => go('plants')} onWelcome={() => go('welcome')}
        onDeleteAccount={firebaseReady && user ? () => go('delete') : undefined}
        reminders={remindersAvailable ? <RemindersCard prefs={remind} onChange={changeRemind} lastDay={lastReminderDay(reminders)} /> : undefined} />;
      break;
    case 'plants':
      screen = <YourPlants own={own} catalogue={catalogueRecords} onSave={saveOwn} onDelete={deleteOwn} onBack={() => go('settings')} onOpen={open} />;
      break;
    case 'detail': {
      const record = records.find(r => r.id === plan.detail);
      if (!record) { screen = redirect(plan.back && plan.back !== 'detail' ? plan.back : 'start'); break; }
      const issues = climate ? checkPlanting({ plant: record, method: record.start.beginnerMethod, plantedOn: today }, climate, answers) : [];
      screen = <PlantDetail record={record} climate={climate} sources={SOURCES} issues={issues} own={isOwn(record.id)} nameOf={id => records.find(r => r.id === id)?.identity.names.au} onBack={() => go(plan.back ?? 'start')}
        howTo={kind => { const d = howToFor(LEARN, kind); return d ? { key: docKey(d), title: d.title } : undefined; }} onHowTo={openDoc} />;
      break;
    }
    case 'start':
      screen = <StartHere picks={picks} tips={tips} place={placeShort} skipped={answers.done === 'skipped'} renting={answers.renting || answers.space === 'pots'} family={family}
        starting={steps.complete ? undefined : gettingStarted}
        onPlan={ids => setPlan(p => ({ ...p, selected: [...new Set([...p.selected, ...ids])], view: !plantingAreas.length ? 'map' : climate ? 'plan' : 'setup' }))}
        onSettings={() => go('settings')} onOpen={open} onGardens={() => go('gardens')}
        postcode={climate ? undefined : { value: plan.postcode, set: setPostcode, looking }} />;
      break;
    case 'today': {
      if (!current) { screen = redirect('start'); break; }
      if (!climate || !jobs || !gardenExtras) {
        screen = !climate && !looking
          ? <Setup climate={climate} loading={looking} pickPostcode={setPostcode} gardenSummary={`${current.name}: ${areaSummary(Object.values(current.areas))}`} onMap={() => go('map')} onContinue={() => go('today')} />
          : <Loading label={looking ? 'Looking up your climate…' : 'Loading today’s jobs…'} />;
        break;
      }
      const docs = gardenExtras.tasks;
      // Home (U1): the season, and tiles for what's been picked, what it saved, your veg and the Shed.
      const sw = seasonOf(climate, today);
      const daysLeft = daysBetween(today, sw.end);
      const picked = harvestSummary(gardenExtras.harvests, gardenPlantings, recordsById, climate, today);
      const saved = harvestSavings(gardenExtras.harvests, recordsById, plan.prices ?? {}, addDays(today, -365));
      const toGet = shedItems.filter(i => !(plan.shed ?? []).includes(i.key)).length;
      const beginner = answers.experience === 'none';
      const home = {
        season: `${sw.id[0].toUpperCase()}${sw.id.slice(1)} in ${placeShort}${daysLeft > 0 && daysLeft < 21 ? `, ${daysLeft} days to go` : ''}.`,
        tip: tips[0] ? { title: tips[0].title, body: tips[0].body } : undefined,
        tiles: [
          { label: 'Picked', value: picked.total ? weightWords(picked.total) : 'Nothing yet', sub: 'In the last 12 months', onPress: () => go('harvests') },
          { label: 'Saved', value: saved.high > 0 ? roughly(saved) : '$0', sub: saved.mine ? 'At the prices you pay' : 'At rough shop prices', onPress: () => go('harvests') },
          ...(familyPicture ? [{ label: 'Your veg', value: ((w: string) => w[0].toUpperCase() + w.slice(1))(coverageWords(familyPicture.coverage.veg, beginner)), sub: 'Of what your family eats', onPress: () => go('family') }] : []),
          { label: 'Shed', value: toGet ? `${toGet} to get` : 'All set', sub: 'Plants, pots and mix', onPress: () => go('shed') },
        ],
      };
      screen = (
        <Today gardenName={current.name} list={jobs} records={careById} areas={plantingAreas} today={today} empty={!gardenPlantings.length}
          notes={[...gardenExtras.journal].sort((a, b) => (a.id < b.id ? 1 : -1))}
          onTick={(j: Job) => { writeTasks(tick(j, today, docs)); const pl = plantedByJob(gardenPlantings, j, true); if (pl) changePlantings(current.id, pl); }}
          onUntick={(j: Job) => { writeTasks(untick(j, docs)); const pl = plantedByJob(gardenPlantings, j, false); if (pl) changePlantings(current.id, pl); }}
          unconfirmed={!current.confirmedOn && gardenPlantings.some(p => !p.planted)} onConfirm={confirmPlan}
          onSnooze={(j: Job, how: SnoozeFor) => writeTasks(snooze(j, today, how, docs))} onSkip={(j: Job) => writeTasks(skip(j, docs))}
          onAddJob={j => writeTasks([{ custom: true, id: newJobId(Object.keys(docs)), title: j.title, due: j.due, ...(j.areaId ? { areaId: j.areaId } : {}), ...(j.repeat ? { repeat: j.repeat } : {}) }])}
          onDeleteJob={id => writeTasks([], [id])}
          onOpenArea={areaId => setPlan(p => ({ ...p, areaId, view: 'area' }))}
          onAddNote={t => { addNote({ text: t }); }} onJournal={() => go('journal')}
          onGarden={() => go('map')} onStart={() => go('start')} onSettings={() => go('settings')}
          howTo={(j: Job) => { const d = howToFor(LEARN, j.kind); return d ? { key: docKey(d), title: d.title } : undefined; }} onHowTo={openDoc}
          harvestInfo={harvestInfo} onLog={addHarvest} onHarvests={() => go('harvests')} beginner={beginner} home={home} />
      );
      break;
    }
    case 'harvests': {
      if (!current) { screen = redirect('today'); break; }
      if (!climate) { screen = noClimate(); break; }
      if (!gardenExtras) { screen = <Loading label="Loading your harvests…" />; break; }
      const nameOfArea = (id: string) => { const a = current.areas[id]; return a ? (a.name || KIND_WORD[a.kind]).toLowerCase() : ''; };
      const growing = inGroundOn(gardenPlantings, recordsById, climate, today).map(p => ({
        planting: p, label: `${recordsById[p.plantId]?.identity.names.au ?? p.plantId}, ${nameOfArea(p.areaId)}`, info: harvestInfo(p.id),
      }));
      screen = <Harvests gardenName={current.name} summary={harvestSummary(gardenExtras.harvests, gardenPlantings, recordsById, climate, today)} records={recordsById}
        beginner={answers.experience === 'none'} growing={growing} onLog={addHarvest} onDelete={deleteHarvest} onBack={() => go('today')}
        asks={feedbackAsks} onFeedback={recordFeedback} />;
      break;
    }
    case 'mine': {
      if (!current) { screen = redirect('gardens'); break; }
      if (!climate) { screen = noClimate(); break; }
      if (plantings?.gardenId !== current.id) { screen = <Loading label="Loading your plants…" />; break; }
      screen = <MyGarden gardenName={current.name} today={today}
        places={myPlants({ garden: current, plantings: gardenPlantings, records: careById, climate, today })}
        onOpen={id => setPlan(p => ({ ...p, view: 'care', care: id }))} onAdd={() => go('addPlant')} onMap={() => go('map')} />;
      break;
    }
    case 'addPlant': {
      if (!current) { screen = redirect('gardens'); break; }
      if (plantings?.gardenId !== current.id) { screen = <Loading label="Loading your plants…" />; break; }
      screen = <AddPlant records={[...ORNAMENTALS, ...records, ...gardenOwn]} general={GENERAL_CARE} wheres={placesOf(current)}
        onSave={addMine} onBack={() => go('mine')} />;
      break;
    }
    case 'care': {
      const p = current && gardenPlantings.find(x => x.id === plan.care);
      const r = p && careById[p.plantId];
      if (!current || !p || !r) { screen = redirect('mine'); break; }
      if (!climate) { screen = noClimate(); break; }
      const where = placesOf(current).find(w => w.id === p.areaId);
      const cp = { id: p.id, plantId: p.plantId, method: p.method, plantedOn: p.plantedOn, sownOn: p.sownOn, heightCm: p.heightCm };
      const state = stateOfPostcode(current.postcode || plan.postcode);
      screen = <PlantCare record={r} whereName={where?.name ?? 'Your garden'} age={ageWords(p, today)} count={p.count} heightCm={p.heightCm}
        glance={glanceOf(r, climate, today, cp)} year={careTasksFor(cp, r, climate, today, addDays(`${Number(today.slice(0, 4)) + 1}${today.slice(4, 8)}01`, -1))}
        general={r.provenance.notes?.includes(GENERAL_MARK) ? r.provenance.notes.split(' Added ')[0] : undefined}
        weed={weedIn(r, state)} state={state}
        howTo={kind => { const d = howToFor(LEARN, kind); return d ? { key: docKey(d), title: d.title } : undefined; }} onHowTo={openDoc}
        onRemove={() => { changePlantings(current.id, gardenPlantings.map(x => (x.id === p.id ? { ...x, removedOn: today } : x))); go('mine'); }}
        onBack={() => go('mine')} />;
      break;
    }
    case 'delete':
      screen = user ? (
        <DeleteAccount email={user.email} freshSignIn={minutesSinceSignIn() <= FRESH_SIGN_IN_MINUTES} state={deleteState}
          onDelete={() => { deleteAccount(); }} onBack={() => go('settings')}
          onSignInAgain={() => { keep.set(DELETE_PENDING_KEY, user.uid); signOut(); }} />
      ) : redirect('start');
      break;
    case 'family':
      screen = <FeedFamily picture={familyPicture} records={recordsById} beginner={answers.experience === 'none'} ticked={family.estimate.foods.length} tooMuch={overgrown} share={answers.keeping.share}
        household={{ people: householdFor(answers).people.length, assumed: householdFor(answers).assumed }}
        onSettings={() => go('settings')} onBack={() => go('plan')} onOpen={open} onSummary={growPlaces ? () => go('summary') : undefined}
        onEvenOut={current && climate ? findIdeas : undefined} onApply={applyIdea} onUndo={evenUndo ? undoIdea : undefined} />;
      break;
    case 'learn':
      screen = <LearnHome docs={LEARN} learned={plan.learned ?? []} records={records} tips={TIPS} onDoc={openDoc} onPlant={open} />;
      break;
    case 'lesson': {
      const doc = LEARN.find(d => docKey(d) === plan.doc);
      if (!doc) { screen = redirect('learn'); break; }
      const lessons = course(LEARN);
      const next = doc.type === 'lesson' ? lessons[lessons.indexOf(doc) + 1] : undefined;
      const back = plan.docBack ?? 'learn';
      screen = <LearnDocView key={plan.doc} doc={doc} read={(plan.learned ?? []).includes(doc.id)} next={next} sources={SOURCES}
        setRead={on => setPlan(p => ({ ...p, learned: setLearned(p.learned ?? [], doc.id, on) }))}
        onDoc={openDoc} onBack={() => go(back)} backLabel={back === 'today' ? 'Today' : back === 'detail' ? 'Back' : 'Learn'} />;
      break;
    }
    case 'journal':
      screen = current && gardenExtras ? (
        <Journal gardenName={current.name} entries={gardenExtras.journal} areas={plantingAreas}
          plantingName={id => { const p = gardenPlantings.find(x => x.id === id); return p ? recordsById[p.plantId]?.identity.names.au : undefined; }}
          onAdd={e => addNote(e)} onDelete={deleteNote} onBack={() => go('today')} />
      ) : current ? <Loading label="Loading your journal…" /> : redirect('today');
      break;
    case 'gardens':
      screen = <GardenList gardens={gardens} currentId={current?.id} onBack={() => go('start')}
        onOpen={id => { const g = gardens.find(x => x.id === id); setPlan(p => ({ ...p, gardenId: id, areaId: undefined, postcode: g?.postcode || p.postcode, view: 'map' })); }}
        onNeed={() => go('need')}
        onAdd={name => { const g: Garden = { id: newId('garden', gardens.map(x => x.id)), name, postcode: plan.postcode, northDeg: 0, areas: {} }; saveGarden(g); setPlan(p => ({ ...p, gardenId: g.id, areaId: undefined, view: 'map' })); }}
        onRename={(id, name) => { const g = gardens.find(x => x.id === id); if (g) saveGarden({ ...g, name }); }}
        onDelete={id => {
          setGardens(list => list.filter(x => x.id !== id));
          if (user) repository.deleteGarden(user.uid, id).catch(() => setSaving('error'));
          if (plan.gardenId === id) setPlan(p => ({ ...p, gardenId: gardens.find(x => x.id !== id)?.id, areaId: undefined }));
        }} />;
      break;
    case 'map':
      screen = current ? mapEl(current, 'layout') : redirect('gardens');
      break;
    case 'area': {
      const area = current && layoutArea;
      if (!current) { screen = redirect('gardens'); break; }
      if (!area) { screen = redirect('map'); break; }
      if (!climate) { screen = noClimate(); break; }
      screen = plantings?.gardenId !== current.id ? (
        <Loading label="Loading your plants…" />
      ) : (
        bedEditor(area, () => setPlan(p => ({ ...p, view: 'map' })))
      );
      break;
    }
    default:
      // On the dashboard the plan is the garden map (beds, pots or a pot garden): wait for its plantings rather than
      // flash the list first.
      screen = plan.view !== 'setup' && climate && desk && current && growPlaces && plantings?.gardenId !== current.id ? <Loading label="Loading your plants…" />
        : plan.view !== 'setup' && climate && desk && current && growPlaces ? mapEl(current, 'plan') : plan.view === 'setup' || !climate ? (
        <Setup climate={climate} loading={looking} pickPostcode={setPostcode} gardenSummary={current ? `${current.name}: ${areaSummary(Object.values(current.areas))}` : 'Nothing drawn yet.'}
          onMap={() => go('map')} onContinue={() => go(plantingAreas.length ? 'plan' : 'map')} />
      ) : (
        <Plan catalogue={catalogue} climate={climate} garden={garden} selected={selected} counts={plan.counts} saving={user ? saving : null}
          toggle={toggle} setCount={setCount} choose={choose} fillBed={() => update({ counts: fill(garden, selected) })} onBack={() => go('map')}
          onOpen={open} onStart={() => go('start')} stagger={plan.stagger !== false} setStagger={on => update({ stagger: on })}
          onPlantBeds={plantingAreas.length ? () => setPlan(p => ({ ...p, view: 'map', mapPlant: true })) : undefined}
          bedsSummary={plantingAreas.length ? bedsLine : undefined}
          onNeed={() => go('need')}
          onShed={current ? () => go('shed') : undefined} shedLine={shedItems.length ? `${shedItems.filter(i => !(plan.shed ?? []).includes(i.key)).length} things to get: plants, pots, mix and stakes.` : undefined}
          onFamily={() => go('family')} familyLine={familyPicture ? `Your garden covers ${coverageWords(familyPicture.coverage.veg, answers.experience === 'none')} of your vegetables.` : undefined} />
      );
  }
  // Home leads back to the getting-started steps until a plan exists (ADR 0016).
  // Home is Today once the plan is set up, or as soon as they have plants in the ground to look after (G5).
  const growing = gardenPlantings.some(p => p.planted && !p.removedOn);
  const goTab = (t: Tab) => go(t === 'today' ? (steps.complete || growing ? 'today' : 'doors') : t === 'learn' ? 'learn' : t === 'garden' ? (!current ? 'gardens' : desk ? 'map' : 'mine') : climate ? 'plan' : 'setup');
  // The dashboard on wide screens: a sidebar instead of the tab bar, on every screen but the welcome and account deletion.
  if (desk && plan.view !== 'welcome' && plan.view !== 'delete') {
    const SIDE_TAB: Partial<Record<Screen, Tab>> = { ...(TAB_OF as Partial<Record<Screen, Tab>>), area: 'garden', lesson: 'learn' };
    const LINK: Partial<Record<Screen, SideLink>> = { mine: 'mine', addPlant: 'mine', care: 'mine', gardens: 'gardens', family: 'family', settings: 'settings', plants: 'plants', shed: 'shed' };
    return (
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: T.paper }}>
        <StatusBar style="dark" />
        <View style={{ flex: 1, flexDirection: 'row' }}>
          <Sidebar on={SIDE_TAB[plan.view] ?? null} link={LINK[plan.view] ?? null} onTab={goTab} onLink={l => go(l)}
            gardenName={current?.name} place={plan.postcode || undefined} badge={jobs ? jobs.overdue.length + jobs.today.length : undefined}
            onSignOut={firebaseReady && user ? () => { signOut(); } : undefined} />
          <View style={{ flex: 1 }}>{screen}</View>
        </View>
      </GestureHandlerRootView>
    );
  }
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: T.paper }}>
      <StatusBar style="dark" />
      <Frame footer={tab !== undefined ? <Tabs on={tab} badge={jobs ? jobs.overdue.length + jobs.today.length : undefined} go={goTab} /> : undefined}>
        {screen}
      </Frame>
    </GestureHandlerRootView>
  );
}
