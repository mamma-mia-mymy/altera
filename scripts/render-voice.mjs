// Records the narration library with the open-source Kokoro voice model (Apache 2.0), on this computer's GPU.
// Nothing is uploaded. Usage: node scripts/render-voice.mjs --models <dir> [--voices af_heart,bf_emma,jack,luca] [--chrome <exe>]
// Resumable: packs whose text has not changed are skipped.
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import path from 'node:path';
import { chromium } from 'playwright';
import { Mp3Encoder } from '@breezystack/lamejs';
import { parseScenes, parseShared, parseAffirmations, clipId } from '../src/content/parse.ts';
import { AREAS, QUESTIONS } from '../src/content/notebook.ts';
import { RECIPES, blend } from '../src/lib/audio/recipes.ts';

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const MODELS = arg('models', '.models'); const VOICES = arg('voices', 'af_heart').split(','); const LIMIT = +arg('limit', 0); const ONLY = arg('only', '');
const SPEED = 0.8; const RATE = 24000; const KBPS = 48; const PORT = +arg('port', 5098);
const SAY = [[/\bcalamansi\b/gi, 'kalla-mahn-see'], [/\btita\b/g, 'tee-tah'], [/\bhorns\b/g, 'horns']];
const say = (t) => SAY.reduce((s, [a, b]) => s.replace(a, b), t);

const packs = []; const dir = 'src/content/scenes/';
const shared = parseShared(readFileSync(dir + '_shared.md', 'utf8'));
packs.push({ id: '_shared', clips: Object.entries(shared).flatMap(([k, v]) => v.map((t, i) => [`${k}.0.${i}`, t])) });
for (const f of readdirSync(dir).filter((f) => !f.startsWith('_')))
  for (const s of parseScenes(f.replace('.md', ''), readFileSync(dir + f, 'utf8')))
    packs.push({ id: s.id, clips: s.beats.flatMap((b, i) => b.variants.map((t, j) => [clipId(s.id, i, j), t])) });
for (const s of parseScenes('spirit', readFileSync('src/content/guided.md', 'utf8'))) packs.push({ id: s.id, clips: s.beats.flatMap((b, i) => b.variants.map((t, j) => [clipId(s.id, i, j), t])) });
const byCat = {}; for (const a of parseAffirmations(readFileSync('src/content/affirmations.md', 'utf8'))) (byCat[a.cat] ??= []).push([a.id, a.text]);
for (const [c, clips] of Object.entries(byCat)) packs.push({ id: `aff-${c}`, clips });
for (const a of AREAS) if (a.lead.length) packs.push({ id: `you-${a.id}`, clips: [...a.lead.map((t, i) => [`lead.${a.id}.${i}`, t]), ...QUESTIONS.filter((q) => q.area === a.id).flatMap((q) => q.options.filter((o) => o.line).map((o) => [`${q.id}.${o.id}`, o.line]))] });

const voiceFile = (v) => { const b = readFileSync(`node_modules/kokoro-js/voices/${v}.bin`); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const made = Object.fromEntries(Object.entries(RECIPES).map(([id, r]) => [`/kokoro-js/voices/${id}.bin`, Buffer.from(blend(Object.entries(r.mix).map(([v, w]) => [voiceFile(v), w])).buffer)]));
const root = process.cwd(); const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<title>voice</title>'); }
  if (made[u]) return r.end(made[u]);
  if (u === '/recipes.js') { r.setHeader('content-type', 'text/javascript'); return r.end(stripTypeScriptTypes(readFileSync('src/lib/audio/recipes.ts', 'utf8'))); }
  try { const b = await readFile(u.startsWith('/models/') ? path.join(MODELS, u.slice(8)) : path.join(root, 'node_modules', u)); r.setHeader('content-type', types[path.extname(u)] || 'application/octet-stream'); r.end(b); } catch { r.statusCode = 404; r.end(); }
}).listen(PORT);
const browser = await chromium.launch({ executablePath: arg('chrome'), headless: true, args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); page.on('pageerror', (e) => console.error('page', e.message));
await page.goto(`http://localhost:${PORT}/`);
await page.evaluate(async () => {
  const real = window.fetch; const REPO = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/';
  window.fetch = (u, o) => { const s = String(u.url || u); if (!s.startsWith(REPO)) return real(u, o); const f = s.slice(REPO.length); return real(f.startsWith('voices/') ? '/kokoro-js/' + f : '/models/onnx-community/Kokoro-82M-v1.0-ONNX/' + f, o); };
  const { KokoroTTS, env } = await import('/kokoro-js/dist/kokoro.web.js'); env.wasmPaths = location.origin + '/@huggingface/transformers/dist/';
  const { teach } = await import('/recipes.js'); window.tts = teach(await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'webgpu' }));
  window.speak = async (text, voice, speed) => {
    const a = (await window.tts.generate(text, { voice, speed })).audio; const pcm = new Int16Array(a.length);
    for (let i = 0; i < a.length; i++) pcm[i] = Math.max(-1, Math.min(1, a[i])) * 32767;
    const b = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s);
  };
});

