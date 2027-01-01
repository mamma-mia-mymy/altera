/**
 * Local-first storage. Everything lives in IndexedDB on this device.
 * Records are kept in memory for instant screens and written through on every change.
 */
import { openDB, type IDBPDatabase } from 'idb';
import { useSyncExternalStore } from 'react';
import type { BirthData } from './astro.ts';
import type { AffStyle, CategoryId, Mood } from '../content/parse.ts';

export interface Milestone { id: string; text: string; done?: string }
/** An if-then plan: "If {block}, I'll {then}." */
export interface Plan { block: string; then: string }
export type Timeframe = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annual' | 'life';
export interface Goal {
  id: string; name: string; description: string; category: string; timeframe: Timeframe; start: string; target?: string;
  unit?: string; goalValue?: number; value?: number; progress: number; log: { date: string; progress: number }[];
  milestones: Milestone[]; actions: Milestone[]; habits: string[]; notes: string; status: 'active' | 'paused' | 'done' | 'archived'; doneAt?: string; createdAt: string; plan?: Plan;
}
export interface Habit { id: string; name: string; icon: string; days: number[]; time: 'morning' | 'day' | 'evening'; log: Record<string, true>; createdAt: string; archived?: boolean }
export interface Entry { id: string; date: string; createdAt: string; updatedAt: string; template: string; prompt: string; title: string; text: string; mood?: number; fav?: boolean }
export interface Segment { pack: string; clip: string; text: string; kind: 'intro' | 'beat' | 'deep' | 'bridge' | 'linger' | 'outro' | 'you'; gap: number }
export interface Session {
  id: string; createdAt: string; title: string; cat: CategoryId; cats: CategoryId[]; mood: Mood; intensity: 'light' | 'deep'; length: string; scenes: string[];
  segments: Segment[]; step: string; source: 'library' | 'ai' | 'own' | 'affirmations' | 'guided'; kept?: boolean; fav?: boolean; position?: number; seconds?: number; plays: number; lastPlayed?: string; voice?: string; generated?: string; repeatLines?: number; soft?: boolean;
}
export interface SavedAff { id: string; text: string; cat: CategoryId; style: AffStyle | 'evidence' | 'you' | 'custom'; createdAt: string; origin?: string }
export interface CheckIn { id: string; mood: number; energy: number; word?: string; note?: string; at: string; evening?: { win: string; better: string; at: string } }
export interface Win { id: string; date: string; text: string; kind: 'win' | 'compliment' | 'milestone'; photo?: string }
export interface Chat { id: string; at: string; from: 'me' | 'posy'; text: string; actions?: { label: string; to: string }[]; mood?: string; live?: boolean; ask?: string; note?: boolean }
export interface VisionItem { id: string; createdAt: string; kind: 'photo' | 'words'; text: string; cat: string; photo?: string; tall?: boolean }
export interface DownloadRow { id: string; bytes: number; at: string; label: string }
export interface DayPlan { id: string; focus: string; identity: string; shift: string; challenge: string; question: string; habit: string; actions: { id: string; text: string; done?: boolean; goal?: string; /** Put there by you, from a session. */ added?: boolean; cat?: CategoryId; plan?: Plan }[]; affs: { id: string; text: string; cat: CategoryId }[]; sessionId: string; eveningId: string; message: string; fresh?: boolean; challengeDone?: boolean; routine: Record<string, boolean> }
export interface Playlist { id: string; name: string; items: string[]; createdAt: string }

/** One answer in Posy's Notebook: what was tapped, what was written, when, and when it was last confirmed. */
export interface Note { picks: string[]; own?: string; at: string; ok?: string }

export interface Settings {
  onboarded?: boolean; name: string; birth?: BirthData; companion: string; theme: 'auto' | 'light' | 'night'; focusAreas: string[]; weekdayFocus: Record<number, string>;
  voice: string; rate: number; gap: number; voiceGain: number; ambGain: number; ambience: string; length: string; intensity: 'light' | 'deep'; affStyle: AffStyle; astroOn: boolean;
  routine: { id: string; label: string; part: 'morning' | 'day' | 'evening'; on: boolean; custom?: boolean }[];
  blueprint: Record<string, string>; identity: string; aiUrl: string; aiKey: string; aiOn: boolean; lastBackup?: string; usage: Record<string, string>; installHint?: boolean; autoDownload: boolean; celebrated: Record<string, string>;
  notes: Record<string, Note>; skips: Record<string, string>; askDaily: boolean; askedOn?: string; /** due: just set up, so the tour is offered on Home. */ tour?: 'due' | 'done';
}
export const DEFAULTS: Settings = {
  name: '', companion: 'Posy', theme: 'light', focusAreas: [], weekdayFocus: {}, voice: 'af_heart', rate: 1, gap: 1, voiceGain: 1, ambGain: 0.35, ambience: 'pad', length: 'medium', intensity: 'light', affStyle: 'compliment', astroOn: true,
  routine: [
    { id: 'listen', label: 'Listen to this morning’s session', part: 'morning', on: true }, { id: 'affirm', label: 'Read or hear your affirmations', part: 'morning', on: true }, { id: 'priorities', label: 'Look over three priorities', part: 'morning', on: true },
    { id: 'habits', label: 'Keep your habits', part: 'day', on: true }, { id: 'step', label: 'Take one step on a goal', part: 'day', on: true },
    { id: 'journal', label: 'Write a few lines', part: 'evening', on: true }, { id: 'review', label: 'Close the day', part: 'evening', on: true }, { id: 'night', label: 'Fall asleep to an evening session', part: 'evening', on: true },
  ],
  blueprint: {}, identity: '', aiUrl: '', aiKey: '', aiOn: false, usage: {}, autoDownload: true, celebrated: {}, notes: {}, skips: {}, askDaily: true,
};

