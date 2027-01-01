/** If-then plans: what might stop you, and what you'll do if it does. Kept with the goal or the day, on this phone. */
import { ANY, ANYTHING, FITS, HURDLES, type CategoryId, type Hurdle } from '../../content/index.ts';
import { get, patch, type DayPlan, type Plan } from '../store.ts';
import { uid } from '../util.ts';
import { buildDay } from './daily.ts';
import { allowed, has, onlyAllowed } from './notes.ts';

/** Five likely obstacles. A goal lasts weeks, a step is for today, so the lists differ a little. */
export function hurdlesFor(cat: CategoryId, goal: boolean): Hurdle[] {
  const list = [...new Set([...FITS[cat], ...ANY])].map((id) => HURDLES.find((h) => h.id === id)!).filter((h) => (goal || !h.long) && !(h.id === 'missed' && has('off', 'missed')) && allowed(h.block));
  return list.slice(0, 5);
}
export const answersTo = (block: string) => onlyAllowed(HURDLES.find((h) => h.block === block)?.then ?? ANYTHING, (t) => t);

const trim = (t: string) => t.trim().replace(/\s+/g, ' ').replace(/[.,;]+$/, '');
/** People often type the "if" or the "then I'll" themselves, and the screen already says it. */
export const cleanBlock = (t: string) => trim(t).replace(/^if\s+/i, '');
export const cleanThen = (t: string) => trim(t).replace(/^(then\s+)?(i[’']ll|i will|i[’']m going to)\s+/i, '').replace(/^then\s+/i, '');
export const planText = (p: Plan) => `If ${p.block}, I’ll ${p.then}.`;
export const planOf = (a: DayPlan['actions'][number]): Plan | undefined => a.plan ?? (a.goal ? get('goals', a.goal)?.plan : undefined);

/** Puts a session's real-life step on today's list once, with its plan if there is one. */
export function addStep(text: string, plan?: Plan, cat?: CategoryId) {
  const d = buildDay(); const old = d.actions; const same = old.find((a) => a.text === text);
  patch('days', d.id, { actions: same ? old.map((a) => (a === same ? { ...a, ...(plan && { plan }) } : a)) : [...old, { id: uid(), text, added: true, ...(cat && { cat }), ...(plan && { plan }) }] });
  return () => patch('days', d.id, { actions: (get('days', d.id)?.actions ?? old).filter((a) => same || a.text !== text) });
}
export const setStepPlan = (id: string, plan?: Plan) => { const d = buildDay(); patch('days', d.id, { actions: d.actions.map((a) => (a.id === id ? { ...a, plan } : a)) }); };
