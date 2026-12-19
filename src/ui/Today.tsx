import React, { useState } from 'react';
import { Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { ArrowCounterClockwise, Basket, BookOpen, CalendarPlus, Check, Circle, Clock, GearSix, Lightbulb, NotePencil, Plus, Trash } from 'phosphor-react-native';

import type { ISODate } from '../domain/dates';
import type { Area } from '../domain/gardenMap';
import type { JournalEntry } from '../domain/journal';
import type { CatalogueRecord } from '../domain/schema';
import type { Job, ReadyToPick, SnoozeFor, Today as TodayList } from '../domain/today';
import { Account } from './Account';
import { PlantGlyph, hasArt } from './icons';
import { Card, Columns, Page, Unverified } from './kit';
import { type HarvestInfo, QuickLog, harvestLine } from './QuickLog';
import { F, T, chip, round, text } from './theme';

/*
 * Today (M3): this week's jobs, from the plants in your beds and your climate. Tick a job, snooze it, or skip it if
 * it's optional; tap it for how and why. Jobs more than two weeks old drop off on their own, so the list never piles
 * up. Your own jobs ("Fix the tap") sit alongside, and a line for the journal sits at the bottom.
 */

const dayMonth = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const short = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

export function Today(props: {
  gardenName: string; list: TodayList; records: Record<string, CatalogueRecord>; areas: Area[]; today: ISODate; empty: boolean; notes: JournalEntry[];
  onTick: (j: Job) => void; onUntick: (j: Job) => void; onSnooze: (j: Job, how: SnoozeFor) => void; onSkip: (j: Job) => void;
  onAddJob: (job: { title: string; due: ISODate; areaId?: string; repeat?: 'weekly' | 'fortnightly' }) => void; onDeleteJob: (id: string) => void;
  onOpenArea: (areaId: string) => void; onAddNote: (text: string) => void; onJournal: () => void;
  onGarden: () => void; onStart: () => void; onSettings: () => void;
  /** Some plantings are only planned and the plan isn't confirmed: their sowing and planting jobs wait for it. */
  unconfirmed?: boolean; onConfirm?: () => void;
  /** The how-to for a job (M4), and opening it. */
  howTo?: (j: Job) => { key: string; title: string } | undefined; onHowTo?: (key: string) => void;
  /** Harvests (M5): what's been picked and expected, logging one, and the harvests page. */
  harvestInfo?: (plantingId: string) => HarvestInfo; onLog?: (plantingId: string, grams: number) => string | null; onHarvests?: () => void; beginner?: boolean;
  /** Home (U1): the season line, the tiles (picked, saved, your veg, the Shed) and one tip. */
  home?: { season: string; tiles: HomeTile[]; tip?: { title: string; body: string } };
}) {
  const { list } = props;
  const { width } = useWindowDimensions();
  const [adding, setAdding] = useState(false);
  const open = list.overdue.length + list.today.length + list.week.length;
  const nameOf = (id: string) => props.records[id]?.identity.names.au ?? id;
  const row = (j: Job) => (
    <JobRow key={j.key} job={j} records={props.records} onTick={() => props.onTick(j)} onSnooze={how => props.onSnooze(j, how)}
      onSkip={() => props.onSkip(j)} onDelete={j.custom ? () => props.onDeleteJob(j.key) : undefined} onOpenArea={j.areaId ? () => props.onOpenArea(j.areaId!) : undefined}
      how={props.howTo?.(j)} onHow={props.onHowTo} />
  );
  return (
    <Page title="Home" wide
      right={(
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Account compact={width < 480} />
          <Pressable onPress={props.onStart} style={round} accessibilityRole="button" accessibilityLabel="Start here: ideas for what to plant"><Lightbulb size={20} color={T.ink} /></Pressable>
          <Pressable onPress={props.onSettings} style={round} accessibilityRole="button" accessibilityLabel="Settings: about us"><GearSix size={20} color={T.ink} /></Pressable>
        </View>
      )}>
      {props.home && (
        <View style={{ gap: 4 }}>
          <Text style={text.serif} accessibilityRole="header">{greeting()}</Text>
          <Text style={text.muted}>{props.home.season}</Text>
        </View>
      )}
      {props.home && props.home.tiles.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {props.home.tiles.map(t => <Tile key={t.label} tile={t} wide={width >= 900} />)}
        </View>
      )}
      <Text style={text.muted}>
        {props.empty ? `${props.gardenName}: nothing planted yet.` : open ? `${open} job${open === 1 ? '' : 's'} this week in ${props.gardenName}.` : `Nothing due this week in ${props.gardenName}.`}
        {list.doneThisWeek > 0 ? ` ${list.doneThisWeek} done in the last 7 days.` : ''}
      </Text>
      {!props.empty && props.unconfirmed && (
        <Card>
          <Text style={text.h2}>Happy with your plan?</Text>
          <Text style={text.body}>Confirm it and the jobs to sow and plant it show up here. Care jobs (water, feed, pick) start once you tick a plant planted.</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Pressable onPress={props.onConfirm} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 16, backgroundColor: T.green }]}>
              <Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.white }}>Confirm my plan</Text>
            </Pressable>
            <Pressable onPress={props.onGarden} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 16 }]}>
              <Text style={{ fontFamily: F.medium, fontSize: 15, lineHeight: 20, color: T.ink }}>Look at it first</Text>
            </Pressable>
          </View>
        </Card>
      )}
      {props.empty && (
        <Card>
          <Text style={text.h2}>Put some plants in</Text>
          <Text style={text.body}>Jobs show up here once your beds have plants in them: when to sow, plant out, water, feed and pick.</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Pressable onPress={props.onGarden} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 16, backgroundColor: T.green }]}>
              <Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.white }}>Open the garden</Text>
            </Pressable>
            <Pressable onPress={props.onStart} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 16 }]}>
              <Text style={{ fontFamily: F.medium, fontSize: 15, lineHeight: 20, color: T.ink }}>What to plant first</Text>
            </Pressable>
          </View>
        </Card>
      )}
      <Columns main={<>
      {list.ready.length > 0 && <Ready ready={list.ready} nameOf={nameOf} records={props.records} areas={props.areas} info={props.harvestInfo} onLog={props.onLog} onHarvests={props.onHarvests} beginner={!!props.beginner} />}
      {list.overdue.length > 0 && <Section title="Still to do" note="From the last two weeks, or still in season. Older jobs drop off on their own.">{list.overdue.map(row)}</Section>}
      <Section title="Today">
        {list.today.length ? list.today.map(row) : <Text style={text.muted}>Nothing due today.</Text>}
        {list.doneToday.map(j => (
          <View key={j.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: 0.6 }}>
            <Check size={20} color={T.green} weight="bold" />
            <Text style={[text.body, { flex: 1, textDecorationLine: 'line-through' }]}>{j.title}</Text>
            <Pressable onPress={() => props.onUntick(j)} accessibilityRole="button" accessibilityLabel={`Undo: ${j.title}`} style={[round, { width: 36, height: 36 }]}>
              <ArrowCounterClockwise size={16} color={T.ink} />
            </Pressable>
          </View>
        ))}
      </Section>
      {list.week.length > 0 && <Section title="This week">{list.week.map(row)}</Section>}
      </>} side={<>
      {list.later.length > 0 && <Section title="Coming up" note="The next four weeks.">{list.later.slice(0, 12).map(j => <LaterRow key={j.key} job={j} />)}</Section>}
      {adding ? (
        <AddJob areas={props.areas} today={props.today} onAdd={j => { props.onAddJob(j); setAdding(false); }} onCancel={() => setAdding(false)} />
      ) : (
        <Pressable onPress={() => setAdding(true)} accessibilityRole="button" style={[chip, { height: 44, alignSelf: 'flex-start', paddingHorizontal: 16, backgroundColor: T.card }]}>
          <Plus size={18} color={T.green} /><Text style={{ fontFamily: F.medium, fontSize: 15, lineHeight: 20, color: T.green }}>Add a job of your own</Text>
        </Pressable>
      )}
      {props.home?.tip && (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Lightbulb size={20} color={T.green} /><Text style={text.label}>A tip for now</Text></View>
          <Text style={text.strong}>{props.home.tip.title}</Text>
          <Text style={text.body}>{props.home.tip.body}</Text>
        </Card>
      )}
      <JournalBox notes={props.notes} onAdd={props.onAddNote} onOpen={props.onJournal} />
      <Unverified note="jobs come from draft plant details" />
      </>} />
    </Page>
  );
}

