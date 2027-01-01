import { FOCUSES, focusOf, WEEK_DEFAULT, type Focus } from '../../content/focus.ts';
import { GOAL_TO_CAT } from '../../content/index.ts';
import { all, get, getSettings, patch, put, setSettings, type DayPlan } from '../store.ts';
import { addDays, dayKey, dayOf, daysBetween, fromKey, hash, rng, shuffle } from '../util.ts';
import { compose } from './scenario.ts';
import { makeSet } from './affirm.ts';
import { dailyMessage } from './companion.ts';
import { allowed, journalQuestion } from './notes.ts';

/** Least recently used item, with the date breaking ties so a day always rebuilds the same way. */
function fresh(key: string, list: string[], seed: string, usage: Record<string, string>) {
  let best = 0, bv = -1;
  const ok = list.some(allowed); list.forEach((t, i) => { if (ok && !allowed(t)) return; const at = usage[`${key}:${i}`]; const v = (at ? Math.min(200, daysBetween(at, seed)) : 300) * 1000 + (hash(seed + key + i) % 1000); if (v > bv) { bv = v; best = i; } });
  usage[`${key}:${best}`] = seed; return list[best];
}

export const focusFor = (date: string): Focus => focusOf(get('days', date)?.focus ?? getSettings().weekdayFocus[fromKey(date).getDay()] ?? WEEK_DEFAULT[fromKey(date).getDay()]);

function goalActions(focus: Focus, seed: string) {
  const r = rng(seed + 'goals'); const today = dayKey();
  const open = all('goals').filter((g) => g.status === 'active').map((g) => {
    const next = g.actions.find((a) => !a.done) ?? g.milestones.find((m) => !m.done);
    const left = g.target ? daysBetween(today, g.target) : 200;
    return next ? { id: next.id, text: next.text, goal: g.id, v: (GOAL_TO_CAT[g.category] === focus.cat ? 60 : 0) + (left < 0 ? 40 : Math.max(0, 45 - left)) + r() * 15 } : null;
  }).filter((x) => x !== null).sort((a, b) => b.v - a.v);
  return open.slice(0, 2).map(({ id, text, goal }) => ({ id, text, goal }));
}

/** The day's spoken-to-you lines. Rebuilt when your notes change. */
export const dayAffs = (date: string, focus: Focus, remember = true) => makeSet({ cat: focus.cat, style: getSettings().affStyle, count: 8, seed: date + focus.id, remember }).map(({ id, text, cat }) => ({ id, text, cat }));
/** Every other day, the journal question is about something you told Posy. */
function question(date: string, focus: Focus, usage: Record<string, string>) {
  const mine = hash(date) % 2 === 0 ? journalQuestion(date, focus.cat) : null; if (!mine) return fresh(`qu-${focus.id}`, focus.questions, date, usage);
  usage[mine.use] = date; return mine.text;
}
/** New wording for a day that touches something you've just put off limits, or quotes a note that's gone. */
export function freshTexts(plan: DayPlan, focus: Focus, drop: { message?: boolean; question?: boolean } = {}): Partial<DayPlan> {
  const usage = { ...getSettings().usage }; const s = plan.id; const keep = (k: 'identity' | 'shift' | 'challenge' | 'question' | 'habit', key: string, list: string[]) => (allowed(plan[k]) && !(k === 'question' && drop.question) ? plan[k] : fresh(`${key}-${focus.id}`, list, s, usage));
  const next = { identity: keep('identity', 'id', focus.identity), shift: keep('shift', 'sh', focus.shift), challenge: keep('challenge', 'ch', focus.challenges), question: keep('question', 'qu', focus.questions), habit: keep('habit', 'ha', focus.habits) };
  setSettings({ usage }); return { ...next, message: allowed(plan.message) && !drop.message ? plan.message : dailyMessage({ ...plan, ...next }, focus) };
}

export function buildDay(date = dayKey(), force?: string): DayPlan {
  const old = get('days', date);
  if (old && !force) return old;
  const focus = force ? focusOf(force) : focusFor(date); const s = getSettings(); const seed = date;
  const usage = { ...s.usage };
  const identity = fresh(`id-${focus.id}`, focus.identity, seed, usage), shift = fresh(`sh-${focus.id}`, focus.shift, seed, usage), challenge = fresh(`ch-${focus.id}`, focus.challenges, seed, usage), ask = question(date, focus, usage), habit = fresh(`ha-${focus.id}`, focus.habits, seed, usage);
  const actions: DayPlan['actions'] = goalActions(focus, seed);
  while (actions.length < 3) { const t = fresh(`ac-${focus.id}`, focus.actions, seed, usage); if (!actions.some((a) => a.text === t)) actions.push({ id: `${date}-${actions.length}`, text: t }); }
  actions.push(...(old?.actions.filter((a) => a.added && !actions.some((b) => b.text === a.text)) ?? [])); // what you added yourself stays when the focus changes
  setSettings({ usage });
  const morning = compose({ cat: focus.cat, length: s.length === 'sleep' ? 'medium' : s.length, intensity: s.intensity, part: 'morning', seed: seed + focus.id + 'am', id: `day-${date}` });
  put('sessions', morning);
  const evening = compose({ cat: focus.evening, length: 'medium', mood: 'relaxing', intensity: 'deep', part: 'evening', seed: seed + focus.id + 'pm', id: `eve-${date}` });
  put('sessions', evening);
  const affs = dayAffs(date, focus);
  const plan: DayPlan = { id: date, focus: focus.id, identity, shift, challenge, question: ask, habit, actions, affs, sessionId: morning.id, eveningId: evening.id, message: '', routine: old?.routine ?? {} };
  plan.message = dailyMessage(plan, focus);
  put('days', plan); tidy(); return plan;
}

/** Old daily sessions that were never kept or played are cleared after two weeks. */
function tidy() { const cut = addDays(dayKey(), -14); for (const x of all('sessions')) if (x.source === 'library' && !x.kept && !x.fav && !x.plays && dayOf(x.createdAt) < cut) import('../store.ts').then((m) => m.del('sessions', x.id)); }

export function toggleAction(plan: DayPlan, id: string) {
  const a = plan.actions.find((x) => x.id === id); if (!a) return; const done = !a.done;
  patch('days', plan.id, { actions: plan.actions.map((x) => (x.id === id ? { ...x, done } : x)) });
  if (a.goal) { const g = get('goals', a.goal); if (g) { const f = (m: any) => (m.id === id ? { ...m, done: done ? dayKey() : undefined } : m); import('./goals.ts').then((m) => m.saveGoal({ ...g, actions: g.actions.map(f), milestones: g.milestones.map(f) })); } }
}
export const otherFocuses = (id: string) => shuffle(FOCUSES.filter((f) => f.id !== id), rng(id));
