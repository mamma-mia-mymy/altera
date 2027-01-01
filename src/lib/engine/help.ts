/** Finds the right Help page, for the search box and for Posy. Everything is on the phone. */
import { HELP_GROUPS as GROUPS_RAW, TOPICS as TOPICS_RAW, type Topic } from '../../content/help.ts';
import { curlAll } from '../../content/index.ts';
import { getSettings } from '../store.ts';

export const TOPICS: Topic[] = curlAll(TOPICS_RAW);
export const GROUPS = curlAll(GROUPS_RAW);
export const topicOf = (id?: string) => TOPICS.find((t) => t.id === id);
/** Puts the companion's own name in. */
export const named = (t: string) => t.replaceAll('{posy}', getSettings().companion);

const FILLER = new Set('a an and are be but can cant could do does doesnt dont for from get go have how i if im in is isnt it its keep me my no not of on or please so that the this to use want was what when where which why will with work works would you your'.split(' '));
const split = (t: string) => t.toLowerCase().replace(/[‘’']/g, '').replace(/\*\*(?:\w+:)?/g, ' ').split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const index = TOPICS.map((t) => ({ t, title: split(t.title), words: split(t.words), short: split(t.short), rest: split([...(t.steps ?? []), ...(t.more ?? [])].join(' ')) }));
const near = (w: string, q: string) => w === q || (q.length > 2 && w.startsWith(q)) || (w.length > 3 && q.startsWith(w));

/** Pages that match every word, best first. If none does, the ones that match most of them. */
export function search(q: string): Topic[] {
  const all = split(named(q)); const some = all.filter((w) => !FILLER.has(w)); const words = some.length ? some : all; if (!words.length) return [];
  const hits = index.map(({ t, ...f }) => { let score = 0, found = 0; for (const w of words) { const s = Math.max(f.title.some((x) => near(x, w)) ? 6 : 0, f.words.some((x) => near(x, w)) ? 5 : 0, f.short.some((x) => near(x, w)) ? 3 : 0, f.rest.some((x) => near(x, w)) ? 1 : 0); if (s) found++; score += s; } return { t, score, found }; }).filter((h) => h.found);
  const best = Math.max(0, ...hits.map((h) => h.found)); return hits.filter((h) => h.found === best).sort((a, b) => b.score - a.score).slice(0, 8).map((h) => h.t);
}

const ASK = TOPICS.filter((t) => t.ask).map((t) => ({ t, re: new RegExp(`\\b(?:${t.ask})(?:s|es)?\\b`, 'g') }));
/** In the chat, only a clear "how do I…" about the app counts, or something of the app's being broken. Anything else is a conversation. */
export function asked(input: string): Topic | undefined {
  const t = input.toLowerCase().replace(/[‘’]/g, "'"); const how = /\b(how (do|can|to|does|would|should)|where('?s| is| are| do| can)|can (i|you)|who can|show me|what('?s| is| are)|is (it|this|there|my)|i (want|need) to|why (can't|cant|won't|wont|isn't|doesn't))\b/.test(t);
  let top: { t: Topic; n: number } | undefined; for (const x of ASK) if (how || x.t.group === 'wrong') for (const m of t.match(x.re) ?? []) if (m.length > (top?.n ?? 0)) top = { t: x.t, n: m.length }; return top?.t;
}
