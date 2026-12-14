import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { BookOpen, CaretRight, CheckCircle, Circle, Wrench } from 'phosphor-react-native';

import { toEnginePlant } from '../domain/catalogue';
import { type Block, type LearnDoc, course, howTos, inline, progress } from '../domain/learn';
import type { PlantRecord } from '../domain/schema';
import type { Tip } from '../domain/tips';
import { HowToDiagram } from './Diagrams';
import { PlantTile } from './icons';
import { Button, Card, Columns, Page, Unverified } from './kit';
import type { SourceInfo } from './PlantDetail';
import { F, T, text } from './theme';

/*
 * Learn (M4, PLAN §7): the beginner course with progress, the job how-tos (each Today job links to its one), crop
 * guides for every plant in the catalogue (the plant's own page), and the beginner tips. Lessons and how-tos are drafts
 * until a person checks them, and say so.
 */

/** A doc's key in the app: course/<id> or how/<id> (a lesson and a how-to can share an id). */
export const docKey = (d: Pick<LearnDoc, 'type' | 'id'>) => `${d.type === 'lesson' ? 'course' : 'how'}/${d.id}`;

export function LearnHome(props: {
  docs: LearnDoc[]; learned: string[]; records: PlantRecord[]; tips: Tip[];
  onDoc: (key: string) => void; onPlant: (id: string) => void;
}) {
  const lessons = course(props.docs);
  const hows = howTos(props.docs);
  const p = progress(props.docs, props.learned);
  const read = new Set(props.learned);
  const [find, setFind] = useState('');
  const plants = useMemo(() => {
    const q = find.trim().toLowerCase();
    return props.records
      .filter(r => !q || [r.identity.names.au, ...r.identity.names.aliases].some(n => n.toLowerCase().includes(q)))
      .sort((a, b) => a.identity.names.au.localeCompare(b.identity.names.au));
  }, [props.records, find]);
  return (
    <Page title="Learn" wide>
      <Columns main={<>
      <Card>
        <Text style={text.h2} accessibilityRole="header">Beginner course</Text>
        <Text style={text.muted}>{p.done === p.total ? `All ${p.total} lessons read. Come back to any of them.` : `${p.done} of ${p.total} lessons read. A few minutes each.`}</Text>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: T.tile, overflow: 'hidden' }} accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: p.total, now: p.done }}>
          <View style={{ width: `${p.total ? (p.done / p.total) * 100 : 0}%`, height: 6, backgroundColor: T.green }} />
        </View>
        {p.next && <Button label={p.done ? `Next: ${p.next.title}` : 'Start the course'} onPress={() => props.onDoc(docKey(p.next!))} />}
        <View>
          {lessons.map((l, i) => (
            <Row key={l.id} onPress={() => props.onDoc(docKey(l))} label={`${i + 1}. ${l.title}`} sub={`${l.summary} · ${l.minutes} min`}
              icon={read.has(l.id) ? <CheckCircle size={22} color={T.green} weight="fill" /> : <Circle size={22} color={T.hair2} />}
              a11y={`Lesson ${i + 1}: ${l.title}${read.has(l.id) ? ', read' : ''}`} />
          ))}
        </View>
      </Card>

      <Card>
        <Text style={text.h2} accessibilityRole="header">How to</Text>
        <Text style={text.muted}>The jobs on Today, step by step. Each job links to its how-to.</Text>
        <View>
          {hows.map(h => (
            <Row key={h.id} onPress={() => props.onDoc(docKey(h))} label={h.title} sub={h.summary} icon={<Wrench size={20} color={T.ink2} />} />
          ))}
        </View>
      </Card>

      </>} side={<>
      <Card>
        <Text style={text.h2} accessibilityRole="header">Crop guides</Text>
        <Text style={text.muted}>When to plant where you live, how to start it, care, harvest and what goes well with it.</Text>
        <TextInput value={find} onChangeText={setFind} placeholder="Find a plant" accessibilityLabel="Find a plant" placeholderTextColor={T.placeholder}
          style={{ fontFamily: F.sans, fontSize: 16, color: T.ink, backgroundColor: T.tile, borderRadius: 12, padding: 12 }} />
        <View>
          {plants.map(r => (
            <Row key={r.id} onPress={() => props.onPlant(r.id)} label={r.identity.names.au}
              sub={`${r.identity.kind} · beginner score ${r.beginner.score}/5`} icon={<PlantTile plant={toEnginePlant(r)} size={32} />} />
          ))}
          {!plants.length && <Text style={text.small}>No plant matches “{find.trim()}”.</Text>}
        </View>
      </Card>

      {props.tips.length > 0 && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">Tips</Text>
          {props.tips.map(t => (
            <View key={t.id} style={{ gap: 2 }}>
              <Text style={text.strong}>{t.title}</Text>
              <Text style={text.body}>{t.body}</Text>
            </View>
          ))}
        </Card>
      )}
      </>} />
    </Page>
  );
}

