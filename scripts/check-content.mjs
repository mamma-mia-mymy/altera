// Guards the writing rules: no "I am ..." affirmations, no duplicate openings, every scene complete.
import { readFileSync, readdirSync } from 'node:fs';
import { parseScenes, parseShared, parseAffirmations } from '../src/content/parse.ts';
import { ANY, ANYTHING, FITS, HURDLES } from '../src/content/plans.ts';
import { HELP_GROUPS, TOPICS } from '../src/content/help.ts';
import { TOUR } from '../src/content/tour.ts';
import { AREAS, FAKE, LIMITS, ORDER, QUESTIONS, STARTERS } from '../src/content/notebook.ts';
const dir = 'src/content/scenes/'; const problems = []; const scenes = []; const perCatAll = (c) => scenes.filter((s) => s.cat === c).length; let words = 0;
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
// Posy's Notebook: every answer leads somewhere, lines stay neutral about who "your person" is, and no filter can empty a category.
const ids = QUESTIONS.map((q) => q.id); if (new Set(ids).size !== ids.length || ORDER.length !== ids.length || ids.some((i) => !ORDER.includes(i)) || STARTERS.some((i) => !ids.includes(i))) problems.push('notebook: the order of questions is out of step with the questions');
let lines = 0; const cats = [...new Set(scenes.map((s) => s.cat))]; const reach = new Set(QUESTIONS.flatMap((q) => q.cats ?? [])); for (const c of cats) if (!reach.has(c)) problems.push(`notebook: nothing fits ${c}`);
for (const q of QUESTIONS) { const made = q.options.filter((o) => o.line); if (made.length && (made.length !== q.options.length || !q.cats)) problems.push(`notebook ${q.id}: some answers have no line`); if (new Set(q.options.map((o) => o.id)).size !== q.options.length) problems.push(`notebook ${q.id}: repeated answer`);
  for (const t of [q.say, q.write, q.mine]) if (t && !t.includes('{a}')) problems.push(`notebook ${q.id}: a template without the answer`);
  for (const o of made) { lines++; const n = o.line.split(/\s+/).length; if (n < 16 || n > 52) problems.push(`notebook ${q.id}.${o.id}: ${n} words`); if (banned.test(o.line) || /\b(he|she|him|her|his|hers)\b/i.test(o.line)) problems.push(`notebook ${q.id}.${o.id}: names a gender`); for (const sent of o.line.split(/(?<=[.!?])\s+/)) if (sent.split(' ').length > 6) { if (seen.has(sent)) problems.push(`repeated sentence in ${q.id}.${o.id} and ${seen.get(sent)}: ${sent}`); seen.set(sent, q.id); } } }
