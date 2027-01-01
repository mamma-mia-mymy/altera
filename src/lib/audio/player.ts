/**
 * One player for everything. It builds a single finished track (voice + pauses + ambience) and plays it through
 * a normal audio element, which is what lets iPhone keep going with the screen locked.
 */
import { useSyncExternalStore } from 'react';
import { get, getSettings, patch, put, setSettings, type Session } from '../store.ts';
import { catOf } from '../../content/index.ts';
import { clipsFor, narratorFor, savedVoice } from './voices.ts';
import { ambOf } from './ambience.ts';
import type { MixJob, BedJob } from './dsp.worker.ts';

export interface Cue { t: number; end: number; seg: number }
export interface PlayerState {
  kind: 'none' | 'session' | 'ambience'; session?: Session; ambience?: string; title: string; subtitle: string; art: string; voice: string;
  status: 'idle' | 'loading' | 'ready' | 'error'; error: string; playing: boolean; time: number; duration: number; cues: Cue[]; peaks: Float32Array; seg: number;
  repeat: boolean; sleep: { at?: number; end?: boolean; label: string } | null; queue: string[]; finished: number;
}
const RATE = 24000;
let st: PlayerState = { kind: 'none', title: '', subtitle: '', art: 'love', voice: 'af_heart', status: 'idle', error: '', playing: false, time: 0, duration: 0, cues: [], peaks: new Float32Array(), seg: 0, repeat: false, sleep: null, queue: [], finished: 0 };
const subs = new Set<() => void>(); const set = (p: Partial<PlayerState>) => { st = { ...st, ...p }; subs.forEach((f) => f()); };
export const playerState = () => st;
export const usePlayer = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => st);

const audio = new Audio(); audio.preload = 'auto'; (audio as any).playsInline = true; (audio as any).preservesPitch = true;
let url = ''; let token = 0; let decoded: { id: string; voice: string; pcm: Int16Array[] } | null = null; let unlocked = false; let saveAt = 0;

/* A tap must start sound immediately on iOS. Playing a moment of silence first keeps permission while the real track is prepared. */
const SILENCE = (() => { const n = 2400, b = new Uint8Array(44 + n); const v = new DataView(b.buffer); [[0, 'RIFF'], [8, 'WAVEfmt '], [36, 'data']].forEach(([o, s]) => [...(s as string)].forEach((c, i) => v.setUint8((o as number) + i, c.charCodeAt(0)))); v.setUint32(4, 36 + n, true); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 24000, true); v.setUint32(28, 48000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); v.setUint32(40, n, true); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); })();
export function unlock() { if (unlocked || st.status === 'ready') return; unlocked = true; audio.src = SILENCE; audio.play().catch(() => { unlocked = false; }); }

let worker: Worker | null = null, n = 0; const waits = new Map<number, [(r: any) => void, (e: Error) => void]>();
function dsp(job: MixJob | BedJob, move: Transferable[] = []): Promise<{ buf: ArrayBuffer; peaks: Float32Array }> {
  if (!worker) { worker = new Worker(new URL('./dsp.worker.ts', import.meta.url), { type: 'module' }); worker.onmessage = (e) => { const w = waits.get(e.data.n); waits.delete(e.data.n); if (e.data.error) w?.[1](new Error(e.data.error)); else w?.[0](e.data); }; }
  return new Promise((a, b) => { waits.set(++n, [a, b]); worker!.postMessage({ ...job, n }, move); });
}

async function decode(bufs: ArrayBuffer[]): Promise<Int16Array[]> {
  const OC = window.OfflineAudioContext ?? (window as any).webkitOfflineAudioContext; const ctx: OfflineAudioContext = new OC(1, 1, RATE); const out: Int16Array[] = new Array(bufs.length); let i = 0;
  const one = (b: ArrayBuffer) => new Promise<AudioBuffer>((ok, no) => { const p = ctx.decodeAudioData(b.slice(0), ok, no); (p as any)?.catch?.(() => {}); });
  await Promise.all([0, 1, 2, 3].map(async () => { while (i < bufs.length) { const k = i++; if (!bufs[k].byteLength) { out[k] = new Int16Array(0); continue; } const a = await one(bufs[k]); const f = a.getChannelData(0); const o = new Int16Array(f.length); for (let j = 0; j < f.length; j++) o[j] = Math.max(-1, Math.min(1, f[j])) * 32767; out[k] = o; } }));
  return out;
}

