import { all, get, put, setSettings, getSettings, type Goal } from '../store.ts';
import { dayKey, uid } from '../util.ts';
import { progressOf } from './habits.ts';

type Cheer = { title: string; text: string; goal?: string };
let cheerFn: (c: Cheer) => void = () => {};
export const onCheer = (f: (c: Cheer) => void) => { cheerFn = f; };
export const cheer = (c: Cheer) => cheerFn(c);

/** One place where goals are saved, so progress, history and celebrations always agree. */
export function saveGoal(g: Goal) {
  const old = get('goals', g.id); const progress = progressOf(g); const today = dayKey();
  const log = old && old.progress === progress && g.log.length ? g.log : [...g.log.filter((l) => l.date !== today), { date: today, progress }];
  const next: Goal = { ...g, progress, log };
  const newly = [...g.milestones].find((m) => m.done && !old?.milestones.find((o) => o.id === m.id)?.done);
  const done = progress >= 100 && g.status === 'active' && old?.status === 'active' && old.progress < 100;
  put('goals', next);
  const seen = getSettings().celebrated;
  if (done && !seen[g.id]) { setSettings({ celebrated: { ...seen, [g.id]: today } }); cheer({ title: 'You did it', text: g.name, goal: g.id }); }
  else if (newly && old && !seen[newly.id]) { setSettings({ celebrated: { ...seen, [newly.id]: today } }); put('wins', { id: uid(), date: today, text: newly.text, kind: 'milestone' }); cheer({ title: 'Milestone reached', text: newly.text }); }
  return next;
}
export const finishGoal = (g: Goal) => { put('goals', { ...g, status: 'done', doneAt: dayKey(), progress: 100, log: [...g.log.filter((l) => l.date !== dayKey()), { date: dayKey(), progress: 100 }] }); put('wins', { id: uid(), date: dayKey(), text: `Finished “${g.name}”`, kind: 'milestone' }); };
export const activeGoals = () => all('goals').filter((g) => g.status === 'active');
