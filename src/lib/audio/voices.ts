import { getFile, putFile, delFile, all, put, del, patch, get, getSettings, type Session } from '../store.ts';
import { AREAS, GUIDED, SCENES, CATEGORIES } from '../../content/index.ts';

export interface Voice { id: string; name: string; about: string; recorded: boolean }
export const VOICES: Voice[] = [
  { id: 'af_heart', name: 'Heart', about: 'Warm and close, American', recorded: true },
  { id: 'bf_emma', name: 'Emma', about: 'Soft and measured, British', recorded: true },
  { id: 'jack', name: 'Jack', about: 'Deep, with an American accent', recorded: true },
  { id: 'luca', name: 'Luca', about: 'Deep, with an Italian accent', recorded: true },
  { id: 'af_bella', name: 'Bella', about: 'Bright and smooth, American', recorded: false },
  { id: 'am_michael', name: 'Michael', about: 'Low and steady, American', recorded: false },
];
export const voiceName = (id: string) => VOICES.find((v) => v.id === id)?.name ?? 'Heart';
type Index = Record<string, { bytes: number; clips: Record<string, [number, number, number]> }>;
const BASE = new URL('./', document.baseURI).href;
const indexes: Record<string, Promise<Index>> = {};
export const loadIndex = (v: string) => (indexes[v] ??= fetch(`${BASE}audio/${v}/index.json`).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).catch(() => { delete indexes[v]; return {}; }));
export const recorded = () => VOICES.filter((v) => v.recorded);
/** New or personal text needs a generated voice. Recorded narrators can read it too, because they use the same voice model. */
export const isGen = (pack: string) => pack.startsWith('gen-');
/** Your notebook lines. They're a welcome extra: if one can't be reached, the session plays without it. */
export const isYou = (pack: string) => pack.startsWith('you-');
export const packsOf = (s: Session) => [...new Set(s.segments.map((x) => x.pack))];
const key = (v: string, p: string) => (isGen(p) ? `g/${p}` : `a/${v}/${p}`);
const row = (v: string, p: string) => `${v}/${p}`;
export const hasPack = (v: string, p: string) => (isGen(p) ? !!get('downloads', `gen/${p}`) : !!get('downloads', row(v, p)));

/** A narrator whose recording of this session is saved on the phone, trying the chosen one first. */
export const savedVoice = (s: Session, want = s.voice ?? getSettings().voice) => [want, ...recorded().map((v) => v.id)].find((v) => packsOf(s).every((p) => isYou(p) || hasPack(v, p)));

/** Narrator used for a session's recorded parts: the chosen one if recorded, otherwise Heart. Offline, whichever is saved. */
export async function narratorFor(s: Session, want = s.voice ?? getSettings().voice) {
  if (!navigator.onLine) { const v = savedVoice(s, want); if (v) return v; }
  for (const v of [want, ...recorded().map((x) => x.id)]) { const i = await loadIndex(v); if (packsOf(s).every((p) => isGen(p) || isYou(p) || i[p])) return v; }
  return 'af_heart';
}

export type Where = 'phone' | 'online' | 'text';
/** phone: plays in airplane mode. online: streams, can be downloaded. text: needs a voice made for it first. */
export function whereIs(s: Session, voice = s.voice ?? getSettings().voice): Where {
  const packs = packsOf(s); if (packs.some((p) => isGen(p) && !hasPack(voice, p))) return 'text';
  return savedVoice(s, voice) ? 'phone' : 'online';
}

async function fetchPack(v: string, p: string, signal?: AbortSignal, onBytes?: (n: number) => void): Promise<ArrayBuffer> {
  let res: Response; try { res = await fetch(`${BASE}audio/${v}/${p}.mp3`, { signal }); } catch (e: any) { if (e?.name === 'AbortError') throw e; throw new Error('You’re offline and this session isn’t on your phone yet. Choose one marked Downloaded, or connect to get it.'); }
  if (!res.ok || !(res.headers.get('content-type') ?? 'audio').match(/audio|octet|mpeg/)) throw new Error('This recording isn’t available right now.');
  if (!res.body || !onBytes) return res.arrayBuffer();
  const rd = res.body.getReader(); const parts: Uint8Array[] = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onBytes(value.length); }
  const out = new Uint8Array(n); let o = 0; for (const c of parts) { out.set(c, o); o += c.length; } return out.buffer;
}