/** Every line of a session as sound. If the connection drops, a narrator already saved on the phone steps in. */
async function linesOf(s: Session) {
  const voice = await narratorFor(s); if (decoded?.id === s.id && decoded.voice === voice) return decoded;
  try { return { id: s.id, voice, pcm: await decode(await clipsFor(s, voice)) }; } catch (e) { const v = savedVoice(s); if (!v || v === voice) throw e; return { id: s.id, voice: v, pcm: await decode(await clipsFor(s, v)) }; }
}

async function buildSession(s: Session, my: number, ahead = false) {
  const lines = await linesOf(s); if (my !== token) return; if (!ahead) decoded = lines; const voice = lines.voice;
  const o = getSettings(); const cues: Cue[] = []; const clips: MixJob['clips'] = []; let t = Math.floor(RATE * 1.6); const last = s.segments.length - 1;
  for (let r = 0; r < (s.repeatLines ?? 1); r++) s.segments.forEach((g, i) => { if (r && g.kind === 'intro') return; if (r < (s.repeatLines ?? 1) - 1 && g.kind === 'outro') return; const pcm = lines.pcm[i]; if (!pcm.length) return; clips.push({ pcm, at: t }); cues.push({ t: t / RATE, end: (t + pcm.length) / RATE, seg: i }); t += pcm.length + Math.floor(RATE * (i === last ? 0 : g.gap * o.gap)); });
  const frames = t + RATE * (s.length === 'sleep' ? 24 : o.ambience === 'none' ? 1 : 6);
  const r = await dsp({ kind: 'mix', clips, frames, rate: RATE, ambience: o.ambience, voiceGain: o.voiceGain * (s.soft ? 0.13 : 1), ambGain: o.ambGain }); return { ...r, cues, duration: frames / RATE, voice };
}

function swap(buf: ArrayBuffer, at: number, play: boolean) {
  const old = url; url = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })); audio.src = url; audio.defaultPlaybackRate = audio.playbackRate = st.kind === 'ambience' ? 1 : getSettings().rate; audio.loop = st.kind === 'ambience' || st.repeat;
  if (at > 0.5) { const go = () => { audio.currentTime = Math.min(at, (audio.duration || at + 1) - 0.5); }; if (audio.readyState >= 1) go(); else audio.addEventListener('loadedmetadata', go, { once: true }); }
  if (old) setTimeout(() => URL.revokeObjectURL(old), 4000);
  if (play) return audio.play().catch((e) => { if (e.name !== 'AbortError') set({ playing: false }); });
}

/* The next session in a playlist is made while this one is still playing. A locked iPhone may pause the app as soon as the sound stops. */
type Built = NonNullable<Awaited<ReturnType<typeof buildSession>>>;
let ahead: { id: string; mix: string; built?: Built } | null = null;
const mixKey = () => { const o = getSettings(); return [o.voice, o.ambience, o.gap, o.voiceGain, o.ambGain].join(); };
function prepareNext() {
  const s = st.queue[0] && get('sessions', st.queue[0]); if (!s || (ahead?.id === s.id && ahead.mix === mixKey())) return;
  const a: NonNullable<typeof ahead> = (ahead = { id: s.id, mix: mixKey() }); buildSession(s, token, true).then((b) => { a.built = b; }).catch(() => {});
}
function takeNext(id: string) { const a = ahead; ahead = null; return a?.id === id && a.mix === mixKey() ? a.built : undefined; }

const fail = (e: any) => set({ status: 'error', playing: false, error: e?.message && !/decode|undefined|null|object/i.test(e.message) ? e.message : 'This session couldn’t be prepared. Try again, or remove and download it again.' });

