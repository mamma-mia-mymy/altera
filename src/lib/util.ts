/** Local calendar day as YYYY-MM-DD (never toISOString, which shifts the day in Manila). */
export const dayKey = (d: Date = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k: string, n: number) => { const d = fromKey(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const daysBetween = (a: string, b: string) => Math.round((+fromKey(b) - +fromKey(a)) / 86400000);
export const fmt = (d: Date | string, o: Intl.DateTimeFormatOptions) => (typeof d === 'string' ? (d.length === 10 ? fromKey(d) : new Date(d)) : d).toLocaleDateString('en-US', o);
export const fmtTime = (d: Date | string) => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const clock = (s: number) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(s % 60).padStart(2, '0')}`; };
export const mins = (s: number) => `${Math.max(1, Math.round(s / 60))} min`;
export const bytes = (n: number) => n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

export function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/** Small seeded generator, so one day always produces the same plan. */
export function rng(seed: string) { let a = hash(seed); return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const pick = <T,>(a: readonly T[], r: () => number) => a[Math.floor(r() * a.length)];
export function shuffle<T>(a: readonly T[], r: () => number) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
/** Monday-first start of week */
export const weekStart = (k: string) => { const d = fromKey(k); return addDays(k, -((d.getDay() + 6) % 7)); };
export const dayPart = (d = new Date()) => { const h = d.getHours(); return h < 5 ? 'night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : h < 22 ? 'evening' : 'night'; };
/** Local day of a stored timestamp (timestamps are UTC, so slicing them gives the wrong day in the morning). */
export const dayOf = (iso?: string) => (iso ? dayKey(new Date(iso)) : '');
