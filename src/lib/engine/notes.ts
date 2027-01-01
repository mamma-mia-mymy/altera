/**
 * Reads Posy's Notebook: what you've told Posy, and what that changes.
 * Everything here runs on the phone. Notes are never sent anywhere, with or without an AI service.
 */
import { AREAS, FAKE, LIMITS, ORDER, QUESTIONS, STARTERS, questionOf, type AffLine, type Area, type CategoryId, type Choice, type Question } from '../../content/index.ts';
import { getSettings, type Note } from '../store.ts';
import { dayKey, dayOf, daysBetween, hash, shuffle, rng } from '../util.ts';

export const noteOf = (id: string): Note | undefined => getSettings().notes[id];
export const picks = (id: string) => noteOf(id)?.picks ?? [];
export const has = (id: string, choice: string) => picks(id).includes(choice);
export const chosen = (q: Question): Choice[] => q.options.filter((o) => has(q.id, o.id));
export const count = () => QUESTIONS.filter((q) => noteOf(q.id)).length;
/** How an answer reads in a list. */
export const answerText = (q: Question, n = noteOf(q.id)) => (n ? [...q.options.filter((o) => n.picks.includes(o.id)).map((o) => o.text), n.own ?? ''].filter(Boolean).map((t, i) => (i && t !== n.own ? lower(t) : t)).join(', ') : '');

