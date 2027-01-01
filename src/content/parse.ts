/** Parsers for the plain-text content library. Shared by the app and the Node scripts. */
export type CategoryId = 'love' | 'money' | 'career' | 'business' | 'glowup' | 'health' | 'travel' | 'friends' | 'family' | 'confidence' | 'lifestyle' | 'academic' | 'spirit' | 'freedom' | 'dreamlife';
export type Mood = 'relaxing' | 'exciting' | 'romantic' | 'luxurious' | 'confidence';
export interface Beat { variants: string[]; deep?: boolean }
export interface Scene { id: string; cat: CategoryId; title: string; moods: Mood[]; beats: Beat[]; step: string }

const blocks = (body: string) => body.trim().split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);

function beatsOf(body: string): { beats: Beat[]; step: string } {
  const beats: Beat[] = []; let step = '';
  for (const block of blocks(body)) {
    if (block.startsWith('> ')) { step = block.slice(2).trim(); continue; }
    const parts = block.split(/\n\|\|\s*/).map((p) => p.replace(/\n/g, ' ').trim());
    const deep = parts[0].startsWith('~ ');
    if (deep) parts[0] = parts[0].slice(2);
    beats.push(deep ? { variants: parts, deep } : { variants: parts });
  }
  return { beats, step };
}

export function parseScenes(cat: CategoryId, raw: string): Scene[] {
  return raw.replace(/\r/g, '').split(/^# /m).slice(1).map((chunk) => {
    const nl = chunk.indexOf('\n');
    const [id, title, moods] = chunk.slice(0, nl).split('|').map((s) => s.trim());
    return { id, cat, title, moods: moods.split(',').map((m) => m.trim() as Mood), ...beatsOf(chunk.slice(nl)) };
  });
}

export function parseShared(raw: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const chunk of raw.replace(/\r/g, '').split(/^# /m).slice(1)) {
    const nl = chunk.indexOf('\n');
    out[chunk.slice(0, nl).trim()] = beatsOf(chunk.slice(nl)).beats[0].variants;
  }
  return out;
}

export type AffStyle = 'compliment' | 'second' | 'inner' | 'future' | 'short';
/** `tag` is set on compliments. First letter: looks, mind, effort or heart. Second: soft, teasing or bold. */
export interface AffLine { id: string; cat: CategoryId; style: AffStyle; text: string; tag?: string }
const STYLE: Record<string, AffStyle> = { c: 'compliment', s: 'second', i: 'inner', f: 'future', q: 'short' };

export function parseAffirmations(raw: string): AffLine[] {
  const out: AffLine[] = [];
  for (const chunk of raw.replace(/\r/g, '').split(/^# /m).slice(1)) {
    const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
    const cat = lines.shift() as CategoryId;
    lines.forEach((l, i) => { const [, k, tag, text] = l.match(/^(\w)(?:\/(\w\w))? (.*)$/)!; out.push({ id: `${cat}-${i}`, cat, style: STYLE[k], text, ...(tag && { tag }) }); });
  }
  return out;
}

/** Stable clip ids: scene beat 2, variant 1 → "love-collar.2.1" */
export const clipId = (sceneId: string, beat: number, variant: number) => `${sceneId}.${beat}.${variant}`;