export async function playSession(s: Session, o: { from?: number; autoplay?: boolean; queue?: string[]; built?: Built } = {}) {
  const same = st.kind === 'session' && st.session?.id === s.id && st.status === 'ready'; if (same && o.from === undefined) { if (o.autoplay !== false) toggle(true); return; }
  if (o.autoplay !== false && !o.built) { audio.pause(); unlocked = false; unlock(); }
  const my = ++token; put('sessions', s); const from = o.from ?? (s.position && s.seconds && s.position < s.seconds - 15 ? s.position : 0);
  set({ kind: 'session', session: s, ambience: undefined, title: s.title, subtitle: s.source === 'affirmations' ? 'Affirmations' : catOf(s.cat).name, art: s.cat, status: 'loading', error: '', playing: false, time: from, duration: s.seconds ?? 0, cues: [], seg: 0, peaks: new Float32Array(), queue: o.queue ?? st.queue.filter((q) => q !== s.id) });
  try { const b = o.built ?? await buildSession(s, my); if (!b || my !== token) return; set({ status: 'ready', duration: b.duration, cues: b.cues, peaks: b.peaks, voice: b.voice }); patch('sessions', s.id, { seconds: b.duration }); await swap(b.buf, from, o.autoplay !== false); media(); } catch (e) { if (my === token) { decoded = null; fail(e); } }
}

/** Remixes with new levels, pauses or narrator, and carries on from the same sentence. */
let remixTimer = 0;
export function remix(now = false) {
  if (st.kind === 'ambience' && st.ambience) { clearTimeout(remixTimer); remixTimer = window.setTimeout(() => playAmbience(st.ambience!, audio.currentTime, st.playing), 180); return; }
  if (st.kind !== 'session' || !st.session) return; clearTimeout(remixTimer);
  remixTimer = window.setTimeout(async () => {
    const my = ++token; const k = st.cues.findIndex((c) => c.end > audio.currentTime); const cue = st.cues[k]; const into = cue ? Math.max(-0.5, audio.currentTime - cue.t) : 0; const was = st.playing;
    try { const b = await buildSession(get('sessions', st.session!.id) ?? st.session!, my); if (!b || my !== token) return; const at = k >= 0 && b.cues[k] ? Math.max(0, b.cues[k].t + into * (b.voice === st.voice ? 1 : 0)) : 0; set({ status: 'ready', duration: b.duration, cues: b.cues, peaks: b.peaks, voice: b.voice }); await swap(b.buf, at, was); } catch (e) { if (my === token) fail(e); }
  }, now ? 0 : 260);
}

export async function playAmbience(id: string, from = 0, autoplay = true) {
  const a = ambOf(id)!; if (st.kind === 'ambience' && st.ambience === id && st.status === 'ready' && !from && autoplay) return toggle(true);
  if (autoplay && !from) { audio.pause(); unlocked = false; unlock(); } const my = ++token; decoded = null;
  if (st.ambience !== id) set({ kind: 'ambience', session: undefined, ambience: id, title: a.name, subtitle: a.about, art: a.art, status: 'loading', error: '', playing: false, time: 0, duration: 0, cues: [], seg: 0, peaks: new Float32Array(), queue: [] });
  try { const b = await dsp({ kind: 'bed', id, rate: 32000, seconds: id === 'musicbox' || id === 'romance' || id === 'forest' || id === 'bowls' ? 180 : 120, gain: Math.min(2.4, getSettings().ambGain * 4) }); if (my !== token) return; set({ status: 'ready', duration: 0 }); await swap(b.buf, from, autoplay); media(); } catch (e) { if (my === token) fail(e); }
}

export function toggle(on = !st.playing) { if (st.status !== 'ready') return; if (on) audio.play().catch(() => set({ playing: false })); else audio.pause(); }
export function seek(t: number) { if (st.status !== 'ready' || st.kind !== 'session') return; audio.currentTime = Math.max(0, Math.min(t, st.duration - 0.2)); set({ time: audio.currentTime, seg: segAt(audio.currentTime) }); }
export const skip = (d: number) => seek(audio.currentTime + d);
export function stop() { token++; audio.pause(); audio.removeAttribute('src'); audio.load(); unlocked = false; decoded = null; remember(); set({ kind: 'none', session: undefined, ambience: undefined, status: 'idle', playing: false, sleep: null, queue: [] }); if ('mediaSession' in navigator) navigator.mediaSession.metadata = null; }
export function setRate(r: number) { setSettings({ rate: r }); if (st.kind === 'session') audio.defaultPlaybackRate = audio.playbackRate = r; }
export function setRepeat(r: boolean) { set({ repeat: r }); if (st.kind === 'session') audio.loop = r; }
export function setSleep(m: number | 'end' | null) { set({ sleep: m === null ? null : m === 'end' ? { end: true, label: 'End of session' } : { at: Date.now() + m * 60000, label: `${m} minutes` } }); if (m === 'end') setRepeat(false); }
export const setQueue = (q: string[]) => set({ queue: q });
const segAt = (t: number) => { let k = 0; for (let i = 0; i < st.cues.length; i++) if (st.cues[i].t <= t + 0.15) k = i; return k; };
function remember() { if (st.kind === 'session' && st.session && st.duration) patch('sessions', st.session.id, { position: audio.currentTime || st.time }); }

