/** On-device narrator: turns new text into real MP3 audio without sending it anywhere. */
import { Mp3Encoder } from '@breezystack/lamejs';
import { teach } from './recipes.ts';
const REPO = 'onnx-community/Kokoro-82M-v1.0-ONNX'; const HF = `https://huggingface.co/${REPO}/resolve/main/voices/`;
const engine = new URL('voice-engine/', (self as any).name || location.href).href;
const real = self.fetch.bind(self); // narrator files come from this site, not a CDN
self.fetch = ((u: any, o: any) => { const s = String(u?.url ?? u); return s.startsWith(HF) ? real(engine + s.slice(HF.length), o) : real(u, o); }) as typeof fetch;
let tts: Promise<any> | null = null; const post = (m: any, t: Transferable[] = []) => (self as any).postMessage(m, t);

const load = () => (tts ??= (async () => {
  // @ts-expect-error the browser build has no type entry
  const { KokoroTTS, env } = await import('../../../node_modules/kokoro-js/dist/kokoro.web.js'); env.wasmPaths = engine;
  const files: Record<string, [number, number]> = {};
  return teach(await KokoroTTS.from_pretrained(REPO, { dtype: 'q8', device: 'wasm', progress_callback: (p: any) => { if (p.status === 'progress' && p.total) { files[p.file] = [p.loaded, p.total]; const v = Object.values(files); post({ progress: v.reduce((a, b) => a + b[0], 0), total: Math.max(92e6, v.reduce((a, b) => a + b[1], 0)) }); } } }));
})().catch((e) => { tts = null; throw e; }));

/** The voice model reads about 400 characters at once, so longer passages are split between sentences. */
function chunks(t: string) { const out: string[] = []; for (const s of t.match(/[^.!?…]+[.!?…]+["”’']*\s*|.+$/g) ?? [t]) { if (out.length && (out.at(-1)! + s).length < 380) out[out.length - 1] += s; else out.push(s); } return out.map((s) => s.trim()).filter(Boolean); }

self.onmessage = async (e: MessageEvent) => {
  const { n, kind, text, voice } = e.data;
  try {
    const m = await load(); if (kind === 'load') return post({ n, ok: true });
    const parts: Float32Array[] = []; for (const c of chunks(text)) parts.push((await m.generate(c, { voice, speed: 0.82 })).audio);
    const gap = 24000 * 0.22; const len = parts.reduce((a, p) => a + p.length + gap, -gap); const pcm = new Int16Array(Math.max(1, len)); let o = 0, pk = 0.01;
    for (const p of parts) for (const v of p) { const a = Math.abs(v); if (a > pk) pk = a; } const g = Math.min(1.8, 0.85 / pk);
    for (const p of parts) { for (let i = 0; i < p.length; i++) pcm[o + i] = p[i] * g * 32767; o += p.length + gap; }
    const enc = new Mp3Encoder(1, 24000, 48); const out: Uint8Array[] = []; for (let i = 0; i < pcm.length; i += 1152) { const c = enc.encodeBuffer(pcm.subarray(i, i + 1152)); if (c.length) out.push(new Uint8Array(c)); } const end = enc.flush(); if (end.length) out.push(new Uint8Array(end));
    const size = out.reduce((a, b) => a + b.length, 0); const mp3 = new Uint8Array(size); let q = 0; for (const c of out) { mp3.set(c, q); q += c.length; }
    post({ n, mp3: mp3.buffer, ms: Math.round(pcm.length / 24) }, [mp3.buffer]);
  } catch (err: any) { post({ n, error: err?.message ?? String(err) }); }
};
