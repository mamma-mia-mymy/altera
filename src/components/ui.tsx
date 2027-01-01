import { createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import { back } from '../lib/nav.ts';
import { clamp, cx } from '../lib/util.ts';

export const artUrl = (id: string, small = false) => `./art/${id}${small ? '-s' : ''}.webp`;
type Kids = { children?: ReactNode };

/* ---------- screen ---------- */
export function Screen({ title, sub, art, back: canBack, right, children, hero, footer, pad = true, label }: Kids & { title?: string; sub?: ReactNode; art?: string; back?: boolean; right?: ReactNode; hero?: ReactNode; footer?: ReactNode; pad?: boolean; label?: string }) {
  const [on, setOn] = useState(false); const mark = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = mark.current; if (!el) return; const io = new IntersectionObserver(([e]) => setOn(!e.isIntersecting), { root: el.closest('.screen'), rootMargin: '-56px 0px 0px' }); io.observe(el); return () => io.disconnect(); }, [title, hero]);
  return (
    <main className="screen" aria-label={label ?? title}>
      {art && <div className="sky" style={{ backgroundImage: `url(${artUrl(art, true)})` }} />}
      <div className="page relative flex min-h-full flex-col">
        <header className={cx('bar', on && 'on', !title && !hero && 'fixed-title')}>
          <div>{canBack && <button className="round glass press" aria-label="Back" onClick={back}><ChevronLeft size={24} className="-ml-0.5" /></button>}</div>
          <div className="ttl t-head max-w-[52vw] truncate text-center" aria-hidden={!!title}>{label ?? title}</div>
          <div className="flex items-center justify-end gap-2">{right}</div>
        </header>
        {hero ? <div ref={mark}>{hero}</div> : title && <div ref={mark} className={cx('gutter pb-4', canBack ? 'pt-2' : '-mt-11 pt-3')}><h1 className={cx('t-large', !canBack && !!right && 'pr-24')}>{title}</h1>{sub && <div className="t-sub mt-1 text-ink2">{sub}</div>}</div>}{!hero && !title && <div ref={mark} className="pointer-events-none absolute top-[60px] h-px w-px" />}
        <div className={cx('grow', pad && 'pb-48')}>{children}</div>
        {footer}
      </div>
    </main>
  );
}
export function Section({ title, more, onMore, children, className, tip }: Kids & { title?: string; more?: string; onMore?: () => void; className?: string; tip?: string }) {
  return <section className={cx('mt-9', className)}>{title && <div className="gutter mb-3 flex items-baseline justify-between gap-4"><h2 className="t-2">{title}</h2>{more && <button data-tip={tip} className="t-sub press -my-2 shrink-0 py-2 font-medium text-tint" onClick={onMore}>{more}</button>}</div>}{children}</section>;
}

