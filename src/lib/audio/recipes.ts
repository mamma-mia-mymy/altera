/**
 * Two narrators made by blending the voice model's own voices, then lowering them a little.
 * The recorder (scripts/render-voice.mjs) and the on-device narrator both read this file, so new text sounds like the library.
 */
export interface Recipe { mix: Record<string, number>; pitch: number; speed: number; sounds: [string, string][] }

/** English sounds an Italian speaker tends to change, in the model's phonetic alphabet. */
const ITALIAN: [string, string][] = [['θ', 't'], ['ð', 'd'], ['ɾ', 't'], ['ɹ', 'ɾ'], ['oʊ|O', 'o'], ['eɪ|A', 'e'], ['ɚ', 'eɾ'], ['ɜːɾ?', 'ɛɾ'], ['ɾɾ', 'ɾ'], ['æ', 'a'], ['ᵻ', 'i']];

export const RECIPES: Record<string, Recipe> = {
  jack: { mix: { am_onyx: 0.6, am_michael: 0.4 }, pitch: 0.96, speed: 0.78, sounds: [] },
  luca: { mix: { im_nicola: 0.45, am_onyx: 0.35, am_michael: 0.2 }, pitch: 0.97, speed: 0.8, sounds: ITALIAN },
};

/** Averages the voice files by weight. */
export function blend(files: [Float32Array, number][]) {
  const total = files.reduce((n, [, w]) => n + w, 0); const out = new Float32Array(files[0][0].length);
  for (const [f, w] of files) for (let i = 0; i < out.length; i++) out[i] += (f[i] * w) / total;
  return out;
}
export const accent = (phonemes: string, sounds: Recipe['sounds']) => sounds.reduce((p, [a, b]) => p.replace(new RegExp(a, 'gu'), b), phonemes);
/** Stretches the wave so it sounds lower. Ask for the speech faster by the same amount and the pace stays the same. */
export function lower(x: Float32Array, k: number) {
  if (k === 1) return x; const last = x.length - 1, at = (i: number) => x[i < 0 ? 0 : i > last ? last : i]; const out = new Float32Array(Math.floor(x.length / k));
  for (let i = 0; i < out.length; i++) { const p = i * k, j = Math.floor(p), f = p - j, a = at(j - 1), b = at(j), c = at(j + 1), d = at(j + 2); out[i] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); }
  return out;
}
/** Teaches a loaded voice model the blended narrators. Everyone else is left as they were. */
export function teach(tts: any) {
  const check = tts._validate_voice.bind(tts), tokens = tts.tokenizer, make = tts.generate.bind(tts); let sounds: Recipe['sounds'] = [];
  tts._validate_voice = (v: string) => (RECIPES[v] ? 'a' : check(v)); tts.tokenizer = (p: string, o: object) => tokens(accent(p, sounds), o);
  tts.generate = async (text: string, o: { voice: string; speed: number }) => { const r = RECIPES[o.voice]; sounds = r?.sounds ?? []; const s = await make(text, r ? { ...o, speed: r.speed / r.pitch } : o); return { audio: r ? lower(s.audio, r.pitch) : s.audio }; };
  return tts;
}
