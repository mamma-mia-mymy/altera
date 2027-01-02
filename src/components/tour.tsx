import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { get, setSettings } from '../lib/store.ts';
import { TOUR, type Stop } from '../content/index.ts';
import { buildDay } from '../lib/engine/daily.ts';
import { cx, dayKey, dayPart } from '../lib/util.ts';
import { go, here, useRoute } from '../lib/nav.ts';
import { Button, toast } from './ui.tsx';
import { Posy } from './Posy.tsx';
import { start } from './session.tsx';

/* One light, two uses: the tour for first-timers, and "Show me" in Help, which points at a single thing. */
interface Trip { id: number; stops: Stop[]; one: boolean }
let trip: Trip | null = null; let n = 0; const subs = new Set<() => void>(); const set = (t: Trip | null) => { trip = t; subs.forEach((f) => f()); };
export const useTrip = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => trip);
export const startTour = () => { set({ id: ++n, stops: TOUR, one: false }); go('/home'); };
export const point = (s: Stop) => { set({ id: ++n, stops: [s], one: true }); go(s.to); };

interface Box { x: number; y: number; w: number; h: number; r: number }
const target = (id?: string) => (id ? [...document.querySelectorAll<HTMLElement>(`[data-tip="${id}"]`)].find((e) => e.offsetWidth > 0) : undefined);
const shape = ({ x, y, w, h, r }: Box) => { const k = Math.max(0, Math.min(r, w / 2, h / 2)); return `M${x + k} ${y}h${w - 2 * k}a${k} ${k} 0 0 1 ${k} ${k}v${h - 2 * k}a${k} ${k} 0 0 1 ${-k} ${k}h${2 * k - w}a${k} ${k} 0 0 1 ${-k} ${-k}v${2 * k - h}a${k} ${k} 0 0 1 ${k} ${-k}z`; };
/** Only when it changes: a light that isn't moving shouldn't cost a repaint on every frame. */
const draw = (p: SVGPathElement, d: string) => { if (p.getAttribute('d') !== d) p.setAttribute('d', d); };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The first picture or card inside, or the thing itself, so the light has the same corners. */
const corner = (e: HTMLElement) => { for (const x of [e, ...e.querySelectorAll<HTMLElement>('.cover, .card')].slice(0, 2)) { const r = parseFloat(getComputedStyle(x).borderTopLeftRadius); if (r) return r; } return 18; };