/* ---------- lists ---------- */
export function List({ header, footer, children, className, tip }: Kids & { header?: string; footer?: ReactNode; className?: string; tip?: string }) {
  return <section className={cx('gutter mt-7', className)}>{header && <h2 className="t-foot mb-2 px-4 font-medium text-ink2">{header}</h2>}<div data-tip={tip} className="card overflow-hidden [&>*+*]:relative [&>*+*]:before:absolute [&>*+*]:before:left-4 [&>*+*]:before:right-0 [&>*+*]:before:top-0 [&>*+*]:before:h-px [&>*+*]:before:bg-line">{children}</div>{footer && <p className="t-foot mt-2 px-4 text-ink2">{footer}</p>}</section>;
}
export function Row({ icon: I, tone, lead, title, detail, value, onClick, right, chevron, danger, className, tip }: { icon?: LucideIcon; tone?: string; lead?: ReactNode; title: ReactNode; detail?: ReactNode; value?: ReactNode; onClick?: () => void; right?: ReactNode; chevron?: boolean; danger?: boolean; className?: string; /** What the tour and Help call this, so they can point at it. */ tip?: string }) {
  const body = <>{lead}{I && <I size={21} strokeWidth={1.9} className="shrink-0" style={{ color: `var(--${tone ?? 'tint'})` }} />}<span className="min-w-0 flex-1"><span className={cx('t-body block', danger && 'text-tint')}>{title}</span>{detail && <span className="t-foot mt-0.5 block text-ink2">{detail}</span>}</span>{value !== undefined && <span className="t-body max-w-[48%] shrink-0 truncate text-ink2">{value}</span>}{right}{(chevron ?? (!!onClick && !right)) && <ChevronRight size={17} className="-mr-1 shrink-0 text-ink3" />}</>;
  const c = cx('flex min-h-[52px] w-full items-center gap-3.5 px-4 py-3 text-left', className);
  return onClick && !right ? <button data-tip={tip} className={cx(c, 'active:bg-fill transition-colors')} onClick={onClick}>{body}</button> : onClick ? <div data-tip={tip} className={c}><button className="contents" onClick={onClick}>{lead}{I && <I size={21} strokeWidth={1.9} className="shrink-0" style={{ color: `var(--${tone ?? 'tint'})` }} />}<span className="min-w-0 flex-1 text-left"><span className="t-body block">{title}</span>{detail && <span className="t-foot mt-0.5 block text-ink2">{detail}</span>}</span></button>{right}</div> : <div data-tip={tip} className={c}>{body}</div>;
}
export function Field({ label, children }: Kids & { label: string }) { return <label className="flex min-h-[52px] items-center justify-between gap-4 px-4 py-3"><span className="t-body shrink-0">{label}</span><span className="t-body flex min-w-0 flex-1 justify-end text-ink2 [&_input]:w-full [&_input]:text-right">{children}</span></label>; }
export function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) { return <button role="switch" aria-checked={on} aria-label={label} className="switch" onClick={() => set(!on)}><i /></button>; }
export function Tick({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) { return <button role="checkbox" aria-checked={on} aria-label={label} className="-m-2.5 p-2.5" onClick={(e) => { e.stopPropagation(); onClick(); }}><span className={cx('tick', on && 'on')}><Check size={16} strokeWidth={3} /></span></button>; }
export function Slide({ value, min, max, step, set, label }: { value: number; min: number; max: number; step: number; set: (n: number) => void; label: string }) { return <input type="range" aria-label={label} min={min} max={max} step={step} value={value} style={{ '--p': `${((value - min) / (max - min)) * 100}%` } as CSSProperties} onChange={(e) => set(+e.target.value)} />; }

/* ---------- buttons ---------- */
export function Button({ kind = 'fill', icon: I, children, onClick, disabled, wide, small, type = 'button', label }: Kids & { kind?: 'fill' | 'soft' | 'glass' | 'plain' | 'white' | 'veil'; icon?: LucideIcon; onClick?: () => void; disabled?: boolean; wide?: boolean; small?: boolean; type?: 'button' | 'submit'; label?: string }) {
  const k = { fill: 'bg-tint text-on', soft: 'bg-tintsoft text-tint', glass: 'glass text-ink', plain: 'text-tint', white: 'bg-white text-[#a8325d]', veil: 'bg-white/22 text-white' }[kind];
  return <button type={type} aria-label={label} disabled={disabled} onClick={onClick} className={cx('press inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold', k, small ? 't-sub min-h-[44px] px-4.5' : 't-body min-h-[52px] px-6', wide && 'w-full')}>{I && <I size={small ? 17 : 19} strokeWidth={2.2} fill={['Play', 'Pause'].includes((I as any).displayName) ? 'currentColor' : 'none'} />}{children}</button>;
}
export function IconButton({ icon: I, label, onClick, glass = true, on, size = 21, tip }: { icon: LucideIcon; label: string; onClick: () => void; glass?: boolean; on?: boolean; size?: number; tip?: string }) { return <button data-tip={tip} className={cx('round press', glass && 'glass', on && 'text-tint')} aria-label={label} aria-pressed={on} onClick={onClick}><I size={size} strokeWidth={2} fill={on ? 'currentColor' : 'none'} /></button>; }
export function Segmented<T extends string>({ items, value, set, label }: { items: { id: T; name: string }[]; value: T; set: (v: T) => void; label: string }) {
  const i = Math.max(0, items.findIndex((x) => x.id === value));
  return <div role="radiogroup" aria-label={label} className="relative grid rounded-full bg-fill p-[3px]" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}><span aria-hidden className="absolute inset-y-[3px] left-[3px] rounded-full bg-[var(--seg)] shadow-[0_2px_8px_rgb(60_20_40/.12)] transition-transform duration-300 ease-ios" style={{ width: `calc((100% - 6px) / ${items.length})`, transform: `translateX(${i * 100}%)` }} />{items.map((x) => <button key={x.id} role="radio" aria-checked={x.id === value} onClick={() => set(x.id)} className={cx('t-sub relative min-h-[38px] truncate px-1 text-center', x.id === value ? 'font-semibold' : 'text-ink2')}>{x.name}</button>)}</div>;
}
export function Chips<T extends string>({ items, value, set, label }: { items: { id: T; name: string }[]; value: T; set: (v: T) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null); useEffect(() => { const b = ref.current?.querySelector<HTMLElement>('[aria-checked=true]'); if (b && ref.current) ref.current.scrollLeft = b.offsetLeft - ref.current.clientWidth / 2 + b.clientWidth / 2; }, []);
  return <div ref={ref} role="radiogroup" aria-label={label} className="hscroll !m-0 !gap-2 !py-1">{items.map((x) => <button key={x.id} role="radio" aria-checked={x.id === value} onClick={() => set(x.id)} className={cx('t-sub press min-h-[40px] rounded-full px-4 font-medium', x.id === value ? 'bg-tint text-on' : 'bg-card text-ink shadow-[inset_0_0_0_1px_var(--line)]')}>{x.name}</button>)}</div>;
}

