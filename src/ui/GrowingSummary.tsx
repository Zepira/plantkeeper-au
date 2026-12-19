import React, { useState } from 'react';
import { Text, View } from 'react-native';

import { PRIORITY, type Priority } from '../domain/answers';
import type { LeftWhy, Pin } from '../domain/choose';
import type { KeepWay } from '../domain/keeping';
import type { GrowingSummary as Summary } from '../domain/summary';
import { Chart } from './FeedFamily';
import { Button, Card, Chip, Page, Unverified } from './kit';
import { PRIORITY_WORD } from './questions';
import { Confirm } from './Loading';
import { T, text } from './theme';

/*
 * Your growing summary (ADR 0016, step 3): what this garden can give this family, worked out before anything is
 * planted, and the one button that plans it (step 4). The plan shown is a dry run; nothing is saved until "Plan it
 * for me".
 */

const kg = (v: number) => (v >= 10 ? Math.round(v).toString() : (Math.round(v * 10) / 10).toString());

type Choice = Summary['chosen']['choices'][number];
/** Why it's in the plan, in a few words (rule R36). */
function whyWords(c: Choice): string {
  const price = c.audPerKg ? 'about $' + Math.round(c.audPerKg) + ' a kg in a shop' : 'dear to buy';
  const why: Record<Choice['why'], string> = {
    herb: 'A little goes a long way, and it\'s ' + price + '.',
    dear: 'Dear to buy: ' + price + '.',
    quick: 'Quick: several crops a year from the same ground.',
    keeper: 'A keeper: one harvest lasts for weeks.',
    'eaten a lot': 'You eat a lot of it.',
    'good use': 'Good use of the ground for what you eat.',
  };
  return (c.pinned ? 'You asked for it. ' : '') + why[c.why] + (c.cheap && !c.pinned ? ' Cheap to buy, so it came after the rest.' : '');
}

const WEEKS_A_MONTH = 52 / 12;
/** A keeping time in words: weeks up to two months, months beyond. */
function span(w: [number, number]): string {
  const one = (n: number) => (n >= 9 ? Math.round(n / WEEKS_A_MONTH) + ' months' : n + (n === 1 ? ' week' : ' weeks'));
  if (one(w[0]) === one(w[1])) return one(w[1]);
  return w[0] >= 9 ? Math.round(w[0] / WEEKS_A_MONTH) + ' to ' + one(w[1]) : one(w[0]) + ' to ' + one(w[1]);
}
const HOW: Record<KeepWay['how'], (w: KeepWay) => string> = {
  ground: w => 'stands in the ground up to ' + span(w.weeks),
  shelf: w => (w.cureDays ? 'cure ' + w.cureDays + ' days, then ' : '') + 'a cool shelf, ' + span(w.weeks),
  fridge: w => 'the fridge, ' + span(w.weeks),
  dry: w => 'dry it, ' + span(w.weeks),
  freeze: w => 'freeze it' + (w.cookingOnly ? ' for cooking' : '') + ', ' + span(w.weeks),
  pickle: w => 'pickle it, ' + span(w.weeks),
  bottle: w => 'bottle it' + (w.cookingOnly ? ' for cooking' : '') + ', ' + span(w.weeks),
};
/** How it keeps here, least work first; ways the household hasn't said it uses are marked. */
function keepWords(ways: KeepWay[]): string {
  // No storage facts on the record: don't say it can't be kept (thyme dries well; we just haven't recorded it).
  if (!ways.length) return ' Best picked as you need it.';
  return ' Keeps: ' + ways.map(w => HOW[w.how](w) + (w.has ? '' : ' (you don\'t do this yet)')).join('; ') + '.';
}
const WHY: Record<Summary['chosen']['left'][number]['why'], string> = {
  'you said not this': 'You\'d rather buy these',
  'no room': 'No room this year',
  'needs a tree spot': 'Trees: add a fruit tree spot on the map',
  'needs the ground': 'Need a bed, not a pot',
  'not this climate': 'Don\'t grow in your climate',
  'not enough sun': 'Need more sun than your sunniest bed gets',
};