audio.addEventListener('play', () => { if (audio.src !== SILENCE) { set({ playing: true }); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing'; } });
audio.addEventListener('pause', () => { if (audio.src !== SILENCE) { set({ playing: false }); remember(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'; } });
audio.addEventListener('timeupdate', () => {
  if (audio.src === SILENCE || st.status !== 'ready') return; const t = audio.currentTime; set({ time: t, seg: segAt(t) }); const s = st.session;
  if (st.sleep?.at && Date.now() >= st.sleep.at) { const speaking = st.cues.some((c) => t >= c.t && t < c.end); if (!speaking || Date.now() > st.sleep.at + 45000) { audio.pause(); set({ sleep: null }); } }
  if (s && Math.abs(t - saveAt) > 5) { saveAt = t; remember(); try { navigator.mediaSession?.setPositionState?.({ duration: st.duration, position: Math.min(t, st.duration), playbackRate: audio.playbackRate }); } catch { /* not supported */ } }
  if (s && t > st.duration * 0.8) counted(s.id);
  if (s && !st.repeat && !st.sleep?.end && st.duration - t < 45 * audio.playbackRate) prepareNext();
});
let lastCounted = ''; function counted(id: string) { const k = id + token; if (k === lastCounted) return; lastCounted = k; const s = get('sessions', id); if (s) patch('sessions', id, { plays: s.plays + 1, lastPlayed: new Date().toISOString() }); }
audio.addEventListener('ended', () => {
  if (audio.src === SILENCE || st.status !== 'ready' || st.kind !== 'session') return; const s = st.session!; patch('sessions', s.id, { position: 0 }); set({ playing: false, time: 0, seg: 0, finished: st.finished + 1 });
  if (st.sleep?.end) { set({ sleep: null }); return; } const next = st.queue[0]; const nx = next && get('sessions', next); if (nx) playSession(nx, { from: 0, queue: st.queue.slice(1), built: takeNext(nx.id) });
});
audio.addEventListener('error', () => { if (audio.src && audio.src !== SILENCE && audio.src.startsWith('blob:') && st.status === 'ready') fail(new Error('Playback stopped unexpectedly. Press play to try again.')); });

function media() {
  if (!('mediaSession' in navigator)) return; const art = new URL(`art/${st.art}.webp`, document.baseURI).href;
  navigator.mediaSession.metadata = new MediaMetadata({ title: st.title, artist: 'ALTERA', album: st.subtitle, artwork: [{ src: art, sizes: '800x1000', type: 'image/webp' }] });
  const h = (a: MediaSessionAction, f: ((d: any) => void) | null) => { try { navigator.mediaSession.setActionHandler(a, f); } catch { /* not supported */ } }; const ses = st.kind === 'session';
  h('play', () => toggle(true)); h('pause', () => toggle(false)); h('seekbackward', ses ? () => skip(-15) : null); h('seekforward', ses ? () => skip(15) : null); h('seekto', ses ? (d) => seek(d.seekTime) : null); h('nexttrack', ses && st.queue.length ? () => { const nx = get('sessions', st.queue[0]); if (nx) playSession(nx, { from: 0, queue: st.queue.slice(1) }); } : null);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); }); addEventListener('pagehide', remember);

/* The phone's own voice: an instant extra for reading text aloud. It can't be saved as a file. */
export const systemVoice = { ok: 'speechSynthesis' in window, speak(text: string, done?: () => void) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 0.92 * getSettings().rate; const v = speechSynthesis.getVoices().filter((x) => x.lang.startsWith('en')); const best = v.find((x) => /premium|enhanced|samantha|ava|zoe/i.test(x.name)) ?? v[0]; if (best) u.voice = best; u.onend = u.onerror = () => done?.(); speechSynthesis.speak(u); }, stop() { if ('speechSynthesis' in window) speechSynthesis.cancel(); } };
if (import.meta.env.DEV || location.search.includes('test')) (window as any).__player = { state: playerState, audio };