for (const a of AREAS) if (QUESTIONS.some((q) => q.area === a.id && q.options.some((o) => o.line)) && a.lead.length < 3) problems.push(`notebook ${a.id}: needs three lead-ins`);
const lost = (re) => cats.map((c) => [c, scenes.filter((s) => s.cat === c && s.beats.every((b) => b.variants.some((v) => !re.test(v)))).length, aff.filter((x) => x.cat === c && !re.test(x.text)).length]);
for (const [k, re] of Object.entries({ ...LIMITS, ...FAKE })) { const off = lost(re); const thin = off.filter(([, , n]) => n < 8); if (thin.length) problems.push(`${k} leaves too few affirmations in ${thin.map((t) => t[0])}`); if (k in LIMITS) console.log(`off limits, ${k}: scenes left ${off.filter(([c, n]) => n < perCatAll(c)).map(([c, n]) => `${c} ${n}/${perCatAll(c)}`).join(', ') || 'all'}`); }
// If-then plans: every part of life has five obstacles, for a goal and for a single step, and both halves read as one sentence.
const known = HURDLES.map((h) => h.id); for (const i of [...Object.values(FITS).flat(), ...ANY]) if (!known.includes(i)) problems.push(`plans: no obstacle called ${i}`); for (const c of cats) if (!FITS[c]) problems.push(`plans: nothing fits ${c}`); else for (const goal of [true, false]) { const n = new Set([...FITS[c], ...ANY].filter((i) => goal || !HURDLES.find((h) => h.id === i)?.long)).size; if (n < 5) problems.push(`plans ${c}: only ${n} obstacles`); }
for (const h of HURDLES) { if (h.then.length !== 3) problems.push(`plans ${h.id}: needs three answers`); if (/^if\b/i.test(h.block)) problems.push(`plans ${h.id}: the screen already says "if"`); }
for (const t of [...HURDLES.flatMap((h) => [h.block, ...h.then]), ...ANYTHING]) { if (/[.!?]$/.test(t)) problems.push(`plans: ends with a full stop: ${t}`); if (/^(then|I'll|I will)\b/i.test(t)) problems.push(`plans: the screen already says "I'll": ${t}`); if (t.length > 60) problems.push(`plans: too long to tap: ${t}`); }
console.log(`${HURDLES.length} obstacles, ${HURDLES.flatMap((h) => h.then).length} if-then answers`);
// Help and the tour: every button they name is really in the app, and everything they point at is really on that screen.
const code = ['src/App.tsx', 'src/content/index.ts', ...['src/screens/', 'src/components/', 'src/lib/', 'src/lib/engine/', 'src/lib/audio/'].flatMap((d) => readdirSync(d).filter((f) => /\.tsx?$/.test(f) && !/^(Help|help|tour)\.tsx?$/.test(f)).map((f) => d + f))].map((f) => readFileSync(f, 'utf8')).join('\n'); const app = readFileSync('src/App.tsx', 'utf8'); const helpScreen = readFileSync('src/screens/Help.tsx', 'utf8');
const curly = (t) => t.replace(/(\w)'/g, '$1’').replace(/"([^"]*)"/g, '“$1”'); const spots = new Set([...code.matchAll(/(?:data-)?tip="(\w+)"/g)].map((m) => m[1])); const leads = (to) => to.startsWith('tel:') || app.includes(`case '${to.split('/')[1]}'`) || app.includes(`'${to}'`);
const topicIds = TOPICS.map((t) => t.id); if (new Set(topicIds).size !== topicIds.length) problems.push('help: two pages share a name');
for (const t of TOPICS) { const text = [t.short, ...(t.steps ?? []), ...(t.more ?? [])]; const at = `help ${t.id}`;
  for (const [, icon, label] of text.join('\n').matchAll(/\*\*(?:(\w+):)?(.+?)\*\*/g)) { for (const part of curly(label).split('{posy}')) if (part.trim() && !code.includes(part)) problems.push(`${at}: nothing in the app is called "${label}"`); if (icon && !new RegExp(`\\b${icon}: [A-Z]`).test(helpScreen)) problems.push(`${at}: no icon called ${icon}`); }
  if (!new RegExp(`\\b${t.icon}: [A-Z]`).test(helpScreen)) problems.push(`${at}: no icon called ${t.icon}`); if (!HELP_GROUPS.some((g) => g.id === t.group)) problems.push(`${at}: no such group`); if (!t.steps && !t.more) problems.push(`${at}: no answer`);
  for (const a of t.also ?? []) if (!topicIds.includes(a) || a === t.id) problems.push(`${at}: links to ${a}`); if (t.go && !leads(t.go.to)) problems.push(`${at}: ${t.go.to} goes nowhere`); if (t.go?.at && (!spots.has(t.go.at) || !t.go.say)) problems.push(`${at}: can't point at ${t.go.at}`);
  if (t.short.length > 130) problems.push(`${at}: the short answer is long (${t.short.length})`); for (const x of text) if (x.length > 290) problems.push(`${at}: too long: ${x}`); try { new RegExp(t.ask ?? ''); } catch { problems.push(`${at}: the chat pattern is broken`); } }
for (const s of TOUR) { if (!spots.has(s.at)) problems.push(`tour: can't point at ${s.at}`); if (!leads(s.to)) problems.push(`tour: ${s.to} goes nowhere`); if (s.text.length > 190) problems.push(`tour: "${s.title}" is too long for a small phone`); }
console.log(`${TOPICS.length} help pages, ${TOUR.length} stops on the tour`);
console.log(`${QUESTIONS.length} notebook questions, ${lines} personal lines`);
const perCat = {}; for (const s of scenes) perCat[s.cat] = (perCat[s.cat] || 0) + 1;
console.log(`${scenes.length} scenes, ${words} words, ${aff.length} affirmations, ${Object.values(shared).flat().length} shared passages`); console.log(perCat);
console.log('Distinct single-scene versions:', scenes.reduce((n, s) => n + s.beats.reduce((m, b) => m * b.variants.length, 1), 0));
if (problems.length) { console.error(problems.join('\n')); process.exit(1); } console.log('All writing rules pass.');
