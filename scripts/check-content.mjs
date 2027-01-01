// Guards the writing rules: no "I am ..." affirmations, no duplicate openings, every scene complete.
import { readFileSync, readdirSync } from 'node:fs';
import { parseScenes, parseShared, parseAffirmations } from '../src/content/parse.ts';
const dir = 'src/content/scenes/'; const problems = []; const scenes = []; let words = 0;
for (const f of readdirSync(dir).filter((f) => !f.startsWith('_'))) scenes.push(...parseScenes(f.replace('.md', ''), readFileSync(dir + f, 'utf8')));
const banned = /\b(I am|I'm) (loved|lucky|successful|rich|beautiful|worthy|attracting)\b/i; const openings = new Map(); const seen = new Map();
for (const s of scenes) {
  if (!s.step) problems.push(`${s.id}: no real-life step`);
  if (!s.beats.some((b) => b.deep)) problems.push(`${s.id}: no sensory passage`);
  if (s.beats.length < 6) problems.push(`${s.id}: only ${s.beats.length} passages`);
  const combos = s.beats.reduce((n, b) => n * b.variants.length, 1); if (combos < 4) problems.push(`${s.id}: only ${combos} versions`);
  const o = s.beats[0].variants[0].split(' ').slice(0, 4).join(' '); if (openings.has(o)) problems.push(`same opening "${o}": ${s.id}, ${openings.get(o)}`); openings.set(o, s.id);
  for (const b of s.beats) for (const v of b.variants) { words += v.split(/\s+/).length; if (banned.test(v)) problems.push(`${s.id}: generic affirmation`); for (const sent of v.split(/(?<=[.!?])\s+/)) if (sent.split(' ').length > 6) { if (seen.has(sent)) problems.push(`repeated sentence in ${s.id} and ${seen.get(sent)}: ${sent}`); seen.set(sent, s.id); } }
}
const aff = parseAffirmations(readFileSync('src/content/affirmations.md', 'utf8')); const dup = new Set();
for (const a of aff) { if (/^i am\b|^i'm (loved|rich|worthy|beautiful|successful|lucky)/i.test(a.text)) problems.push(`${a.id}: starts with I am`); if (!a.style) problems.push(`${a.id}: unknown style`); if (dup.has(a.text)) problems.push(`${a.id}: duplicate`); dup.add(a.text); }
const shared = parseShared(readFileSync(dir + '_shared.md', 'utf8'));
const perCat = {}; for (const s of scenes) perCat[s.cat] = (perCat[s.cat] || 0) + 1;
console.log(`${scenes.length} scenes, ${words} words, ${aff.length} affirmations, ${Object.values(shared).flat().length} shared passages`); console.log(perCat);
console.log('Distinct single-scene versions:', scenes.reduce((n, s) => n + s.beats.reduce((m, b) => m * b.variants.length, 1), 0));
if (problems.length) { console.error(problems.join('\n')); process.exit(1); } console.log('All writing rules pass.');
