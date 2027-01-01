/** Changes to Posy's Notebook. Each change is passed on to today's sessions and affirmations straight away. */
import { all, del, get, getSettings, patch, put, setSettings, type Note } from '../store.ts';
import { focusOf } from '../../content/focus.ts';
import { questionOf } from '../../content/index.ts';
import { dayKey } from '../util.ts';
import { keepReady } from '../audio/voices.ts';
import { playerState } from '../audio/player.ts';
import { allowed } from './notes.ts';
import { weave } from './scenario.ts';
import { dayAffs, freshTexts } from './daily.ts';

/** `gone` lists the notes that were changed or removed, so nothing keeps quoting the old answer. */
const save = (notes: Record<string, Note>, gone: string[] = [], skips = getSettings().skips) => { setSettings({ notes, skips }); spread(gone); };
export function answer(id: string, picks: string[], own?: string) {
  const s = getSettings(); const o = own?.trim(); if (!picks.length && !o) return forget(id);
  const { [id]: _, ...skips } = s.skips; if (!s.notes[id]) setSettings({ askedOn: dayKey() }); save({ ...s.notes, [id]: { picks, ...(o && { own: o }), at: new Date().toISOString() } }, s.notes[id] ? [id] : [], skips);
}
export function restore(id: string, n: Note) { save({ ...getSettings().notes, [id]: n }); }
export function forget(id: string) { const { [id]: _, ...rest } = getSettings().notes; save(rest, [id]); }
export function forgetAll() { const old = Object.keys(getSettings().notes); setSettings({ askedOn: undefined }); save({}, old, {}); for (const m of all('chat')) if (m.note) del('chat', m.id); }
export function confirmNote(id: string) { const s = getSettings(); const n = s.notes[id]; if (n) setSettings({ askedOn: dayKey(), notes: { ...s.notes, [id]: { ...n, ok: new Date().toISOString() } } }); }
/** Skipped questions come back after a month. */
export const skip = (id: string) => setSettings({ askedOn: dayKey(), skips: { ...getSettings().skips, [id]: dayKey() } });
export const notToday = () => setSettings({ askedOn: dayKey() });

/** Today's unplayed sessions get your lines. Older ones only lose lines that no longer fit. */
function spread(gone: string[]) {
  const day = get('days', dayKey()); const now = playerState().session?.id; const todays = day ? [day.sessionId, day.eveningId] : [];
  for (const s of all('sessions')) { if (s.source !== 'library' || s.id === now) continue; const n = weave(s, todays.includes(s.id) && !s.plays && !s.position); if (n !== s) put('sessions', n); }
  if (!day) return;
  const focus = focusOf(day.focus); const quoted = (kind: 'm' | 'w') => gone.some((id) => getSettings().usage[`${kind}:${id}`] === day.id);
  const drop = { message: quoted('m') || (gone.includes('earn') && !!questionOf('earn')?.options.some((o) => o.say === day.message)), question: quoted('w') };
  const again = drop.message || drop.question || !allowed([day.message, day.question, day.identity, day.shift, day.challenge, day.habit].join('. '));
  patch('days', day.id, { affs: dayAffs(day.id, focus, false), ...(again && freshTexts(day, focus, drop)) }); keepReady(todays);
}