export interface Tables { goals: Goal; habits: Habit; journal: Entry; sessions: Session; affs: SavedAff; checkins: CheckIn; wins: Win; chat: Chat; vision: VisionItem; downloads: DownloadRow; days: DayPlan; playlists: Playlist; cache: { id: string; at: string; data: unknown } }
export type Table = keyof Tables;
export const TABLES: Table[] = ['goals', 'habits', 'journal', 'sessions', 'affs', 'checkins', 'wins', 'chat', 'vision', 'downloads', 'days', 'playlists', 'cache'];

let db: IDBPDatabase;
const mem = Object.fromEntries(TABLES.map((t) => [t, new Map<string, any>()])) as Record<Table, Map<string, any>>;
const lists: Partial<Record<Table, any[]>> = {};
let settings: Settings = DEFAULTS;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export let storageError = '';
const guard = (p: Promise<unknown>) => p.catch((e) => { storageError = e?.name === 'QuotaExceededError' ? 'This device is out of storage, so the last change could not be saved. Remove some downloads and try again.' : 'The last change could not be saved on this device.'; console.error(e); emit(); });

export async function openStore() {
  db = await openDB('altera', 1, { upgrade(d) { for (const t of TABLES) d.createObjectStore(t, { keyPath: 'id' }); d.createObjectStore('kv'); d.createObjectStore('blobs'); } });
  await Promise.all(TABLES.map(async (t) => { for (const r of await db.getAll(t)) mem[t].set(r.id, r); }));
  const saved = (await db.get('kv', 'settings')) as Partial<Settings> | undefined;
  settings = { ...DEFAULTS, ...saved };
  navigator.storage?.persist?.().catch(() => {});
}

export const all = <T extends Table>(t: T): Tables[T][] => (lists[t] ??= [...mem[t].values()]);
export const get = <T extends Table>(t: T, id: string): Tables[T] | undefined => mem[t].get(id);
export function put<T extends Table>(t: T, row: Tables[T]) { mem[t].set(row.id, row); lists[t] = undefined; emit(); return guard(db.put(t, row)); }
export function patch<T extends Table>(t: T, id: string, p: Partial<Tables[T]>) { const r = mem[t].get(id); if (r) return put(t, { ...r, ...p }); }
export function del(t: Table, id: string) { mem[t].delete(id); lists[t] = undefined; emit(); return guard(db.delete(t, id)); }
export const useAll = <T extends Table>(t: T) => useSyncExternalStore(subscribe, () => all(t));
export const useRow = <T extends Table>(t: T, id: string) => useSyncExternalStore(subscribe, () => get(t, id));

export const getSettings = () => settings;
export function setSettings(p: Partial<Settings>) { settings = { ...settings, ...p }; emit(); return guard(db.put('kv', settings, 'settings')); }
export const useSettings = () => useSyncExternalStore(subscribe, () => settings);
export const useStorageError = () => useSyncExternalStore(subscribe, () => storageError);
export const clearStorageError = () => { storageError = ''; emit(); };

/* Binary files. Stored as ArrayBuffers, which are the most dependable form in iOS Safari. */
export interface FileRow { buf: ArrayBuffer; type: string; meta?: any }
export const putFile = (id: string, f: FileRow) => db.put('blobs', f, id);
export const getFile = (id: string): Promise<FileRow | undefined> => db.get('blobs', id);
export const delFile = (id: string) => db.delete('blobs', id);
export const fileKeys = async () => (await db.getAllKeys('blobs')) as string[];

/* ---------- backup ---------- */
const b64 = (buf: ArrayBuffer) => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;

export async function exportBackup(): Promise<Blob> {
  const data: any = { app: 'altera', version: 1, exportedAt: new Date().toISOString(), settings: { ...settings, aiKey: '' }, tables: {}, photos: {} };
  for (const t of TABLES) if (t !== 'downloads' && t !== 'cache') data.tables[t] = all(t);
  for (const k of await fileKeys()) if (k.startsWith('photo/')) { const f = (await getFile(k))!; data.photos[k] = { type: f.type, data: b64(f.buf) }; }
  return new Blob([JSON.stringify(data)], { type: 'application/json' });
}

export function readBackup(text: string) {
  let d: any; try { d = JSON.parse(text); } catch { throw new Error('That file isn’t a backup. Choose the .json file ALTERA made for you.'); }
  if (d?.app !== 'altera' || typeof d.tables !== 'object') throw new Error('That file isn’t an ALTERA backup.');
  return d as { exportedAt: string; settings: Partial<Settings>; tables: Record<string, { id: string }[]>; photos?: Record<string, { type: string; data: string }> };
}

export async function restoreBackup(d: ReturnType<typeof readBackup>) {
  const tx = db.transaction([...TABLES, 'blobs', 'kv'], 'readwrite');
  for (const t of TABLES) {
    if (!Array.isArray(d.tables[t])) continue;
    await tx.objectStore(t).clear();
    for (const r of d.tables[t]) if (r && typeof r.id === 'string') await tx.objectStore(t).put(r);
  }
  for (const [k, f] of Object.entries(d.photos ?? {})) await tx.objectStore('blobs').put({ buf: unb64(f.data), type: f.type }, k);
  await tx.objectStore('kv').put({ ...DEFAULTS, ...d.settings, aiKey: settings.aiKey }, 'settings');
  await tx.done;
}
export async function eraseEverything() { const tx = db.transaction([...TABLES, 'blobs', 'kv'], 'readwrite'); for (const t of [...TABLES, 'blobs', 'kv']) await tx.objectStore(t).clear(); await tx.done; }
