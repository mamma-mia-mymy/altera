/** Talks to your own private service (see server/). Used only when you've switched it on. No API key ever reaches this app. */
import { all, getSettings } from './store.ts';
import { CATEGORIES, type CategoryId } from '../content/index.ts';
import type { Segment } from './store.ts';
import { facts } from './engine/companion.ts';
import { focusFor } from './engine/daily.ts';
import { dayKey } from './util.ts';

export const aiReady = () => { const s = getSettings(); return s.aiOn && !!s.aiUrl && !!s.aiKey && navigator.onLine; };
async function call(path: string, body: unknown, ms = 90000): Promise<Response> {
  const s = getSettings(); const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(s.aiUrl.replace(/\/+$/, '') + path, { method: 'POST', signal: c.signal, headers: { 'content-type': 'application/json', authorization: `Bearer ${s.aiKey}` }, body: JSON.stringify(body) });
    if (!r.ok) { const e = await r.json().catch(() => null); throw new Error(e?.error ?? (r.status === 401 ? 'The passphrase doesn’t match the one on your service.' : 'Your AI service had a problem. The on-device version still works.')); }
    return r;
  } catch (e: any) { if (e?.name === 'AbortError') throw new Error('Your AI service took too long to answer.'); if (e instanceof TypeError) throw new Error('Couldn’t reach your AI service. Check the address and your connection.'); throw e; } finally { clearTimeout(t); }
}
/** Only what helps: goal names and progress, habit names, and today's theme. Journal text is never sent. */
const context = () => { const f = facts(); return { today: dayKey(), focus: focusFor(dayKey()).name, identity: getSettings().identity.slice(0, 600), goals: f.goals.slice(0, 8).map((g) => ({ name: g.name, category: g.category, progress: g.progress, target: g.target })), habits: f.habits.slice(0, 8).map((h) => ({ name: h.name, keptYesterday: !!h.log[f.y] })), bestStreak: f.best?.n ?? 0 }; };

export async function aiPing() { await call('/ping', {}, 15000); }
export async function aiScene(o: { cat: CategoryId; mood: string; minutes: number; intensity: string; wish: string }): Promise<{ title: string; passages: string[]; step: string }> {
  const recent = all('sessions').filter((s) => s.source === 'ai').slice(-12).map((s) => s.title); const c = CATEGORIES.find((x) => x.id === o.cat)!;
  const d = await (await call('/scene', { ...o, category: c.name, recent, context: context() })).json();
  if (typeof d?.title !== 'string' || !Array.isArray(d.passages) || d.passages.length < 3 || d.passages.some((p: unknown) => typeof p !== 'string')) throw new Error('The new scene came back incomplete. Try again.'); return { title: d.title, passages: d.passages, step: String(d.step ?? '') };
}
export async function aiAffirmations(o: { cat: string; style: string; challenge: string; count: number }): Promise<string[]> { const d = await (await call('/affirmations', { ...o, context: context() })).json(); const l = (d?.lines ?? []).filter((x: unknown): x is string => typeof x === 'string' && !/^i am\b/i.test(x)); if (l.length < 3) throw new Error('The new lines came back incomplete. Try again.'); return l; }
export async function aiChat(history: { from: 'me' | 'posy'; text: string }[], name: string): Promise<string> { const d = await (await call('/chat', { messages: history.slice(-16), companion: getSettings().companion, name, context: context() }, 60000)).json(); if (typeof d?.text !== 'string' || !d.text) throw new Error('No reply came back.'); return d.text; }
export async function cloudVoice(text: string, voice: string): Promise<ArrayBuffer> { return (await call('/voice', { text, voice }, 60000)).arrayBuffer(); }
export const paragraphs = (p: string[]) => p.join('\n\n'); export type { Segment };
