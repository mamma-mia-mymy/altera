import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
/** Hash routes, so the app opens correctly from any folder on any static host. */
const read = () => decodeURI(location.hash.replace(/^#/, '')) || '/home';
let path = read(); let depth = 0; const subs = new Set<() => void>(); const scrolls = new Map<string, number>();
export const TABS = ['home', 'sessions', 'blueprint', 'journal', 'profile'];
let lastTab = 'home'; const remember = () => { const r = path.split('/')[1]; if (TABS.includes(r)) lastTab = r; }; remember();
let expect: 'push' | 'tab' | 'pop' | null = null;

let moving: unknown = null;
function show(kind: 'push' | 'pop' | 'tab', plain = false) {
  const el = document.querySelector('.screen'); if (el) scrolls.set(path, el.scrollTop); const next = read(); if (next === path) return;
  if (kind !== 'pop') scrolls.delete(next); document.documentElement.dataset.nav = kind;
  const apply = () => { path = read(); /* not `next`: you may have gone back before the page got to move */ remember(); flushSync(() => subs.forEach((f) => f())); const s = document.querySelector('.screen'); if (s) s.scrollTop = scrolls.get(path) ?? 0; };
  const vt = (document as any).startViewTransition; if (plain || !vt || document.hidden) { apply(); delete document.documentElement.dataset.nav; } else { const t = (moving = vt.call(document, apply)); t.finished.catch(() => {}).then(() => { if (moving === t) delete document.documentElement.dataset.nav; }); t.ready.catch(() => {}); }
}
addEventListener('popstate', (e) => { const k = expect ?? 'pop'; expect = null; if (k === 'pop') depth = Math.max(0, depth - 1); show(k, (e as any).hasUAVisualTransition); });
addEventListener('hashchange', () => { if (read() !== path) show('pop'); });
/** False if that's already where you're going. */
export function go(to: string): boolean {
  if (/^(tel|https):/.test(to)) { location.href = to; return true; }
  const at = read(); /* not `path`, which trails it: going straight back must undo a page change that hasn't been drawn yet */ if (to === at) return false; const tab = TABS.includes(to.slice(1)); if (tab && TABS.includes(at.slice(1))) { history.replaceState(null, '', '#' + to); show('tab'); return true; } depth++; history.pushState(null, '', '#' + to); show(tab ? 'tab' : 'push'); return true;
}
export function replace(to: string) { history.replaceState(null, '', '#' + to); show('push'); }
export function back() { if (depth > 0) { expect = 'pop'; history.back(); } else { history.replaceState(null, '', '#/' + lastTab); show('pop'); } }
export const useRoute = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => path);
export const currentTab = () => lastTab;
/** The screen that's drawn right now, which trails the address while a page is moving. */
export const here = () => path;
