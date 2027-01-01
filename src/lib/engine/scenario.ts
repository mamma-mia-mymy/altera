/**
 * Builds Reality Sessions. A session is one or more complete scenes, each written as a whole story with
 * alternate passages, so a version never mixes sentences from unrelated scenes.
 * Recently heard scenes and versions are avoided using your own listening history.
 */
import { GUIDED, SCENES, SHARED, catOf, clipId, type CategoryId, type Mood, type Scene } from '../../content/index.ts';
import { getSettings, setSettings, type Segment, type Session } from '../store.ts';
import { dayKey, daysBetween, rng, uid, pick } from '../util.ts';
import { hasPack, recorded } from '../audio/voices.ts';
import { allowed, has, leads, myLines, onlyAllowed, type Mine } from './notes.ts';

export interface Ask { cat?: CategoryId; length: string; mood?: Mood; intensity: 'light' | 'deep'; part?: 'morning' | 'evening'; seed?: string; scene?: string; id?: string }
const COUNT: Record<string, number> = { short: 1, medium: 2, long: 3, sleep: 6 };

const usedOn = (id: string) => getSettings().usage[id];
const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false; // with no connection, stay with what's already on the phone
function score(s: Scene, ask: Ask, cats: CategoryId[], r: () => number) {
  const at = usedOn(s.id); const age = at ? daysBetween(at, dayKey()) : 400;
  const fresh = age >= 400 ? 6 : age > 21 ? 5 : age > 10 ? 3 : age > 4 ? 0 : -8;
  const rank = cats.indexOf(s.cat);
  return fresh + (rank === 0 ? 9 : rank > 0 ? 3 - rank : -50) + (ask.mood && s.moods.includes(ask.mood) ? 3 : 0) + (offline() && recorded().some((v) => hasPack(v.id, s.id)) ? 40 : 0) + r() * 2.5;
}

const shared = (key: string, r: () => number, kind: Segment['kind'], gap: number): Segment => {
  const v = SHARED[key]; const i = v.indexOf(pick(onlyAllowed(v, (t) => t), r));
  return { pack: '_shared', clip: `${key}.0.${i}`, text: v[i], kind, gap };
};

/** A scene stays out of automatic sessions when one of its passages can't avoid something that's off limits. */
const fits = (s: Scene, deep: boolean) => s.beats.every((b) => (b.deep && !deep) || b.variants.some(allowed));

function tell(s: Scene, intensity: 'light' | 'deep', r: () => number, gap: number): { segs: Segment[]; version: string } {
  const last = usedOn(`v:${s.id}`) ?? ''; let version = '';
  const segs = s.beats.flatMap((b, i) => {
    if (b.deep && intensity === 'light') return [];
    const ok = onlyAllowed(b.variants, (t) => t); let v = b.variants.indexOf(pick(ok, r));
    if (ok.length > 1 && last.includes(`${i}:${v}`) && r() < 0.75) v = b.variants.indexOf(ok[(ok.indexOf(b.variants[v]) + 1) % ok.length]);
    version += `${i}:${v} `;
    return [{ pack: s.id, clip: clipId(s.id, i, v), text: b.variants[v], kind: b.deep ? 'deep' as const : 'beat' as const, gap: b.deep ? gap * 1.6 : gap }];
  });
  return { segs, version };
}

export function compose(ask: Ask): Session {
  const r = rng(ask.seed ?? uid()); const intensity = ask.length === 'sleep' ? 'deep' : ask.intensity;
  const lead = ask.scene ? SCENES.find((s) => s.id === ask.scene) : undefined;
  const cat = lead?.cat ?? ask.cat ?? pick(onlyAllowed(SCENES, (s) => s.beats.map((b) => b.variants[0]).join(' ')), r).cat;
  const cats: CategoryId[] = [cat, ...catOf(cat).near];
  const ranked = SCENES.filter((s) => s !== lead && fits(s, intensity === 'deep')).map((s) => ({ s, v: score(s, ask, cats, r) })).sort((a, b) => b.v - a.v).map((x) => x.s);
  const scenes = [...(lead ? [lead] : []), ...ranked].slice(0, COUNT[ask.length] ?? 1);
  const mood: Mood = ask.length === 'sleep' ? 'relaxing' : ask.mood ?? scenes[0].moods[0];
  const gap = ask.length === 'sleep' ? 4.2 : mood === 'exciting' ? 1.1 : mood === 'relaxing' ? 2.2 : 1.6;

  const segments: Segment[] = [ask.length === 'sleep' ? shared('sleep-in', r, 'intro', 4) : ask.part === 'morning' ? shared('morning-in', r, 'intro', 2.2) : shared(`intro-${mood}`, r, 'intro', 2.4)];
  const usage = { ...getSettings().usage }; const bridges = new Set<string>();
  scenes.forEach((s, i) => {
    if (i) {
      if (intensity === 'deep') segments.push(shared('linger', r, 'linger', gap * 2.4));
      let b = shared('bridge', r, 'bridge', 1.4); for (let k = 0; k < 6 && bridges.has(b.clip); k++) b = shared('bridge', r, 'bridge', 1.4);
      bridges.add(b.clip); segments.push(b);
    }
    const t = tell(s, intensity, r, gap); segments.push(...t.segs); usage[s.id] = dayKey(); usage[`v:${s.id}`] = t.version;
  });
  if (intensity === 'deep') segments.push(shared('linger', r, 'linger', gap * 2.6));
  segments.push(shared(ask.length === 'sleep' ? 'sleep-out' : `outro-${mood}`, r, 'outro', 1));
  setSettings({ usage });
  return weave({
    id: ask.id ?? uid(), createdAt: new Date().toISOString(), title: scenes[0].title, cat, cats: [...new Set(scenes.map((s) => s.cat))], mood, intensity, length: ask.length,
    scenes: scenes.map((s) => s.id), segments, step: scenes[0].step, source: 'library', plays: 0,
  });
}