export function Tour({ t }: { t: Trip }) {
  const route = useRoute(); const [stops, setStops] = useState(t.stops); const [i, setI] = useState(t.one ? 0 : -1); const s = i < 0 ? undefined : stops[i]; const last = i === stops.length - 1;
  const root = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), place = useRef<HTMLDivElement>(null), dark = useRef<SVGPathElement>(null), glow = useRef<SVGPathElement>(null), tail = useRef<HTMLElement>(null), lit = useRef<HTMLButtonElement>(null); const el = useRef<HTMLElement | undefined>(undefined); const moved = useRef(0); const [found, setFound] = useState(true);
  const end = (after?: () => void) => { const e = el.current; if (!t.one) setSettings({ tour: 'done' }); set(null); after?.(); if (t.one && !after) requestAnimationFrame(() => (e?.matches('button, a') ? e : e?.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true })); };
  const move = (k: number) => { if (k >= stops.length) return end(); const to = stops[k].to; moved.current = performance.now(); setI(k); go(to); };
  /** Some things are only on Home at certain times, so their stop is left out today. */
  const begin = () => { const has = stops.filter((x) => !x.maybe || target(x.at)); setStops(has); setI(0); };

  // Leaving the screen any other way, such as the phone's back gesture, ends it.
  const there = useRef(false); useEffect(() => { const want = s?.to ?? '/home'; if (route === want) there.current = true; else if (there.current) end(() => {}); }, [route]); useEffect(() => { there.current = route === (s?.to ?? '/home'); }, [i]);
  useEffect(() => { card.current?.focus({ preventScroll: true }); }, [i]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); end(); } else if (!t.one && i >= 0 && e.key === 'ArrowRight' && !last) move(i + 1); else if (!t.one && i > 0 && e.key === 'ArrowLeft') move(i - 1); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });

  useLayoutEffect(() => {
    let raf = 0, before = performance.now(), since = before, hole: Box | null = null, y: number | null = null, scrolled = ''; el.current = undefined; setFound(true);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame); const R = root.current, C = card.current, P = place.current; if (!R || !C || !P) return; const k = calm() ? 1 : 1 - Math.exp(-Math.min(64, now - before) / 75); before = now;
      const W = innerWidth, H = R.clientHeight, safe = parseFloat(getComputedStyle(R).paddingTop) || 0; const tabs = document.querySelector<HTMLElement>('.tabs:not(.off)'); const floor = tabs ? tabs.getBoundingClientRect().top : H - 12; const ch = C.offsetHeight;
      const e = here() === s?.to && !document.documentElement.dataset.nav ? target(s?.at) : undefined; if (e !== el.current) { el.current = e; hole = null; } if (e && !found) setFound(true); if (s?.at && !e && now - since > 2600) setFound(false);
      let want: Box | null = null;
      if (e) {
        const b = e.getBoundingClientRect(); const row = e.matches('.hscroll') ? getComputedStyle(e) : null; const t0 = b.top + (row ? parseFloat(row.paddingTop) - 6 : 0), b0 = b.bottom - (row ? parseFloat(row.paddingBottom) - 6 : 0); const page = e.closest<HTMLElement>('.screen');
        if (page && !e.closest('.bar') && scrolled !== `${H} ${ch}`) { // once it's here, and again if the phone turns
          scrolled = `${H} ${ch}`; const over = Math.max(0, b0 + 18 + ch + 10 - floor); const by = t0 - over < safe + 62 ? t0 - safe - 62 : over; if (Math.abs(by) > 1) page.scrollTo({ top: page.scrollTop + by, behavior: calm() ? 'auto' : 'smooth' }); }
        const p = e.closest('.bar') ? 3 : 6; const top = Math.max(safe + 4, t0 - p), bottom = Math.min(floor - 6, b0 + p), left = Math.max(5, b.left - p), right = Math.min(W - 5, b.right + p); want = { x: left, y: top, w: Math.max(0, right - left), h: Math.max(0, bottom - top), r: corner(e) + p };
      }
      if (want) { hole ??= { x: want.x - 22, y: want.y - 22, w: want.w + 44, h: want.h + 44, r: want.r + 22 }; for (const a of ['x', 'y', 'w', 'h', 'r'] as const) hole[a] = Math.abs(want[a] - hole[a]) < 0.4 ? want[a] : hole[a] + (want[a] - hole[a]) * k; }
      const tab = !t.one && s ? tabs?.querySelector('.tabrow [aria-current]')?.getBoundingClientRect() : undefined; const around = `M0 0H${W}V${H}H0z`; const spot = hole ? shape(hole) : ''; draw(dark.current!, around + spot + (tab && want ? shape({ x: tab.x, y: tab.y, w: tab.width, h: tab.height, r: 99 }) : '')); draw(glow.current!, spot);
      if (lit.current) Object.assign(lit.current.style, want ? { display: 'block', transform: `translate(${want.x}px, ${want.y}px)`, width: `${want.w}px`, height: `${want.h}px` } : { display: 'none' });
      // The card sits under the light if it fits, above it if it doesn't, and in the middle when there's nothing to point at.
      const under = want ? want.y + want.h + 16 : 0; const below = !!want && under + ch <= floor - 4; const above = !!want && !below && want.y - 16 - ch >= safe + 6; const to = !want ? (H - ch) / 2 : below ? under : above ? want.y - 16 - ch : Math.max(safe + 8, floor - ch - 8);
      if (s?.at && !want && now - since < 2600) { P.style.opacity = '0'; y = null; } else { y = y === null ? to + (calm() ? 0 : below ? 14 : -14) : Math.abs(to - y) < 0.4 ? to : y + (to - y) * k; P.style.opacity = '1'; P.style.transform = `translateY(${y}px)`; }
      if (tail.current) { const c = C.getBoundingClientRect(); tail.current.style.display = below || above ? 'block' : 'none'; if (want) { tail.current.style.left = `${Math.min(c.width - 34, Math.max(20, want.x + want.w / 2 - c.left - 9))}px`; tail.current.style.top = below ? '-7px' : 'auto'; tail.current.style.bottom = below ? 'auto' : '-7px'; } }
    };
    raf = requestAnimationFrame(frame); return () => cancelAnimationFrame(raf);
  }, [i, stops]);

  const late = ['evening', 'night'].includes(dayPart()); const today = last && !t.one ? get('sessions', (({ sessionId, eveningId }) => (late ? eveningId : sessionId))(get('days', dayKey()) ?? buildDay())) : undefined;
  const hello = i < 0; const title = hello ? 'Shall I show you around?' : s!.title; const text = hello ? 'It takes about a minute, and you can stop whenever you like.' : s!.text;
  return <div ref={root} className="tour" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
    <svg className="absolute inset-0 h-full w-full" aria-hidden><path ref={dark} fillRule="evenodd" className="shade" /><path ref={glow} className="ring" /></svg>
    <button ref={lit} aria-hidden tabIndex={-1} className="absolute left-0 top-0 hidden rounded-[20px]" onClick={() => { const e = el.current; if (!t.one) { if (performance.now() - moved.current < 600) return; /* a double tap */ return last ? end() : move(i + 1); } end(() => {}); (e?.matches('button, a') ? e : null)?.click(); }} />
    <div ref={place} className="pointer-events-none absolute inset-x-0 top-0 flex justify-center px-4" style={{ opacity: 0 }}>
      <div ref={card} role="dialog" aria-modal="true" aria-labelledby="tour-t" aria-describedby="tour-x" tabIndex={-1} className="pointer-events-auto relative w-full max-w-[400px] rounded-[26px] bg-card p-5 max-[359px]:p-4 shadow-[0_18px_50px_-10px_rgb(40_8_28/.55)] outline-none">
        <i ref={tail} className="absolute hidden h-[18px] w-[18px] rotate-45 rounded-[4px] bg-card" aria-hidden />
        <div key={i} className={cx('noscroll relative -mx-1 max-h-[calc(100dvh-240px)] overflow-y-auto px-1', i >= 0 && 'rise')}>
          {hello ? <div className="text-center"><div className="-mt-1 flex justify-center"><Posy mood="happy" size={118} hop={1} /></div><h2 id="tour-t" className="t-1 mt-3">{title}</h2><p id="tour-x" className="t-body mt-2 text-ink2">{text}</p></div>
            : <div className="flex items-start gap-3.5"><Posy mood={s!.face} size={62} className="-ml-1 mt-0.5 max-[359px]:hidden" /><div className="min-w-0 flex-1"><h2 id="tour-t" className={cx('t-3', !t.one && 'pr-8')}>{title}</h2><p id="tour-x" className="t-body mt-1 text-ink2">{found || !t.one ? text : 'It isn’t on the screen right now, but this is the right place.'}</p></div></div>}
        </div>
        {hello ? <div className="mt-5 grid gap-1"><Button wide onClick={begin}>Show me</Button><Button wide small kind="plain" onClick={() => { end(); toast('The tour stays in Help, at the top of Home'); }}>Not now</Button></div>
          : t.one ? <div className="mt-3 flex justify-end"><Button small kind="soft" onClick={() => end()}>Got it</Button></div>
          : last ? <div className="mt-4 grid gap-1">{today && <Button wide onClick={() => end(() => start(today))}>Play my {late ? 'session for tonight' : 'first session'}</Button>}<div className="flex items-center justify-between"><Back onClick={() => move(i - 1)} /><Button small kind="plain" onClick={() => end()}>I’ll look around first</Button></div></div>
          : <div className="mt-3.5 flex items-center gap-2"><span className="t-foot num flex-1 text-ink2">{i + 1} of {stops.length}</span>{i > 0 && <Back onClick={() => move(i - 1)} />}<Button small onClick={() => move(i + 1)}>Next</Button></div>}
        {!hello && !t.one && <button className="round absolute right-1.5 top-1.5 text-ink3" aria-label="End the tour" onClick={() => end()}><X size={19} /></button>}
      </div>
    </div>
  </div>;
}
const Back = ({ onClick }: { onClick: () => void }) => <button className="round press text-tint" aria-label="Previous" onClick={onClick}><ArrowLeft size={21} /></button>;
