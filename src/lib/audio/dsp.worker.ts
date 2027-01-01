/**
 * Audio worker: synthesises every ambience from scratch and mixes narration with it into one WAV.
 * One finished file means playback carries on with the screen locked, and volume choices work on iPhone
 * (iOS ignores a web page's volume setting, so levels are baked in here).
 */
type Stereo = [Float32Array, Float32Array];
const cache = new Map<string, Stereo>();
const TAU = Math.PI * 2;
const rand = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

function noise(n: number, color: 'white' | 'pink' | 'brown', seed: number) {
  const r = rand(seed), o = new Float32Array(n); let b0 = 0, b1 = 0, b2 = 0, br = 0;
  for (let i = 0; i < n; i++) { const w = r() * 2 - 1; if (color === 'white') o[i] = w * 0.5; else if (color === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; o[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16; } else { br = (br + 0.02 * w) / 1.02; o[i] = br * 3.2; } }
  return o;
}
function biquad(x: Float32Array, rate: number, type: 'lp' | 'hp' | 'bp', f: number, q = 0.707) {
  const w = (TAU * Math.min(f, rate * 0.45)) / rate, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al; let b0, b1, b2;
  if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; } else { b0 = al; b1 = 0; b2 = -al; }
  const A1 = (-2 * c) / a0, A2 = (1 - al) / a0; b0 /= a0; b1 /= a0; b2 /= a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + b1 * x1 + b2 * x2 - A1 * y1 - A2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; }
  return x;
}
/**
 * Adds a sine whose level follows `env`, wrapping past the end so loops have no seam. The wave comes from a rotating
 * pair of numbers and the level is worked out 500 times a second, which is dozens of times cheaper than Math.sin per sample.
 */
function sine([L, R]: Stereo, start: number, count: number, w: number, phase: number, gl: number, gr: number, env: (i: number) => number) {
  const n = L.length, cw = Math.cos(w), sw = Math.sin(w); let s = Math.sin(phase), c = Math.cos(phase), j = ((start % n) + n) % n, e0 = env(0);
  for (let i = 0; i < count; i += 64) {
    const m = Math.min(64, count - i), e1 = env(i + m), de = (e1 - e0) / m; let e = e0;
    for (let k = 0; k < m; k++) { const v = s * e; L[j] += v * gl; R[j] += v * gr; if (++j === n) j = 0; e += de; const t = s * cw + c * sw; c = c * cw - s * sw; s = t; }
    e0 = e1;
  }
}
/** Soft room made of four crossed delay lines. */
function reverb([l, r]: Stereo, rate: number, wet: number, decay = 0.78, damp = 0.35): Stereo {
  const [A, B, C, D] = [0.0437, 0.0531, 0.0677, 0.0793].map((s) => new Float32Array(Math.floor(s * rate))); const n = l.length, g = 1 - damp; let a = 0, b = 0, c = 0, d = 0, fa = 0, fb = 0, fc = 0, fd = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = pass ? 0 : Math.max(0, n - rate * 6); i < n; i++) { // the first pass fills the tail so the loop joins cleanly
    const oa = A[a], ob = B[b], oc = C[c], od = D[d], s = (oa + ob + oc + od) * 0.5, x = l[i] * 0.5, y = r[i] * 0.5;
    fa += ((s - oa) * decay - fa) * g; fb += ((s - ob) * decay - fb) * g; fc += ((s - oc) * decay - fc) * g; fd += ((s - od) * decay - fd) * g;
    A[a] = x + fa; B[b] = y + fb; C[c] = x + fc; D[d] = y + fd;
    if (++a === A.length) a = 0; if (++b === B.length) b = 0; if (++c === C.length) c = 0; if (++d === D.length) d = 0;
    if (pass) { l[i] += (oa + oc) * wet; r[i] += (ob + od) * wet; }
  }
  return [l, r];
}
const PARTS = { pad: [[1, 1], [2, 0.32], [3, 0.12], [1.003, 0.7]], bell: [[1, 1], [2, 0.35], [3.01, 0.18], [4.2, 0.07]], keys: [[1, 1], [2, 0.4], [3, 0.16], [4, 0.07]], bowl: [[1, 1], [2.71, 0.45], [5.15, 0.16], [1.004, 0.8]] };
function note(out: Stereo, rate: number, at: number, freq: number, len: number, vol: number, pan: number, kind: keyof typeof PARTS, det = 0) {
  const N = Math.floor(len * rate), s0 = Math.floor(at * rate), gl = vol * Math.cos((pan + 1) * 0.785), gr = vol * Math.sin((pan + 1) * 0.785);
  for (const [h, a] of PARTS[kind]) {
    if (freq * h > rate * 0.42) continue; const fall = kind === 'bowl' ? (-3.6 * h ** 0.2) / len : (-(kind === 'bell' ? 4.5 : 5) * h ** 0.4) / len, rise = kind === 'bowl' ? 0.05 : 0.006;
    sine(out, s0, N, (TAU * (freq * h + det)) / rate, 0, gl * a, gr * a, kind === 'pad' ? (i) => Math.max(0, Math.sin((Math.PI * i) / N)) ** 1.3 : (i) => Math.min(1, i / rate / rise) * Math.exp((i / rate) * fall));
  }
}
/** Blends the end into the beginning for a seamless loop of filtered noise. */
function seam(x: Float32Array, n: number, f: number) { const o = x.slice(0, n); for (let i = 0; i < f; i++) { const k = i / f; o[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k); } return o; }