export interface ClipAudio { buf: ArrayBuffer }
/** Raw MP3 bytes for every line of a session, from the phone when saved, otherwise streamed. */
export async function clipsFor(s: Session, voice: string): Promise<ArrayBuffer[]> {
  const index = await loadIndex(voice); const packs: Record<string, { buf: ArrayBuffer; clips: Record<string, [number, number, number]> } | null> = {};
  await Promise.all(packsOf(s).map(async (p) => {
    const saved = await getFile(key(voice, p));
    if (isGen(p)) { if (!saved) throw new Error('This one doesn’t have a voice yet. Open it and choose Create narration.'); packs[p] = { buf: saved.buf, clips: saved.meta.clips }; return; }
    const clips = saved?.meta?.clips ?? index[p]?.clips; if (isYou(p)) { packs[p] = clips ? await (saved ? Promise.resolve(saved.buf) : fetchPack(voice, p)).then((buf) => ({ buf, clips })).catch(() => null) : null; return; }
    if (!clips) throw new Error('This recording isn’t available in that voice yet.');
    packs[p] = { buf: saved?.buf ?? (await fetchPack(voice, p)), clips };
  }));
  return s.segments.map((g) => { const k = packs[g.pack]; const c = k?.clips[g.clip]; if (isYou(g.pack) && !c) return new ArrayBuffer(0); if (!k || !c) throw new Error('This session was made with an older library. Create a new version to hear it.'); return k.buf.slice(c[0], c[0] + c[1]); });
}

/* ---------- downloads ---------- */
export interface Job { total: number; done: number; label: string; error?: string }
let job: Job | null = null; let abort: AbortController | null = null; const subs = new Set<() => void>();
export const jobStore = { subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; }, get: () => job };
const setJob = (j: Job | null) => { job = j; subs.forEach((f) => f()); };
export const cancelDownload = () => abort?.abort();

export async function sizeOf(packs: string[], voice: string) { const i = await loadIndex(voice); return packs.filter((p) => !isGen(p) && !hasPack(voice, p)).reduce((n, p) => n + (i[p]?.bytes ?? 0), 0); }
export async function download(packs: string[], voice: string, label: string): Promise<boolean> {
  if (job && !job.error) return false;
  const index = await loadIndex(voice); const need = [...new Set(['_shared', ...packs])].filter((p) => !isGen(p) && index[p] && !hasPack(voice, p)); if (!need.length) return true;
  const total = need.reduce((n, p) => n + index[p].bytes, 0); abort = new AbortController(); setJob({ total, done: 0, label });
  try {
    let at = 0; const q = [...need];
    await Promise.all([0, 1, 2].map(async () => { for (let p = q.shift(); p; p = q.shift()) {
      const buf = await fetchPack(voice, p, abort!.signal, (n) => { at += n; setJob({ total, done: at, label }); });
      if (buf.byteLength !== index[p].bytes) throw new Error('A file arrived incomplete. Try the download again.');
      await putFile(key(voice, p), { buf, type: 'audio/mpeg', meta: { clips: index[p].clips } }); // saved first, listed second
      await put('downloads', { id: row(voice, p), bytes: buf.byteLength, at: new Date().toISOString(), label: packLabel(p) });
    } }));
    setJob(null); return true;
  } catch (e: any) { abort?.abort(); setJob(e?.name === 'AbortError' ? null : { total, done: 0, label, error: e?.name === 'QuotaExceededError' ? 'There isn’t enough free space on this phone.' : e?.message ?? 'The download stopped.' }); return false; }
}
export const clearJobError = () => setJob(null);
export const packLabel = (p: string) => p === '_shared' ? 'Openings and closings' : isYou(p) ? `Notebook lines, ${AREAS.find((a) => a.id === p.slice(4))?.name.toLowerCase()}` : p.startsWith('aff-') ? `${CATEGORIES.find((c) => c.id === p.slice(4))?.short} affirmations` : (SCENES.find((s) => s.id === p) ?? GUIDED.find((s) => s.id === p))?.title ?? 'Your narration';
export async function removePack(id: string) { const [v, ...r] = id.split('/'); await delFile(v === 'gen' ? `g/${r[0]}` : `a/${id}`); await del('downloads', id); }
export async function removeSessionAudio(s: Session) { const keep = new Set(all('sessions').filter((x) => x.kept && x.id !== s.id).flatMap(packsOf)); for (const d of all('downloads')) { const p = d.id.slice(d.id.indexOf('/') + 1); if (packsOf(s).includes(p) && p !== '_shared' && !isYou(p) && !keep.has(p)) await removePack(d.id); } }
export async function removeAllAudio() { for (const d of all('downloads')) await removePack(d.id); for (const s of all('sessions')) if (s.generated) patch('sessions', s.id, { generated: undefined }); }