/* ---------- pictures ---------- */
export function Cover({ art, className, style, children, scrim, small }: Kids & { art: string; className?: string; style?: CSSProperties; scrim?: boolean; small?: boolean }) { return <div className={cx('cover', scrim && 'scrim', className)} style={style}><img src={artUrl(art, small)} alt="" draggable={false} decoding="async" />{children}</div>; }
export function Ring({ value, size = 48, width = 5, color = 'var(--tint)', children, label }: Kids & { value: number; size?: number; width?: number; color?: string; label?: string }) {
  const r = (size - width) / 2, c = 2 * Math.PI * r; const v = clamp(value, 0, 100);
  return <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role={label ? 'img' : undefined} aria-label={label}><svg width={size} height={size} className="absolute inset-0 -rotate-90"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeOpacity=".16" strokeWidth={width} /><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} opacity={v > 0 ? 1 : 0} style={{ transition: 'stroke-dashoffset .8s var(--ease-ios)' }} /></svg>{children}</div>;
}
export function Bar({ value, color = 'var(--tint)', mark }: { value: number; color?: string; mark?: number | null }) { return <div className="relative h-[7px] rounded-full" style={{ background: `color-mix(in srgb, ${color} 15%, transparent)` }}><div className="h-full rounded-full transition-[width] duration-700 ease-ios" style={{ width: `${clamp(value, 0, 100)}%`, minWidth: value > 0 ? 7 : 0, background: color }} />{mark != null && mark > 0 && mark < 100 && <i className="absolute -top-[3px] h-[13px] w-[2px] rounded bg-ink2" style={{ left: `${mark}%` }} />}</div>; }
export function Empty({ art, title, text, action, onAction }: { art?: string; title: string; text: string; action?: string; onAction?: () => void }) { return <div className="gutter flex flex-col items-center py-10 text-center">{art && <Cover art={art} small className="mb-5 h-28 w-28 !rounded-full" />}<h3 className="t-3">{title}</h3><p className="t-sub mt-1.5 max-w-[300px] text-ink2">{text}</p>{action && <div className="mt-5"><Button small onClick={onAction}>{action}</Button></div>}</div>; }