function Row({ label, sub, icon, onPress, a11y }: { label: string; sub?: string; icon: React.ReactNode; onPress: () => void; a11y?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y ?? label}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderColor: T.hair }}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={text.strong}>{label}</Text>
        {sub ? <Text style={text.small}>{sub}</Text> : null}
      </View>
      <CaretRight size={16} color={T.ink2} />
    </Pressable>
  );
}

function Rich({ s, style }: { s: string; style: object }) {
  return <Text style={style}>{inline(s).map((p, i) => (p.bold ? <Text key={i} style={text.strong}>{p.text}</Text> : p.text))}</Text>;
}

export function Body({ blocks }: { blocks: Block[] }) {
  return (
    <View style={{ gap: 12 }}>
      {blocks.map((b, i) => {
        if (b.t === 'p') return <Rich key={i} s={b.text} style={text.body} />;
        if (b.t === 'h') return <Text key={i} style={[text.h2, { marginTop: 6 }]} accessibilityRole="header">{b.text}</Text>;
        return (
          <View key={i} style={{ gap: 6 }}>
            {b.items.map((item, k) => (
              <View key={k} style={{ flexDirection: 'row', gap: 8 }}>
                <Text style={[text.body, { width: 20, color: T.ink2 }]}>{b.t === 'ol' ? `${k + 1}.` : '•'}</Text>
                <View style={{ flex: 1 }}><Rich s={item} style={text.body} /></View>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

export function LearnDocView(props: {
  doc: LearnDoc; read: boolean; next?: LearnDoc; sources: SourceInfo[];
  setRead: (on: boolean) => void; onDoc: (key: string) => void; onBack: () => void; backLabel?: string;
}) {
  const d = props.doc;
  const lesson = d.type === 'lesson';
  const srcs = d.sources.map(id => props.sources.find(s => s.id === id) ?? { id, title: id });
  const { width } = useWindowDimensions();
  return (
    <Page title={d.title} onBack={props.onBack} backLabel={props.backLabel ?? 'Learn'}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {lesson ? <BookOpen size={18} color={T.green} /> : <Wrench size={18} color={T.green} />}
          <Text style={[text.small, { color: T.green }]}>{lesson ? `Lesson ${d.order} · ${d.minutes} min` : `How to · ${d.minutes} min`}</Text>
        </View>
        <Text style={text.serif}>{d.title}</Text>
        <Text style={text.muted}>{d.summary}</Text>
        {!d.verified && <Unverified note="a draft, not yet checked by a person" />}
        {d.diagram ? <HowToDiagram kind={d.diagram} width={Math.min(width - 72, 620)} /> : null}
        <Body blocks={d.body} />
      </Card>
      {lesson && (
        <Card>
          {props.read ? (
            <>
              <Text style={text.body}>You've read this one.</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {props.next && <Button label={`Next: ${props.next.title}`} onPress={() => props.onDoc(docKey(props.next!))} />}
                <Button kind="quiet" label="Mark as not read" onPress={() => props.setRead(false)} />
              </View>
            </>
          ) : (
            <Button label={props.next ? 'Done, next lesson' : 'Done: finish the course'}
              onPress={() => { props.setRead(true); if (props.next) props.onDoc(docKey(props.next)); }} />
          )}
        </Card>
      )}
      <Card>
        <Text style={text.h2} accessibilityRole="header">Where this comes from</Text>
        <Text style={text.small}>
          {srcs.length ? 'Written in our own words from these sources.' : 'Written from general gardening knowledge, in our own words.'}
          {d.verified ? ` Checked by ${d.verifiedBy} on ${d.verifiedOn}.` : ' Not yet checked by a person.'}
        </Text>
        {srcs.map(s => <Text key={s.id} style={text.small}>• {s.title}{'publisher' in s && s.publisher ? `, ${s.publisher}` : ''}</Text>)}
      </Card>
    </Page>
  );
}