/** A small tile on Home: a figure and a line, opening its page. */
export interface HomeTile { label: string; value: string; sub?: string; onPress?: () => void }
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};
function Tile({ tile, wide }: { tile: HomeTile; wide: boolean }) {
  return (
    <Pressable onPress={tile.onPress} disabled={!tile.onPress} accessibilityRole={tile.onPress ? 'button' : undefined}
      accessibilityLabel={`${tile.label}: ${tile.value}${tile.sub ? `, ${tile.sub}` : ''}`}
      style={{ flexBasis: wide ? 0 : '46%', flexGrow: 1, minWidth: 150, backgroundColor: T.card, borderRadius: 20, padding: 16, gap: 2 }}>
      <Text style={text.label}>{tile.label}</Text>
      <Text style={[text.h2, { color: T.green }]}>{tile.value}</Text>
      {tile.sub ? <Text style={text.small}>{tile.sub}</Text> : null}
    </Pressable>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <Card>
      <Text style={text.h2} accessibilityRole="header">{title}</Text>
      {note && <Text style={text.small}>{note}</Text>}
      <View style={{ gap: 10 }}>{children}</View>
    </Card>
  );
}

function JobRow({ job, records, onTick, onSnooze, onSkip, onDelete, onOpenArea, how, onHow }: {
  job: Job; records: Record<string, CatalogueRecord>; onTick: () => void; onSnooze: (how: SnoozeFor) => void; onSkip: () => void;
  onDelete?: () => void; onOpenArea?: () => void; how?: { key: string; title: string }; onHow?: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const first = job.plantIds[0] ? records[job.plantIds[0]] : undefined;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Pressable onPress={onTick} accessibilityRole="checkbox" accessibilityState={{ checked: false }} accessibilityLabel={`Done: ${job.title}`}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Circle size={26} color={T.green} />
        </Pressable>
        <Pressable onPress={() => setOpen(o => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {first ? (
            <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: hasArt(first.id, first.identity.variantOf) ? 'transparent' : `${first.identity.colour}22`, alignItems: 'center', justifyContent: 'center' }}>
              <PlantGlyph id={first.id} variantOf={first.identity.variantOf} size={hasArt(first.id, first.identity.variantOf) ? 28 : 18} color={first.identity.colour} />
            </View>
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={text.strong}>{job.title}</Text>
            <Text style={text.small}>
              {job.showOn !== job.date ? `Snoozed to ${short(job.showOn)}` : job.until && job.until > job.date ? `${dayMonth(job.date)} to ${dayMonth(job.until)}` : short(job.date)}
              {job.optional ? ' · optional' : ''}{job.skill === 'moderate' ? ' · takes some practice' : ''}{job.repeat ? ` · ${job.repeat}` : ''}
            </Text>
          </View>
        </Pressable>
      </View>
      {open && (
        <View style={{ marginLeft: 54, gap: 8 }}>
          {job.howTo.map((h, i) => (
            <Text key={i} style={text.body}>{h.plantId ? <Text style={text.strong}>{records[h.plantId]?.identity.names.au}: </Text> : null}{h.text}</Text>
          ))}
          {job.why ? <Text style={text.small}>Why: {job.why}</Text> : null}
          {how && onHow ? (
            <Pressable onPress={() => onHow(how.key)} accessibilityRole="link" accessibilityLabel={`How to: ${how.title}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 36 }}>
              <BookOpen size={16} color={T.green} />
              <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 20, color: T.green, textDecorationLine: 'underline' }}>How to: {how.title.toLowerCase()}</Text>
            </Pressable>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {(['tomorrow', '3 days', 'next week'] as SnoozeFor[]).map(how => (
              <Pressable key={how} onPress={() => onSnooze(how)} accessibilityRole="button" accessibilityLabel={`Snooze until ${how === '3 days' ? 'in 3 days' : how}`} style={[chip, { height: 36 }]}>
                <Clock size={14} color={T.ink} /><Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.ink }}>{how === '3 days' ? 'In 3 days' : how === 'tomorrow' ? 'Tomorrow' : 'Next week'}</Text>
              </Pressable>
            ))}
            {job.optional && (
              <Pressable onPress={onSkip} accessibilityRole="button" style={[chip, { height: 36 }]}><Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.ink }}>Skip</Text></Pressable>
            )}
            {onOpenArea && (
              <Pressable onPress={onOpenArea} accessibilityRole="button" style={[chip, { height: 36 }]}><Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.green }}>Open {job.areaName?.toLowerCase() ?? 'the bed'}</Text></Pressable>
            )}
            {onDelete && (
              <Pressable onPress={onDelete} accessibilityRole="button" style={[chip, { height: 36, backgroundColor: T.redSoft }]}>
                <Trash size={14} color={T.red} /><Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.red }}>Delete</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

function LaterRow({ job }: { job: Job }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Text style={[text.small, { width: 92 }]}>{short(job.showOn)}</Text>
      <Text style={[text.body, { flex: 1 }]}>{job.title}</Text>
    </View>
  );
}

function Ready({ ready, nameOf, records, areas, info, onLog, onHarvests, beginner }: {
  ready: ReadyToPick[]; nameOf: (id: string) => string; records: Record<string, CatalogueRecord>; areas: Area[];
  info?: (plantingId: string) => HarvestInfo; onLog?: (plantingId: string, grams: number) => string | null; onHarvests?: () => void; beginner: boolean;
}) {
  const areaName = (id: string) => { const a = areas.find(x => x.id === id); return a ? (a.name || '') : ''; };
  const multiArea = new Set(ready.map(r => r.areaId)).size > 1;
  return (
    <Card style={{ backgroundColor: T.goSoft }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Basket size={20} color={T.green} /><Text style={[text.h2, { flex: 1 }]}>Ready to pick</Text>
        {onHarvests && (
          <Pressable onPress={onHarvests} accessibilityRole="link" style={{ minHeight: 36, justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 20, color: T.green }}>Harvests</Text>
          </Pressable>
        )}
      </View>
      {ready.map(r => {
        const label = `${nameOf(r.plantId)}${multiArea && areaName(r.areaId) ? `, ${areaName(r.areaId)}` : ''}`;
        const i = info?.(r.plantingId);
        return (
          <View key={r.plantingId} style={{ gap: 6, paddingTop: 8, borderTopWidth: 1, borderColor: T.line20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <PlantGlyph id={r.plantId} variantOf={records[r.plantId]?.identity.variantOf} size={18} color={records[r.plantId]?.identity.colour ?? T.green} />
              <Text style={[text.strong, { flex: 1 }]}>{label}</Text>
              <Text style={text.small}>to {short(r.until)}</Text>
            </View>
            {i ? <Text style={text.small}>{harvestLine(i, beginner)}</Text> : null}
            {onLog ? <QuickLog label={label} onLog={g => onLog(r.plantingId, g)} /> : null}
          </View>
        );
      })}
    </Card>
  );
}

function AddJob({ areas, today, onAdd, onCancel }: {
  areas: Area[]; today: ISODate; onAdd: (j: { title: string; due: ISODate; areaId?: string; repeat?: 'weekly' | 'fortnightly' }) => void; onCancel: () => void;
}) {
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState<0 | 1 | 7>(0);
  const [areaId, setAreaId] = useState<string | undefined>();
  const [repeat, setRepeat] = useState<'weekly' | 'fortnightly' | undefined>();
  const due = new Date(Date.parse(`${today}T00:00:00Z`) + when * 86400000).toISOString().slice(0, 10);
  const ok = title.trim().length > 0;
  const pick = (label: string, on: boolean, set: () => void) => (
    <Pressable key={label} onPress={set} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[chip, { height: 36 }, on && { backgroundColor: T.green }]}>
      <Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: on ? T.white : T.ink }}>{label}</Text>
    </Pressable>
  );
  return (
    <Card>
      <Text style={text.h2}>A job of your own</Text>
      <TextInput value={title} onChangeText={setTitle} placeholder="Fix the tap" maxLength={120} accessibilityLabel="What to do"
        style={{ fontFamily: F.sans, fontSize: 16, color: T.ink, backgroundColor: T.tile, borderRadius: 12, padding: 12 }} placeholderTextColor={T.placeholder} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {pick('Today', when === 0, () => setWhen(0))}{pick('Tomorrow', when === 1, () => setWhen(1))}{pick('Next week', when === 7, () => setWhen(7))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {pick('Once', !repeat, () => setRepeat(undefined))}{pick('Every week', repeat === 'weekly', () => setRepeat('weekly'))}{pick('Every 2 weeks', repeat === 'fortnightly', () => setRepeat('fortnightly'))}
      </View>
      {areas.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {pick('Whole garden', !areaId, () => setAreaId(undefined))}
          {areas.map(a => pick(a.name || a.kind, areaId === a.id, () => setAreaId(a.id)))}
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable onPress={() => ok && onAdd({ title: title.trim(), due, areaId, repeat })} disabled={!ok} accessibilityRole="button" accessibilityState={{ disabled: !ok }}
          style={[chip, { height: 44, paddingHorizontal: 18, backgroundColor: ok ? T.green : T.hair2 }]}>
          <CalendarPlus size={18} color={T.white} /><Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.white }}>Add</Text>
        </Pressable>
        <Pressable onPress={onCancel} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 18 }]}>
          <Text style={{ fontFamily: F.medium, fontSize: 15, lineHeight: 20, color: T.ink }}>Cancel</Text>
        </Pressable>
      </View>
    </Card>
  );
}

function JournalBox({ notes, onAdd, onOpen }: { notes: JournalEntry[]; onAdd: (text: string) => void; onOpen: () => void }) {
  const [draft, setDraft] = useState('');
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <NotePencil size={20} color={T.ink} /><Text style={[text.h2, { flex: 1 }]}>Journal</Text>
        <Pressable onPress={onOpen} accessibilityRole="button"><Text style={{ fontFamily: F.medium, fontSize: 15, lineHeight: 20, color: T.green }}>All notes</Text></Pressable>
      </View>
      <TextInput value={draft} onChangeText={setDraft} placeholder="What did you notice today?" multiline maxLength={2000} accessibilityLabel="A note for today"
        style={{ minHeight: 64, fontFamily: F.sans, fontSize: 16, color: T.ink, backgroundColor: T.tile, borderRadius: 12, padding: 12, textAlignVertical: 'top' }} placeholderTextColor={T.placeholder} />
      {draft.trim().length > 0 && (
        <Pressable onPress={() => { onAdd(draft); setDraft(''); }} accessibilityRole="button" style={[chip, { height: 40, alignSelf: 'flex-start', backgroundColor: T.green }]}>
          <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.white }}>Save note</Text>
        </Pressable>
      )}
      {notes.slice(0, 3).map(n => (
        <View key={n.id} style={{ gap: 2 }}>
          <Text style={text.small}>{short(n.date)}{n.kind === 'problem' ? ' · problem' : ''}</Text>
          <Text style={text.body} numberOfLines={3}>{n.text}</Text>
        </View>
      ))}
    </Card>
  );
}