/* ---------- what never to say ---------- */
const plain = (t: string) => t.replace(/[‘’]/g, "'");
const cache: Record<string, RegExp[]> = {};
/** Own words typed under "off limits" or "feel fake" become whole-word filters. */
const words = (own = '') => (cache[own] ??= plain(own).split(/[,;\n]/).map((w) => w.trim()).filter((w) => w.length > 1).map((w) => new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu')));
export function allowed(text: string) { const t = plain(text); return !picks('off').some((k) => LIMITS[k]?.test(t)) && !words(noteOf('off')?.own).some((w) => w.test(t)); }
/** The allowed ones, or everything if nothing is left, so a screen is never empty. */
export const onlyAllowed = <T,>(list: readonly T[], text: (x: T) => string): readonly T[] => { const ok = list.filter((x) => allowed(text(x))); return ok.length ? ok : list; };
export function feelsFake(a: { text: string; tag?: string }) {
  const t = plain(a.text); return picks('fake').some((k) => (k === 'looks' && a.tag?.[0] === 'l') || (k === 'work' && a.tag?.[0] === 'e') || FAKE[k]?.test(t)) || words(noteOf('fake')?.own).some((w) => w.test(t));
}
/** How well a compliment matches the kind and the tone you asked for. */
export function suits(a: AffLine) { if (!a.tag) return 0; const k = picks('kind'), t = picks('tone'); return (k.length ? (k.includes(a.tag[0]) ? 4 : -1) : 0) + (t.length ? (t.includes(a.tag[1]) ? 2.5 : 0) : 0); }

/* ---------- lines that belong to you ---------- */
export interface Mine { key: string; q: Question; text: string; pack: string; clip: string }
export const packOfArea = (a: Area) => `you-${a}`;
const mineOf = (q: Question, o: Choice): Mine => ({ key: `${q.id}.${o.id}`, q, text: o.line!, pack: packOfArea(q.area), clip: `${q.id}.${o.id}` });
/** Every recorded line, yours or not, so that a saved line can find its recording. */
export const BANK = new Map(QUESTIONS.flatMap((q) => q.options.filter((o) => o.line).map((o) => [o.line!, mineOf(q, o)] as const)));
/** The recorded lines for the answers you tapped. */
export const myLines = (): Mine[] => QUESTIONS.flatMap((q) => chosen(q).filter((o) => o.line && allowed(o.line)).map((o) => mineOf(q, o)));
/** Your own words, turned into lines to read. */
export const ownLines = () => QUESTIONS.flatMap((q) => { const own = noteOf(q.id)?.own; const text = own && q.mine ? tidy(q.mine.replace('{a}', quote(own))) : ''; return text && allowed(text) ? [{ key: `${q.id}.own`, q, text }] : []; });
export const leads = (a: Area) => AREAS.find((x) => x.id === a)!.lead;

/* ---------- mentioning a note in a sentence ---------- */
const quote = (t: string) => `“${t.trim().replace(/^[“"]+|[”"]+$/g, '').replace(/[.]+$/, '')}”`;
/** Full stops and commas go inside the quotation marks. */
export const tidy = (t: string) => t.replace(/([^.!?…])”([.,])/g, '$1$2”').replace(/([.!?…])”\./g, '$1”');
const lower = (t: string) => (/^(I\b|I’|“)/.test(t) ? t : t[0].toLowerCase() + t.slice(1));
const phrases = (q: Question) => { const n = noteOf(q.id); return n ? [...chosen(q).map((o) => o.a ?? lower(o.text)), ...(n.own ? [quote(n.own)] : [])] : []; };
export const fill = (q: Question, template: string, salt: string) => { const p = phrases(q); return p.length ? tidy(template.replace('{a}', p[hash(salt + q.id) % p.length])) : ''; };
/** One thing you told Posy, as a phrase. Empty if there's no note yet. */
export const phrase = (id: string, salt = dayKey()) => { const q = questionOf(id); return q ? fill(q, '{a}', salt) : ''; };
/** What Posy does with a tapped answer when the topic comes up. */
export const tip = (id: string, salt = dayKey()) => { const o = questionOf(id); const c = o ? chosen(o).filter((x) => x.say) : []; return c.length ? c[hash(salt + id) % c.length].say! : ''; };

const notNow = (q: Question) => q.area === 'lover' && has('now', 'no');
/** A note worth bringing up today, leaving out anything mentioned lately. */
function bringUp(kind: 'm' | 'w', today: string, days: number, cat?: CategoryId) {
  const u = getSettings().usage; const text = (q: Question) => fill(q, (kind === 'm' ? q.say : q.write) ?? '', today);
  const open = QUESTIONS.filter((q) => (kind === 'm' ? q.say : q.write) && noteOf(q.id) && !notNow(q) && (!u[`${kind}:${q.id}`] || daysBetween(u[`${kind}:${q.id}`], today) >= days)).map((q) => ({ q, text: text(q) })).filter((x) => x.text && allowed(x.text));
  const near = open.filter((x) => cat && x.q.cats?.includes(cat)); const list = near.length ? near : open; if (!list.length) return null;
  const x = shuffle(list, rng(today + kind))[0]; return { text: x.text, use: `${kind}:${x.q.id}` };
}
export const mention = (today: string, cat?: CategoryId) => bringUp('m', today, 12, cat);
export const journalQuestion = (today: string, cat?: CategoryId) => bringUp('w', today, 21, cat);

/* ---------- what to ask next ---------- */
export const unanswered = (area?: Area): Question[] => {
  const s = getSettings(); const today = dayKey(); const open = ORDER.map((id) => questionOf(id)!).filter((q) => !s.notes[q.id] && (!area || q.area === area) && (area || !s.skips[q.id] || daysBetween(s.skips[q.id], today) >= 30));
  const told = (q: Question) => (q.covers && s.blueprint[q.covers]?.trim() ? 1 : 0); return [...open].sort((a, b) => told(a) - told(b)); // things already in your Life Blueprint can wait
};
export const starters = () => { const s = getSettings(); return STARTERS.filter((id) => !s.notes[id] && !s.skips[id]).map((id) => questionOf(id)!); };
/** Notes you haven't looked at for six weeks, oldest first. */
export const stale = (today = dayKey()) => QUESTIONS.filter((q) => noteOf(q.id)).map((q) => ({ q, age: daysBetween(dayOf(noteOf(q.id)!.ok ?? noteOf(q.id)!.at), today) })).filter((x) => x.age >= 42).sort((a, b) => b.age - a.age).map((x) => x.q);
export interface Next { q: Question; check?: boolean }
/** Today's one question, or nothing. Every few days it's "Is this still true?" instead. */
export function todaysQuestion(today = dayKey()): Next | null {
  const s = getSettings(); if (!s.askDaily || s.askedOn === today) return null; const open = unanswered(); const old = stale(today)[0];
  if (old && (!open.length || hash(today) % 3 === 0)) return { q: old, check: true }; return open[0] ? { q: open[0] } : null;
}
/** The first sentence of the matching Life Blueprint answer, short enough to be a note. */
export function fromBlueprint(q: Question) { const t = q.covers ? getSettings().blueprint[q.covers]?.trim().replace(/\s+/g, ' ') : ''; if (!t) return ''; const one = t.match(/^.{3,}?[.!?](?=\s|$)/)?.[0] ?? t; return (one.length > 110 ? one.slice(0, 108).replace(/\s+\S*$/, '') + '…' : one).replace(/\.$/, ''); }