/* ---------- making a new voice track ---------- */
let worker: Worker | null = null; let seq = 0; const waits = new Map<number, [(v: any) => void, (e: Error) => void]>(); let onLoad: (d: number, t: number) => void = () => {};
function kokoro(msg: object): Promise<any> {
  if (!worker) {
    worker = new Worker(new URL('./kokoro.worker.ts', import.meta.url), { type: 'module', name: BASE });
    worker.onmessage = (e) => { const d = e.data; if (d.progress !== undefined) return onLoad(d.progress, d.total); const w = waits.get(d.n); waits.delete(d.n); if (d.error) w?.[1](new Error(d.error)); else w?.[0](d); };
    worker.onerror = () => { const all = [...waits.values()]; waits.clear(); worker = null; all.forEach((w) => w[1](new Error('The on-device voice stopped. This phone may not have enough memory for it.'))); };
  }
  const n = ++seq; return new Promise((a, b) => { waits.set(n, [a, b]); worker!.postMessage({ n, ...msg }); });
}
export const closeNarrator = () => { worker?.terminate(); worker = null; waits.clear(); };
export const engineReady = async () => { try { const c = await caches.open('transformers-cache'); return (await c.keys()).some((k) => k.url.includes('model_quantized')); } catch { return false; } };
export async function removeEngine() { closeNarrator(); await caches.delete('transformers-cache'); await caches.delete('altera-voice-engine'); }

export interface Making { stage: 'engine' | 'voice'; done: number; total: number }
/** Creates and saves narration for text that has no recording. `how` is this device, or your own online service. */
export async function narrate(s: Session, voice: string, how: 'device' | 'cloud', tell: (m: Making) => void, stop: { now: boolean }) {
  const gen = s.segments.filter((x) => isGen(x.pack)); const parts: ArrayBuffer[] = []; const clips: Record<string, [number, number, number]> = {}; let off = 0;
  if (how === 'device') { onLoad = (done, total) => tell({ stage: 'engine', done, total }); try { await kokoro({ kind: 'load' }); } catch (e: any) { throw new Error(navigator.onLine ? e.message : 'The voice generator hasn’t been downloaded yet, so this needs a connection the first time.'); } }
  for (let i = 0; i < gen.length; i++) {
    if (stop.now) return false; tell({ stage: 'voice', done: i, total: gen.length }); let mp3: ArrayBuffer, ms = 0;
    if (how === 'device') ({ mp3, ms } = await kokoro({ kind: 'speak', text: gen[i].text, voice })); else mp3 = await (await import('../ai.ts')).cloudVoice(gen[i].text, voice);
    clips[gen[i].clip] = [off, mp3.byteLength, ms]; off += mp3.byteLength; parts.push(mp3);
  }
  const all8 = new Uint8Array(off); let o = 0; for (const p of parts) { all8.set(new Uint8Array(p), o); o += p.byteLength; }
  const pack = gen[0].pack; await putFile(`g/${pack}`, { buf: all8.buffer, type: 'audio/mpeg', meta: { clips } });
  await put('downloads', { id: `gen/${pack}`, bytes: off, at: new Date().toISOString(), label: s.title }); patch('sessions', s.id, { generated: voice, kept: true }); tell({ stage: 'voice', done: gen.length, total: gen.length }); return true;
}

/* ---------- a short hello from each narrator ---------- */
let sampler: HTMLAudioElement | null = null;
export function playSample(v: string, done: () => void) { sampler?.pause(); sampler = new Audio(`${BASE}audio/samples/${v}.mp3`); sampler.onended = sampler.onerror = done; sampler.play().catch(done); return () => sampler?.pause(); }
/** Keeps the day's two sessions on the phone, if that's switched on. If they change during a download, it checks once more afterwards. */
let readying = false, next: string[] | null = null;
export async function keepReady(ids: string[]) { if (readying) { next = ids; return; } readying = true; try { await getReady(ids); } finally { readying = false; const n = next; next = null; if (n) keepReady(n); } }
async function getReady(ids: string[]) { if (!getSettings().autoDownload || !navigator.onLine || job) return; const ss = ids.map((i) => get('sessions', i)).filter((x): x is Session => !!x); if (!ss.length) return; const v = await narratorFor(ss[0]); const packs = ss.flatMap(packsOf); if (packs.every((p) => hasPack(v, p))) return; await download(packs, v, 'Today’s sessions'); if (jobStore.get()?.error) setJob(null); }