const midi = (m: number, a4: number) => a4 * 2 ** ((m - 69) / 12);
function build(id: string, rate: number, sec: number): Stereo {
  const n = Math.floor(rate * sec), F = Math.floor(rate * 3), N = n + F; const r = rand(id.length * 977 + id.charCodeAt(0)); const empty = (): Stereo => [new Float32Array(n), new Float32Array(n)];
  const stereoNoise = (c: 'white' | 'pink' | 'brown', fx: (x: Float32Array) => Float32Array, s = 1): Stereo => [seam(fx(noise(N, c, s * 11)), n, F), seam(fx(noise(N, c, s * 29 + 5)), n, F)];
  const add = (a: Stereo, b: Stereo, g: number | ((t: number, ch: number) => number)) => { for (let c = 0; c < 2; c++) { const x = a[c], y = b[c]; if (typeof g === 'number') for (let i = 0; i < n; i++) x[i] += y[i] * g; else { let e0 = g(0, c); for (let i = 0; i < n; i += 64) { const m = Math.min(64, n - i), e1 = g((i + m) / rate, c), de = (e1 - e0) / m; for (let k = 0; k < m; k++) x[i + k] += y[i + k] * (e0 + de * k); e0 = e1; } } } return a; };
  const cyc = (k: number, t: number, ph = 0) => Math.sin((TAU * Math.round(k * sec) * t) / sec + ph); // whole cycles per loop
  const chords = (prog: number[][], a4: number, kind: 'pad' | 'keys', vol: number) => { const o = empty(); const L = sec / prog.length; prog.forEach((ch, i) => ch.forEach((m, k) => note(o, rate, i * L, midi(m, a4), L * 1.9, vol / ch.length, (k / (ch.length - 1 || 1)) * 1.2 - 0.6, kind, (k % 2 ? 1 : -1) * 0.18))); return o; };
  const rain = (drops = true) => { const o = stereoNoise('pink', (x) => biquad(biquad(x, rate, 'hp', 420), rate, 'lp', 6800), 2); add(o, stereoNoise('brown', (x) => biquad(x, rate, 'lp', 240), 3), 0.25); for (const c of o) for (let i = 0; i < n; i++) c[i] *= 0.62; if (drops) for (let k = 0; k < sec * 26; k++) { const at = Math.floor(r() * n), f = 1500 + r() * 4200, g = 0.012 + r() * r() * 0.10, pan = r(), dl = Math.floor(rate * (0.004 + r() * 0.014)); for (let i = 0; i < dl; i++) { const v = Math.sin((TAU * f * i) / rate) * Math.exp((-i / dl) * 5) * g; const j = (at + i) % n; o[0][j] += v * (1 - pan); o[1][j] += v * pan; } } return o; };
  const sea = () => { const o = empty(); const body = stereoNoise('brown', (x) => biquad(x, rate, 'lp', 520), 4), foam = stereoNoise('pink', (x) => biquad(biquad(x, rate, 'hp', 900), rate, 'lp', 7000), 5); const env = (t: number, c: number) => { const a = (cyc(1 / 9.5, t, c * 0.5) + 1) / 2; return a; }; add(o, body, (t, c) => 0.28 + 0.5 * env(t, c) ** 1.6); add(o, foam, (t, c) => 0.05 + 0.55 * env(t - 0.9, c) ** 4 * (0.75 + 0.25 * cyc(1 / 31, t))); return o; };
  const C = [[48, 55, 60, 64, 71], [45, 52, 60, 64, 67], [41, 53, 57, 60, 64], [43, 50, 59, 62, 69]];
  switch (id) {
    case 'white': return stereoNoise('white', (x) => biquad(x, rate, 'lp', 9000), 6);
    case 'pink': return stereoNoise('pink', (x) => x, 7);
    case 'brown': return stereoNoise('brown', (x) => biquad(x, rate, 'lp', 900), 8);
    case 'rain': return rain();
    case 'ocean': return sea();
    case 'forest': {
      const o = add(empty(), stereoNoise('pink', (x) => biquad(biquad(x, rate, 'bp', 520, 0.5), rate, 'lp', 2600), 9), (t, c) => 0.55 + 0.3 * cyc(1 / 13, t, c) + 0.15 * cyc(1 / 7, t));
      for (let k = 0; k < sec * 0.55; k++) { const at = r() * sec, f0 = 2300 + r() * 2200, pan = r() * 1.8 - 0.9, calls = 2 + Math.floor(r() * 4), far = 0.02 + r() * 0.05, up = r() > 0.5 ? 1 : -1; for (let q = 0; q < calls; q++) { const s0 = Math.floor((at + q * (0.14 + r() * 0.05)) * rate), L = Math.floor(rate * (0.06 + r() * 0.05)); let ph = 0; for (let i = 0; i < L; i++) { const u = i / L; ph += (TAU * (f0 + up * 700 * u + 260 * Math.sin(u * 9))) / rate; const v = Math.sin(ph) * Math.sin(Math.PI * u) ** 1.4 * far; const j = (s0 + i) % n; o[0][j] += v * (0.5 - pan / 2); o[1][j] += v * (0.5 + pan / 2); } } }
      return reverb(o, rate, 0.22);
    }
    case 'night': { const o = add(empty(), stereoNoise('brown', (x) => biquad(x, rate, 'lp', 420), 10), 0.5); for (const [f, k, p, g] of [[4100, 4.3, -0.6, 0.018], [3650, 3.1, 0.7, 0.014], [4700, 5.2, 0.2, 0.008]]) sine(o, 0, n, (TAU * (Math.round(f * sec) / sec)) / rate, 0, g * (1 - p), g * (1 + p), (i) => Math.max(0, cyc(k, i / rate)) ** 3 * (0.6 + 0.4 * cyc(0.11, i / rate, f))); return o; }
    case 'pad': return reverb(chords(C, 440, 'pad', 0.62), rate, 0.5);
    case 'pad432': return reverb(chords(C, 432, 'pad', 0.62), rate, 0.5);
    case 'tone528': { const o = empty(); const f = (k: number) => Math.round(k * sec) / sec; for (const [hz, g, d] of [[528, 0.16, 0], [264, 0.14, 0], [132, 0.10, 0], [528, 0.06, 1]]) for (const ch of [0, 1]) sine(o, 0, n, (TAU * f(hz)) / rate, ch * 0.4, ch ? 0 : g, ch ? g : 0, (i) => 0.72 + 0.28 * cyc(1 / 15, i / rate, d)); return reverb(o, rate, 0.25); }
    case 'bowls': { const o = chords([[36, 43, 48, 55]], 440, 'pad', 0.22); let t = 1; while (t < sec - 2) { const f = [130.8, 196, 261.6, 174.6, 293.7][Math.floor(r() * 5)]; note(o, rate, t, f, 11, 0.15, r() * 1.4 - 0.7, 'bowl'); t += 5 + r() * 5; } return reverb(o, rate, 0.55); }
    case 'romance': { const P = [[41, 48, 57, 60, 64], [43, 50, 59, 62, 65], [40, 47, 55, 59, 62], [45, 52, 60, 64, 67]]; const o = chords(P, 440, 'pad', 0.34); const L = sec / P.length; P.forEach((ch, i) => { for (let b = 0; b < 16; b++) { const m = ch[1 + ((b * 2 + (b >> 2)) % (ch.length - 1))] + (b % 5 === 3 ? 12 : 0); if (r() > 0.22) note(o, rate, i * L + (b * L) / 16 + r() * 0.03, midi(m + 12, 440), 3.6, 0.055 + r() * 0.035, r() * 0.9 - 0.45, 'keys'); } }); return reverb(o, rate, 0.42); }
    case 'musicbox': { const S = [72, 74, 76, 79, 81, 84, 86, 88]; const o = chords([[48, 55, 64], [45, 52, 60], [53, 60, 69], [43, 55, 62]], 440, 'pad', 0.24); let k = 3; for (let t = 0; t < sec - 0.5; t += 0.75) if (r() > 0.34) { k = Math.max(0, Math.min(7, k + Math.round(r() * 4 - 2))); note(o, rate, t + r() * 0.02, midi(S[k], 440), 3, 0.05 + r() * 0.035, r() * 1.2 - 0.6, 'bell'); } return reverb(o, rate, 0.5); }
    case 'focus': { const P = [[38, 50, 57, 64], [38, 50, 55, 62], [36, 48, 55, 64], [43, 50, 59, 62]]; const o = chords(P, 440, 'pad', 0.42); const L = sec / 4; for (let t = 0, i = 0; t < sec; t += 0.5, i++) { const ch = P[Math.floor(t / L) % 4]; note(o, rate, t, midi(ch[1 + (i % 3)] + 12, 440), 1.1, i % 4 === 0 ? 0.05 : 0.028, i % 2 ? 0.4 : -0.4, 'keys'); } add(o, stereoNoise('brown', (x) => biquad(x, rate, 'lp', 300), 12), 0.12); return reverb(o, rate, 0.34); }
    case 'power': { const P = [[36, 48, 55, 64, 67], [43, 50, 59, 62, 67], [45, 52, 60, 64, 69], [41, 53, 60, 65, 69]]; const o = chords(P, 440, 'pad', 0.55); const L = sec / 4; P.forEach((ch, i) => { for (let b = 0; b < 8; b++) note(o, rate, i * L + (b * L) / 8, midi(ch[0] + (b % 2 ? 12 : 0), 440), 2, 0.07, 0, 'keys'); }); return reverb(o, rate, 0.38); }
    case 'dreamrain': return add(reverb(chords(C, 440, 'pad', 0.5), rate, 0.5), rain(), 0.5);
    case 'moonsea': return add(reverb(chords([[41, 48, 57, 64], [36, 48, 55, 64], [45, 52, 60, 67], [43, 50, 59, 62]], 440, 'pad', 0.42), rate, 0.5), sea(), 0.7);
    default: return empty();
  }
}
/** Levels every bed to the same loudness so switching never jumps. */
function bed(id: string, rate: number, sec: number): Stereo {
  const key = `${id}/${rate}/${sec}`; const hit = cache.get(key); if (hit) return hit;
  const s = build(id, rate, sec); let e = 0, pk = 0; for (const c of s) for (let i = 0; i < c.length; i++) { e += c[i] * c[i]; const a = Math.abs(c[i]); if (a > pk) pk = a; }
  const g = Math.min(0.11 / (Math.sqrt(e / (s[0].length * 2)) || 1), 0.85 / (pk || 1)); for (const c of s) for (let i = 0; i < c.length; i++) c[i] *= g;
  if (cache.size > 2) cache.delete(cache.keys().next().value!); cache.set(key, s); return s;
}
function wav(frames: number, rate: number, ch: number) { const b = new ArrayBuffer(44 + frames * ch * 2), v = new DataView(b); const s = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + frames * ch * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, rate, true); v.setUint32(28, rate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, frames * ch * 2, true); return b; }