export function GrowingSummary(props: {
  /** Null while there's nothing to work it out from: no garden yet, or no climate. */
  summary: Summary | null;
  nameOf: (id: string) => string;
  /** "3 beds, about 8.6 m², for 4 people in 3178". */
  about: string;
  beginner: boolean;
  /** What the plan is chosen for, and changing it (the summary is worked out again). */
  priority: Priority; onPriority: (p: Priority) => void;
  onBack: () => void; backLabel?: string; onEat: () => void; onGarden: () => void;
  /** Put the plan in: the plants, how many, and the year's plantings. */
  /** Plan it for me; `fresh` replaces plants placed by hand too (never what's planted). */
  onPlan: (fresh?: boolean) => void;
  /** Set once the plan has been put in this visit: how many plantings, opening Grow, and taking it back. */
  planned?: { plantings: number; onGrow: () => void; onUndo: () => void };
  /** What the same garden could give if the household kept food every way it can; absent when they already do. */
  onKeepMore?: () => { vegShare: number; worthAud: number } | null;
  /** Their say: always grow a plant, never, or back to our choice (null). The summary is worked out again. */
  onPin: (plantId: string, pin: Pin | null) => void;
}) {
  const s = props.summary;
  const [asking, setAsking] = useState(false);
  // The what-if belongs to the plan it was worked out for: a changed plan (another goal, other answers) drops it.
  const [worked, setWorked] = useState<{ of: Summary | null; value: { vegShare: number; worthAud: number } | 'same' } | null>(null);
  const more = worked && worked.of === s ? worked.value : null;
  const setMore = (value: { vegShare: number; worthAud: number } | 'same') => setWorked({ of: s, value });
  if (!s) {
    return (
      <Page title="Your growing summary" onBack={props.onBack} backLabel={props.backLabel ?? 'Getting started'}>
        <Card>
          <Text style={text.h2} accessibilityRole="header">Add your garden first</Text>
          <Text style={text.body}>Once you've said what beds or pots you have, we can show what they could give your family through the year.</Text>
          <Button label="Add your garden" onPress={props.onGarden} />
        </Card>
      </Page>
    );
  }
  const pct = (x: number) => Math.round(x * 100);
  const worth = s.chosen.choices.reduce((n, c) => n + (c.aud ?? 0), 0);
  // A poor and a good year (R35): yields vary a lot, so the numbers are a range, not a promise (R37).
  const worthLow = s.chosen.choices.reduce((n, c) => n + (c.audLow ?? 0), 0);
  const worthHigh = s.chosen.choices.reduce((n, c) => n + (c.audHigh ?? 0), 0);
  const tens = (v: number) => Math.round(v / 10) * 10;
  const vegRange = pct(s.veg.low) !== pct(s.veg.high) ? ` (${pct(s.veg.low)} to ${pct(s.veg.high)}% in a poor or a good year)` : '';
  const audRange = tens(worthLow) !== tens(worthHigh) ? ` ($${tens(worthLow)} to $${tens(worthHigh)})` : '';
  const left = (Object.keys(WHY) as (keyof typeof WHY)[])
    .map(why => [why, s.chosen.left.filter(l => l.why === why).map(l => l.plantId)] as const).filter(([, ids]) => ids.length);
  // Left out for a reason they can overrule: room (something else goes instead), sun (they know their garden), or their own "not this".
  const OVERRULE: Partial<Record<LeftWhy, { label: (name: string) => string; pin: Pin | null }>> = {
    'no room': { label: n => `Grow ${n.toLowerCase()} anyway`, pin: 'always' },
    'not enough sun': { label: n => `Grow ${n.toLowerCase()} anyway`, pin: 'always' },
    'you said not this': { label: n => `Grow ${n.toLowerCase()} again`, pin: null },
  };
  const plan = () => (s.replaced || s.byHand ? setAsking(true) : props.onPlan());
  // Over the page, so it shows wherever the page is scrolled to.
  const confirm = asking ? (
    <Confirm title="Plan the year again?" go="Plan it" cancel="Keep my plan" onGo={() => { setAsking(false); props.onPlan(); }} onCancel={() => setAsking(false)}
      alt={s.byHand ? { label: 'Start completely fresh', onPress: () => { setAsking(false); props.onPlan(true); } } : undefined}>
      {`${s.replaced ? `This replaces the ${s.replaced} planting${s.replaced === 1 ? '' : 's'} that ${s.replaced === 1 ? 'is' : 'are'} only planned. ` : ''}Anything in the ground or ticked planted stays.${s.byHand ? ` So ${s.byHand === 1 ? 'does the 1 you placed by hand' : `do the ${s.byHand} you placed by hand`}, unless you start completely fresh.` : ''} You can undo it straight after.`}
    </Confirm>
  ) : null;
  // Kept as it is: what's in the ground or ticked, and what was placed by hand.
  const inGround = s.plantings.length - s.added - s.byHand;
  const kept = inGround > 0 && s.byHand ? 'around what\'s in the ground and what you placed by hand'
    : inGround > 0 ? 'around what\'s already in the ground' : s.byHand ? 'around what you placed by hand' : '';
  return (
    <Page title="Your growing summary" onBack={props.onBack} backLabel={props.backLabel ?? 'Getting started'} overlay={confirm}
      footer={props.planned ? <Button label="See it in Grow" onPress={props.planned.onGrow} /> : <Button label="Plan it for me" onPress={plan} disabled={!s.added} />}>
      {props.planned && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">Your year is planned</Text>
          <Text style={text.body}>{props.planned.plantings} plantings are in your garden as planned (not planted). Tick each one in Grow as it goes in.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <View style={{ flex: 1, minWidth: 160 }}><Button label="See it in Grow" onPress={props.planned.onGrow} /></View>
            <View style={{ flex: 1, minWidth: 160 }}><Button kind="quiet" label="Undo" onPress={props.planned.onUndo} /></View>
          </View>
        </Card>
      )}
      <Text style={text.serif} accessibilityRole="header">What your garden could give you</Text>
      <Text style={text.muted}>{props.about}. {props.planned ? 'This is your plan' : kept ? `This is the plan we'd make ${kept}` : 'Nothing is planted yet: this is the plan we\'d make'}{!props.planned && s.replaced ? ', in place of what\'s only planned' : ''}, and what it should give over the next twelve months.</Text>
      <Unverified note="yields and prices are drafts" />
      <View style={{ gap: 6 }}>
        <Text style={text.small}>What matters most when space is short?</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel="What matters most">
          {PRIORITY.map(p => <Chip key={p} label={PRIORITY_WORD[p][0]} on={props.priority === p} onPress={() => props.onPriority(p)} />)}
        </View>
        <Text style={text.small}>{PRIORITY_WORD[props.priority][1]}</Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Tile big={`About ${pct(props.beginner ? s.veg.low : s.veg.typical)}%`} small={`of the vegetables you eat${vegRange}`} />
        <Tile big={`${s.weeksPicking} weeks`} small={`with something to pick${s.weeksToFirstPick > 0 && s.weeksPicking + s.weeksToFirstPick >= 50 ? `: every week once the first crops are ready, after about ${s.weeksToFirstPick} ${s.weeksToFirstPick === 1 ? 'week' : 'weeks'}` : ''}`} />
        {worth > 0 && <Tile big={`About $${tens(worth)}`} small={`a year at shop prices${audRange}`} />}
        <Tile big={`About ${s.chosen.minutesAWeek < 10 ? 10 : Math.round(s.chosen.minutesAWeek / 5) * 5} min`} small="a week to look after it" />
        <Tile big={`${s.chosen.selected.length} ${s.chosen.selected.length === 1 ? 'kind' : 'kinds'}`} small={`in about ${kg(s.chosen.growM2)} m² of growing space`} />
      </View>

      {s.chosen.timeLimited && (
        <Text style={text.small}>The plan stops at what the time you have each week can look after: about {kg(s.chosen.busiestM2)} m² of your {kg(s.chosen.growM2)} m². Change the time in About us to plan more of it.</Text>
      )}
      <Card>
        <Text style={text.h2} accessibilityRole="header">Through the year</Text>
        <Text style={text.small}>Each bar is a week: what you'd eat from the garden, against what you eat in all. The gap is what you'd still buy.</Text>
        <Chart picture={s.picture} nameOf={props.nameOf} />
      </Card>

      <Card>
        <Text style={text.h2} accessibilityRole="header">What we'd grow, best use of the space first</Text>
        <Text style={text.small}>How many grow at a time; each is sown again as it finishes. Chosen for {props.priority === 'money' ? 'what it saves at the shops' : props.priority === 'food' ? 'how much food it gives' : 'what it saves and how much it gives'}, for the ground and the time it takes, and never more than you'd eat or keep.</Text>
        {s.chosen.choices.map(c => (
          <View key={c.plantId} style={{ gap: 2, paddingVertical: 6, borderTopWidth: 1, borderColor: T.hair }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Text style={[text.strong, { flex: 1 }]}>{props.nameOf(c.plantId)}</Text>
              <Text style={[text.body, { width: 104, textAlign: 'right' }]}>{c.count} {c.patch ? (c.count === 1 ? 'patch' : 'patches') : (c.count === 1 ? 'plant' : 'plants')}</Text>
              <Text style={[text.small, { width: 150, textAlign: 'right' }]}>
                {c.usefulKg > 0 ? `about ${kg(c.usefulKg)} kg a year` : 'no yield figure yet'}{c.aud ? `, $${c.aud}` : ''}
              </Text>
            </View>
            <Text style={text.small}>{whyWords(c)}{keepWords(s.keeps[c.plantId] ?? [])}</Text>
            {!props.planned && (
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                {c.pinned
                  ? <Chip label="Let us choose" on={false} onPress={() => props.onPin(c.plantId, null)} />
                  : <Chip label="Not this" on={false} onPress={() => props.onPin(c.plantId, 'never')} />}
              </View>
            )}
          </View>
        ))}
        {!s.chosen.choices.length && <Text style={text.muted}>Nothing you eat can go in this space right now.</Text>}
        {s.chosen.flowers.length > 0 && (
          <View style={{ gap: 2, paddingVertical: 6, borderTopWidth: 1, borderColor: T.hair }}>
            <Text style={text.strong}>And flowers for the bees</Text>
            <Text style={text.small}>
              {s.chosen.flowers.map(f => `${f.count} ${props.nameOf(f.plantId).toLowerCase()}`).join(' and ')}, in about {kg(s.chosen.flowers.reduce((n, f) => n + f.m2, 0))} m². They bring bees to the zucchini, pumpkins and beans, and the insects that eat aphids and caterpillars.
            </Text>
            {!props.planned && (
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 6, flexWrap: 'wrap' }}>
                {s.chosen.flowers.map(f => <Chip key={f.plantId} label={`No ${props.nameOf(f.plantId).toLowerCase()}`} on={false} onPress={() => props.onPin(f.plantId, 'never')} />)}
              </View>
            )}
          </View>
        )}
        {!props.planned && s.chosen.flowersOff.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <Text style={text.small}>Flowers you turned down:</Text>
            {s.chosen.flowersOff.map(id => <Chip key={id} label={`Bring back ${props.nameOf(id).toLowerCase()}`} on={false} onPress={() => props.onPin(id, null)} />)}
          </View>
        )}
      </Card>

      {s.noCoolSpot && s.noCoolSpot.shortKeepers.length > 0 && (
        <Text style={text.small}>
          You said you have nowhere cool to keep food, so {s.noCoolSpot.shortKeepers.map(id => props.nameOf(id).toLowerCase()).join(' and ')} will keep only a few weeks after picking, and the plan grows only what you'll eat in that time.
          {s.noCoolSpot.keepAnyway.length > 0 ? ` ${s.noCoolSpot.keepAnyway.map(props.nameOf).join(' and ')} keep for months in an ordinary room.` : ''}
        </Text>
      )}
      {left.length > 0 && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">Left out, and why</Text>
          {left.map(([why, ids]) => (
            <View key={why} style={{ gap: 4 }}>
              <Text style={text.strong}>{WHY[why]}</Text>
              {(props.planned || !OVERRULE[why]) && <Text style={text.body}>{ids.map(props.nameOf).join(', ')}.</Text>}
              {!props.planned && OVERRULE[why] && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {ids.map(id => <Chip key={id} label={OVERRULE[why]!.label(props.nameOf(id))} on={false} onPress={() => props.onPin(id, OVERRULE[why]!.pin)} />)}
                </View>
              )}
            </View>
          ))}
          {left.some(([why]) => why === 'not enough sun') && !props.planned && <Text style={text.small}>The sun map can be wrong: if you know a spot gets more sun than it shows, grow it anyway.</Text>}
          {props.priority === 'money' && <Text style={text.small}>Cheap, bulky foods (potatoes, onions, carrots, pumpkin) wait until everything dearer has its place: they cost little to buy and take a lot of ground. Choose "Grow the most food" above to bring them in.</Text>}
        </Card>
      )}

      {props.onKeepMore && (
        <Card>
          <Text style={text.h2} accessibilityRole="header">What if you kept more?</Text>
          <Text style={text.small}>A garden gives most of its food in a few months. How much of it you eat depends on what you can store, freeze, bottle or dry.</Text>
          {more === null && <Button kind="quiet" label="Work it out" onPress={() => { const r = props.onKeepMore!(); setMore(r && r.vegShare > (props.beginner ? s.veg.low : s.veg.typical) + 0.015 ? r : 'same'); }} />}
          {more === 'same' && <Text style={text.body}>Keeping more wouldn't change much for this garden: it's the space, not the storage, that limits it.</Text>}
          {more && more !== 'same' && (
            <>
              <Text style={text.body}>With a cool store, a spare fridge, a chest freezer and bottling or drying, this garden could cover <Text style={text.strong}>about {pct(more.vegShare)}%</Text> of your vegetables (now {pct(props.beginner ? s.veg.low : s.veg.typical)}%), worth about ${Math.round(more.worthAud / 10) * 10} a year.</Text>
              <Button kind="quiet" label="Change how we keep food" onPress={props.onEat} />
            </>
          )}
        </Card>
      )}
      {s.spareKg > 5 && <Text style={text.small}>About {kg(s.spareKg)} kg would be more than you'd eat or keep in a good year: some to share. Plans allow a little over for sowings that fail.</Text>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <View style={{ flex: 1, minWidth: 200 }}><Button kind="quiet" label="Change what we eat" onPress={props.onEat} /></View>
        <View style={{ flex: 1, minWidth: 200 }}><Button kind="quiet" label="Change the garden" onPress={props.onGarden} /></View>
      </View>
    </Page>
  );
}

function Tile({ big, small }: { big: string; small: string }) {
  return (
    <View style={{ flexGrow: 1, flexBasis: 150, backgroundColor: T.card, borderRadius: 20, padding: 16, gap: 2 }}>
      <Text style={text.h2}>{big}</Text>
      <Text style={text.small}>{small}</Text>
    </View>
  );
}