/* ---------- sheets, alerts, toasts ---------- */
const CloseCtx = createContext<() => void>(() => {}); export const useClose = () => useContext(CloseCtx);
export function Sheet({ open, onClose, title, children, done = 'Done', tall, left }: Kids & { open: boolean; onClose: () => void; title?: string; done?: string | null; tall?: boolean; left?: ReactNode }) {
  const [closing, setClosing] = useState(false); const el = useRef<HTMLDivElement>(null); const drag = useRef<{ y: number; d: number } | null>(null); const id = useId(); const from = useRef<Element | null>(null);
  const close = () => { if (closing) return; setClosing(true); setTimeout(() => { setClosing(false); onClose(); (from.current as HTMLElement | null)?.focus?.({ preventScroll: true }); }, 260); }; const ref = useRef(close); ref.current = close;
  useEffect(() => { if (!open) return; from.current = document.activeElement; el.current?.focus({ preventScroll: true }); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); ref.current(); } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, [open]);
  if (!open) return null;
  const down = (e: React.PointerEvent) => { if ((e.target as Element).closest('button')) return; drag.current = { y: e.clientY, d: 0 }; (e.currentTarget as Element).setPointerCapture(e.pointerId); };
  const move = (e: React.PointerEvent) => { if (!drag.current || !el.current) return; drag.current.d = Math.max(0, e.clientY - drag.current.y); el.current.style.transform = `translateY(${drag.current.d}px)`; };
  const up = () => { if (!drag.current || !el.current) return; const d = drag.current.d; drag.current = null; el.current.style.transition = 'transform .3s var(--ease-ios)'; if (d > 110) close(); else el.current.style.transform = ''; setTimeout(() => { if (el.current) el.current.style.transition = ''; }, 320); };
  return createPortal(<CloseCtx.Provider value={close}><div className="sheetwrap"><div className={cx('dim', closing && 'closing')} onClick={close} /><div ref={el} role="dialog" aria-modal="true" aria-labelledby={title ? id : undefined} tabIndex={-1} className={cx('sheet outline-none', closing && 'closing')} style={tall ? { height: '92%' } : undefined}><div className="shrink-0 touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><div className="grab" /><div className="grid min-h-[56px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-4"><div>{left}</div><h2 id={id} className="t-head text-center">{title}</h2><div className="text-right">{done && <button className="t-body press min-h-[44px] px-1 font-semibold text-tint" onClick={close}>{done}</button>}</div></div></div><div className="noscroll min-h-0 grow overflow-y-auto overscroll-contain pb-[max(28px,env(safe-area-inset-bottom))]">{children}</div></div></div></CloseCtx.Provider>, document.body);
}
interface Ask { title: string; text?: string; yes: string; danger?: boolean; no?: string | null }
let askFn: (a: Ask) => Promise<boolean> = async () => false; let toastFn: (t: string, a?: { label: string; run: () => void }) => void = () => {};
export const confirmAlert = (a: Ask) => askFn(a); export const toast = (t: string, a?: { label: string; run: () => void }) => toastFn(t, a);
export function Overlays() {
  const [a, setA] = useState<(Ask & { done: (v: boolean) => void }) | null>(null); const [t, setT] = useState<{ id: number; text: string; act?: { label: string; run: () => void } } | null>(null); const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { askFn = (q) => new Promise((done) => setA({ ...q, done })); let timer = 0; toastFn = (text, act) => { clearTimeout(timer); setT({ id: Date.now(), text, act }); timer = window.setTimeout(() => setT(null), act ? 5200 : 2600); }; }, []);
  useEffect(() => { btn.current?.focus(); }, [a]); const end = (v: boolean) => { a?.done(v); setA(null); };
  return createPortal(<>{a && <div className="sheetwrap !z-[90]"><div className="dim" /><div className="alert" role="alertdialog" aria-modal="true" aria-label={a.title}><h2 className="t-head">{a.title}</h2>{a.text && <p className="t-sub mt-1.5 text-ink2">{a.text}</p>}<div className="mt-5 grid gap-2"><button ref={btn} className={cx('t-body press min-h-[48px] rounded-full text-center font-semibold', a.danger ? 'bg-tintsoft text-tint' : 'bg-tint text-on')} onClick={() => end(true)}>{a.yes}</button>{a.no !== null && <button className="t-body press min-h-[48px] rounded-full bg-fill text-center font-medium" onClick={() => end(false)}>{a.no ?? 'Cancel'}</button>}</div></div></div>}
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+10px)] z-[95] flex justify-center px-5">{t && <div key={t.id} className="rise t-sub pointer-events-auto bg-card shadow-[0_0_0_.5px_var(--line),0_12px_34px_-8px_rgb(70_24_46/.3)] flex min-h-[44px] items-center gap-3 rounded-full px-5 py-2 font-medium">{t.text}{t.act && <button className="-my-2 min-h-[44px] font-semibold text-tint" onClick={() => { t.act!.run(); setT(null); }}>{t.act.label}</button>}</div>}</div></>, document.body);
}
export function Note({ children }: Kids) { return <p className="t-foot gutter mt-6 px-9 text-center text-ink2">{children}</p>; }