export type MixJob = { kind: 'mix'; clips: { pcm: Int16Array; at: number }[]; frames: number; rate: number; ambience: string; voiceGain: number; ambGain: number };
export type BedJob = { kind: 'bed'; id: string; rate: number; seconds: number; gain: number };
self.onmessage = (e: MessageEvent<(MixJob | BedJob) & { n: number }>) => {
  const j = e.data;
  try {
    if (j.kind === 'bed') {
      const [l, r] = bed(j.id, j.rate, j.seconds); const b = wav(l.length, j.rate, 2), o = new Int16Array(b, 44); for (let i = 0; i < l.length; i++) { o[i * 2] = l[i] * j.gain * 32767; o[i * 2 + 1] = r[i] * j.gain * 32767; }
      return (self as any).postMessage({ n: j.n, buf: b, peaks: [] }, [b]);
    }
    const amb = j.ambience && j.ambience !== 'none' && j.ambGain > 0 ? bed(j.ambience, j.rate, 64) : null; const ch = amb && j.frames < j.rate * 660 ? 2 : 1; // long sleep sessions are mono to stay light on the phone's memory
     const b = wav(j.frames, j.rate, ch), o = new Int16Array(b, 44);
    const clips = [...j.clips].sort((a, b) => a.at - b.at); let ci = 0;
    const step = Math.floor(j.rate / 12), peaks = new Float32Array(Math.ceil(j.frames / step)); let duck = 1; const fade = j.rate * 2.5; const soft = (x: number) => (x > 0.95 ? 0.95 : x < -0.95 ? -0.95 : x); let env = 0;
    for (let i = 0; i < j.frames; i++) {
      while (ci < clips.length && i >= clips[ci].at + clips[ci].pcm.length) ci++;
      const c = clips[ci]; const v = c && i >= c.at ? (c.pcm[i - c.at] / 32768) * j.voiceGain : 0, a = Math.abs(v); env += (a - env) * (a > env ? 0.02 : 0.00012); duck = 1 - Math.min(0.45, env * 2.2); const p = (i / step) | 0; if (a > peaks[p]) peaks[p] = a;
      if (amb) { const k = i % amb[0].length, g = j.ambGain * duck * Math.min(1, i / fade, (j.frames - i) / fade); if (ch === 2) { o[i * 2] = soft(v + amb[0][k] * g) * 32767; o[i * 2 + 1] = soft(v + amb[1][k] * g) * 32767; } else o[i] = soft(v + (amb[0][k] + amb[1][k]) * 0.5 * g) * 32767; } else o[i] = soft(v) * 32767;
    }
    (self as any).postMessage({ n: j.n, buf: b, peaks }, [b, peaks.buffer]);
  } catch (err) { (self as any).postMessage({ n: j.n, error: String(err) }); }
};