/* ---------- your own lines, from Posy's Notebook ---------- */
const ROOM = [0, 1, 2, 3, 3, 4, 4];
/**
 * After some scenes, a short passage that matches something you told Posy, with a line to lead into it.
 * `add` places new ones. Without it, a session only loses lines for answers you've since changed or removed.
 */
export function weave(s: Session, add = true): Session {
  const mine = myLines(); const keys = new Set(mine.map((m) => m.clip)); const isLead = (g: Segment) => g.kind === 'you' && g.clip.startsWith('lead.');
  if (!add) {
    const keep = s.segments.filter((g, i) => { const line = isLead(g) ? s.segments[i + 1] : g; return g.kind !== 'you' || (!!line && keys.has(line.clip)); });
    return keep.length === s.segments.length ? s : { ...s, segments: keep, seconds: undefined };
  }
  const base = s.segments.filter((g) => g.kind !== 'you'); if (!mine.length) return base.length === s.segments.length ? s : { ...s, segments: base, seconds: undefined };
  const r = rng(`you${s.id}`); const today = dayKey(); const usage = { ...getSettings().usage }; const voice = s.voice ?? getSettings().voice; const used = new Set<string>(); let strays = 0; const after = new Map<string, Segment[]>();
  const room = ROOM[Math.min(6, s.scenes.length)]; const every = s.scenes.length / Math.max(1, room); const gap = s.length === 'sleep' ? 4.2 : 2.2;
  for (let k = 0; k < room; k++) {
    const id = s.scenes[Math.min(s.scenes.length - 1, Math.floor((k + 0.5) * every))]; const cat = SCENES.find((x) => x.id === id)?.cat; if (!cat || after.has(id)) continue;
    const worth = (m: Mine) => { const at = m.q.cats!.indexOf(cat); const age = usage[`y:${m.key}`] ? daysBetween(usage[`y:${m.key}`], today) : 99; return (at === 0 ? 8 : at > 0 ? 5 - at * 0.5 : -14) + Math.min(9, age * 1.5) + r() * 4; };
    // Best is a line about the same part of life. Otherwise one line from elsewhere is welcome, but never more than one.
    const quiet = (m: Mine) => (m.q.area === 'lover' && cat !== 'love' && (has('now', 'no') || has('now', 'hard'))) || (offline() && !hasPack(voice, m.pack));
    const pool = mine.filter((m) => !used.has(m.q.id) && !quiet(m) && (m.q.cats!.includes(cat) || (!strays && m.q.area !== 'comfort')));
    const best = pool.map((m) => ({ m, v: worth(m) })).sort((a, b) => b.v - a.v)[0]?.m; if (!best) continue; if (!best.q.cats!.includes(cat)) strays++;
    const lead = leads(best.q.area); const i = Math.floor(r() * lead.length); used.add(best.q.id); usage[`y:${best.key}`] = today;
    after.set(id, [{ pack: best.pack, clip: `lead.${best.q.area}.${i}`, text: lead[i], kind: 'you', gap: 0.9 }, { pack: best.pack, clip: best.clip, text: best.text, kind: 'you', gap }]);
  }
  setSettings({ usage });
  const last = new Map<string, number>(); base.forEach((g, i) => last.set(g.pack, i));
  return { ...s, seconds: undefined, segments: base.flatMap((g, i) => (after.has(g.pack) && last.get(g.pack) === i ? [g, ...after.get(g.pack)!] : [g])) };
}

/** About 168 words a minute, plus the pauses. Used only until the real length is known. */
export const estimate = (s: Session, gap = 1) => s.seconds ?? s.segments.reduce((n, g) => n + (g.text.split(/\s+/).length / 168) * 60 + g.gap * gap, 0) * (s.repeatLines ?? 1);

/** A session from someone's own words: blank lines become pauses. */
export function fromText(title: string, text: string, cat: CategoryId, source: 'own' | 'ai', step = ''): Session {
  const id = uid();
  const segments = text.replace(/\r/g, '').split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean)
    .map((t, i): Segment => ({ pack: `gen-${id}`, clip: `${id}.${i}.0`, text: t, kind: 'beat', gap: 1.8 }));
  return { id, createdAt: new Date().toISOString(), title, cat, cats: [cat], mood: 'relaxing', intensity: 'light', length: 'custom', scenes: [], segments, step, source, plays: 0, kept: true };
}

/** A guided practice. The five-minute meditation leaves real silence between its lines. */
export function guided(id: string): Session {
  const g = GUIDED.find((x) => x.id === id)!;
  return { id: `guided-${id}`, createdAt: new Date().toISOString(), title: g.title, cat: 'spirit', cats: ['spirit'], mood: g.moods[0], intensity: 'deep', length: 'guided', scenes: [], step: g.step, source: 'guided', plays: 0, segments: g.beats.map((b, i) => ({ pack: id, clip: clipId(id, i, 0), text: b.variants[0], kind: b.deep ? 'deep' : 'beat', gap: b.deep ? (id === 'guide-meditation' ? 44 : 11) : 4 })) };
}