function master(pcm) { // trim silence, level loudness, soften the edges
  const f = Float32Array.from(pcm, (x) => x / 32768); const th = 0.006; let a = 0, b = f.length - 1;
  while (a < b && Math.abs(f[a]) < th) a++; while (b > a && Math.abs(f[b]) < th) b--;
  a = Math.max(0, a - RATE * 0.06); b = Math.min(f.length, b + RATE * 0.18); const x = f.slice(a, b);
  let e = 0, n = 0, pk = 0; for (const v of x) { const m = Math.abs(v); if (m > 0.01) { e += v * v; n++; } if (m > pk) pk = m; }
  const g = Math.min(0.125 / Math.sqrt(e / Math.max(1, n)), 0.89 / pk); const fade = RATE * 0.02;
  return Int16Array.from(x, (v, i) => v * g * Math.min(1, i / fade, (x.length - 1 - i) / (fade * 4)) * 32767);
}
function mp3(pcm) { const enc = new Mp3Encoder(1, RATE, KBPS); const out = []; for (let i = 0; i < pcm.length; i += 1152) { const c = enc.encodeBuffer(pcm.subarray(i, i + 1152)); if (c.length) out.push(Buffer.from(c)); } const end = enc.flush(); if (end.length) out.push(Buffer.from(end)); return Buffer.concat(out); }

const t0 = Date.now(); let audio = 0, done = 0;
if (process.argv.includes('--samples')) { // a short hello from each narrator
  await mkdir('public/audio/samples', { recursive: true });
  const hello = { af_heart: 'Hi, I’m Heart. Get comfortable. I’ve got a good feeling about today.', bf_emma: 'Hello, I’m Emma. There’s no rush at all. Let’s take this slowly.', af_bella: 'Hey, it’s Bella. You look like someone with plans. Shall we?', am_michael: 'Hi, I’m Michael. Take one slow breath, and we’ll start from there.', jack: 'Hey, I’m Jack. Put everything down for a minute. I’ve got time.', luca: 'Ciao, I’m Luca. Sit with me for a minute. There’s nowhere else you need to be.' };
  for (const [v, t] of Object.entries(hello)) { if (!VOICES.includes(v)) continue; const raw = Buffer.from(await page.evaluate(([t, v, s]) => window.speak(t, v, s), [t, v, SPEED]), 'base64'); await writeFile(`public/audio/samples/${v}.mp3`, mp3(master(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))))); console.log('sample', v); }
}
for (const voice of VOICES) {
  const out = `public/audio/${voice}`; await mkdir(out, { recursive: true }); const idx = `${out}/index.json`;
  const index = existsSync(idx) ? JSON.parse(readFileSync(idx, 'utf8')) : {};
  for (const p of packs) {
    if (ONLY && !p.id.startsWith(ONLY)) continue; if (LIMIT && done >= LIMIT) break;
    const hash = createHash('sha1').update(JSON.stringify(p.clips) + SPEED + KBPS + (RECIPES[voice] ? JSON.stringify(RECIPES[voice]) : '')).digest('hex').slice(0, 10);
    if (index[p.id]?.hash === hash && existsSync(`${out}/${p.id}.mp3`)) continue;
    const parts = []; const clips = {}; let off = 0;
    for (const [id, text] of p.clips) {
      const raw = Buffer.from(await page.evaluate(([t, v, s]) => window.speak(t, v, s), [say(text), voice, SPEED]), 'base64');
      const pcm = master(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))); const m = mp3(pcm);
      const secs = pcm.length / RATE; const wps = text.split(/\s+/).length / secs; if (secs < 0.4 || wps > 5.5) console.warn('CHECK', id, secs.toFixed(1) + 's', wps.toFixed(1) + ' words/s');
      clips[id] = [off, m.length, Math.round(secs * 1000)]; off += m.length; parts.push(m); audio += secs;
    }
    await writeFile(`${out}/${p.id}.mp3`, Buffer.concat(parts)); index[p.id] = { hash, bytes: off, clips }; await writeFile(idx, JSON.stringify(index)); done++;
    console.log(`${voice} ${p.id} ${(off / 1024).toFixed(0)}KB  ${done} packs, ${(audio / 60).toFixed(1)} min recorded in ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  }
}
await browser.close(); server.close(); console.log('FINISHED');
