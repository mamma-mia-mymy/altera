import { AFFIRMATIONS, SHARED, GOAL_TO_CAT, catOf, type CategoryId, type AffStyle } from '../../content/index.ts';
import { all, getSettings, setSettings, type Segment, type Session } from '../store.ts';
import { dayKey, daysBetween, rng, shuffle, uid, plural, addDays } from '../util.ts';
import { streak } from './habits.ts';

export interface Line { id: string; text: string; cat: CategoryId; style: AffStyle | 'evidence' | 'custom' }

/** Statements built only from things you have actually done. If there's no evidence yet, there are no lines. */
export function evidence(): Line[] {
  const out: Line[] = []; const add = (text: string, cat: CategoryId, k: string) => out.push({ id: `ev-${k}`, text, cat, style: 'evidence' });
  const week = addDays(dayKey(), -6);
  for (const h of all('habits')) {
    const n = Object.keys(h.log).length; const s = streak(h); const w = Object.keys(h.log).filter((d) => d >= week).length;
    if (s >= 3) add(`You’ve kept “${h.name}” going for ${s} days in a row. That isn’t luck. That’s who you are on ordinary days.`, 'health', h.id + 's');
    else if (w >= 2) add(`You did “${h.name}” ${w} times this week, including at least one day when you didn’t feel like it.`, 'health', h.id + 'w');
    if (n >= 15) add(`“${h.name}” used to be a plan. You’ve done it ${n} times now, so it’s simply something you do.`, 'confidence', h.id + 'n');
  }
  for (const g of all('goals')) {
    const c = GOAL_TO_CAT[g.category] ?? 'confidence'; const done = g.milestones.filter((m) => m.done).length + g.actions.filter((a) => a.done).length;
    if (g.status === 'done') add(`You finished “${g.name}.” You said you would, and then you did, and nobody can take that back.`, c, g.id + 'd');
    else if (g.progress >= 10) add(`You’re ${g.progress}% of the way through “${g.name}.” There was a day when it was only a sentence in your head.`, c, g.id + 'p');
    if (done >= 2) add(`You’ve already ticked off ${plural(done, 'step')} on “${g.name},” one at a time, mostly without telling anyone.`, c, g.id + 'm');
  }
  all('wins').slice(-8).forEach((w) => add(w.kind === 'compliment' ? `Somebody told you, “${w.text.replace(/[.”"]+$/, '')}.” They meant it, and you’re allowed to keep it.` : `Remember this one? “${w.text.replace(/[.”"]+$/, '')}.” You did that.`, 'confidence', w.id));
  const entries = all('journal').length; if (entries >= 3) add(`You’ve written ${plural(entries, 'journal entry', 'journal entries')}. You’re somebody who pays attention to their own life.`, 'spirit', 'j' + entries);
  const plays = all('sessions').reduce((n, s) => n + s.plays, 0); if (plays >= 5) add(`You’ve sat down and listened ${plays} times. You keep choosing this, even on the busy days.`, 'dreamlife', 'l' + plays);
  return out;
}

export function makeSet(o: { cat?: CategoryId | 'mix'; style: AffStyle | 'evidence' | 'mix'; count?: number; seed?: string; remember?: boolean }): Line[] {
  const r = rng(o.seed ?? uid()); const n = o.count ?? 12; const usage = getSettings().usage; const today = dayKey();
  if (o.style === 'evidence') return shuffle(evidence(), r).slice(0, n);
  const goalCats = new Set(all('goals').filter((g) => g.status === 'active').map((g) => GOAL_TO_CAT[g.category]));
  const near = o.cat && o.cat !== 'mix' ? catOf(o.cat).near : [];
  const pool = AFFIRMATIONS.map((a) => {
    const at = usage[`a:${a.id}`]; const age = at ? daysBetween(at, today) : 99;
    let v = r() * 3 + (age > 20 ? 4 : age > 7 ? 2 : -3);
    if (o.cat && o.cat !== 'mix') v += a.cat === o.cat ? 20 : near.includes(a.cat) ? 2 : -30; else v += goalCats.has(a.cat) ? 2 : 0;
    if (o.style !== 'mix') v += a.style === o.style ? 9 : 0;
    return { a, v };
  }).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const out: Line[] = pool.slice(0, n).map((x) => x.a);
  if (o.style === 'mix' || o.style === 'compliment') { const ev = evidence().filter((e) => !o.cat || o.cat === 'mix' || e.cat === o.cat); if (ev.length && out.length >= n) out[out.length - 1] = shuffle(ev, r)[0]; }
  if (o.remember !== false) { queueMicrotask(() => { const u = { ...getSettings().usage }; for (const l of out) u[`a:${l.id}`] = today; setSettings({ usage: u }); }); } // afterwards, because this also runs while a screen is being drawn
  return shuffle(out, r);
}

/** A long spoken script: settle, lines grouped with pauses, close. */
export function toSession(title: string, lines: { id?: string; text: string; cat: CategoryId; style?: string }[], repeat = 1): Session {
  const bank = new Map(AFFIRMATIONS.map((a) => [a.text, a])); const id = uid(); const segments: Segment[] = [];
  const intro = SHARED['intro-confidence'][1];
  const studio = lines.every((l) => bank.has(l.text));
  if (studio) segments.push({ pack: '_shared', clip: 'intro-confidence.0.1', text: intro, kind: 'intro', gap: 2 });
  lines.forEach((l, i) => { const b = bank.get(l.text); segments.push(b ? { pack: `aff-${b.cat}`, clip: b.id, text: l.text, kind: 'beat', gap: 2.4 } : { pack: `gen-${id}`, clip: `${id}.${i}.0`, text: l.text, kind: 'beat', gap: 2.4 }); });
  if (studio) segments.push({ pack: '_shared', clip: 'outro-confidence.0.1', text: SHARED['outro-confidence'][1], kind: 'outro', gap: 1 });
  const cat = lines[0]?.cat ?? 'confidence';
  return { id, createdAt: new Date().toISOString(), title, cat, cats: [...new Set(lines.map((l) => l.cat))], mood: 'confidence', intensity: 'light', length: 'affirmations', scenes: [], segments, step: 'Say your favourite one aloud, once, looking at yourself.', source: 'affirmations', plays: 0, kept: true, repeatLines: repeat };
}
