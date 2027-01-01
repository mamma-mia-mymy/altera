import type { Goal, Habit } from '../store.ts';
import { addDays, dayKey, fromKey } from '../util.ts';
export const dueOn = (h: Habit, k: string) => !h.archived && h.days.includes(fromKey(k).getDay()) && k >= dayKey(new Date(h.createdAt));
/** Counts back over scheduled days. Today doesn't break a streak until it's over. */
export function streak(h: Habit, today = dayKey()) {
  let n = 0; let k = today; if (!h.log[k]) k = addDays(k, -1);
  for (let i = 0; i < 1000; i++, k = addDays(k, -1)) { if (!h.days.includes(fromKey(k).getDay())) continue; if (h.log[k]) n++; else break; }
  return n;
}
export function bestStreak(h: Habit) { let b = 0, n = 0; const ks = Object.keys(h.log).sort(); if (!ks.length) return 0; for (let k = ks[0]; k <= dayKey(); k = addDays(k, 1)) { if (!h.days.includes(fromKey(k).getDay())) continue; if (h.log[k]) b = Math.max(b, ++n); else n = 0; } return b; }
export const rate = (h: Habit, days = 28, today = dayKey()) => { let due = 0, done = 0; for (let i = 0; i < days; i++) { const k = addDays(today, -i); if (k < dayKey(new Date(h.createdAt))) break; if (h.days.includes(fromKey(k).getDay())) { due++; if (h.log[k]) done++; } } return due ? done / due : 0; };
/** Progress from a number if there is one, otherwise from milestones and steps, otherwise set by hand. */
export function progressOf(g: Goal) {
  if (g.goalValue) return Math.round(Math.min(1, Math.max(0, (g.value ?? 0) / g.goalValue)) * 100);
  const parts = [...g.milestones, ...g.actions]; if (parts.length) return Math.round((parts.filter((p) => p.done).length / parts.length) * 100);
  return g.progress;
}
/** Where progress would be if it moved evenly from start to target. */
export function expected(g: Goal, today = dayKey()) { if (!g.target) return null; const a = +fromKey(g.start), b = +fromKey(g.target); return b <= a ? 100 : Math.round(Math.min(1, Math.max(0, (+fromKey(today) - a) / (b - a))) * 100); }
