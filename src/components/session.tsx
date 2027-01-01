import { useEffect, useState, useSyncExternalStore } from 'react';
import { CircleCheck, Cloud, Heart, Pause, Play, Type } from 'lucide-react';
import { patch, useAll, useRow, type Session } from '../lib/store.ts';
import { estimate } from '../lib/engine/scenario.ts';
import { ambOf } from '../lib/audio/ambience.ts';
import { playSession, toggle, usePlayer, playAmbience } from '../lib/audio/player.ts';
import { download, jobStore, packsOf, whereIs, narratorFor, sizeOf, type Where as Place } from '../lib/audio/voices.ts';
import { catOf } from '../content/index.ts';
import { bytes, cx, mins } from '../lib/util.ts';
import { go } from '../lib/nav.ts';
import { Cover, IconButton, toast } from './ui.tsx';

/* The full-screen player is an overlay, so it can open over any screen. */
let open = false; const subs = new Set<() => void>(); export const showPlayer = (v: boolean) => { open = v; subs.forEach((f) => f()); };
export const usePlayerOpen = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => open);
export const useJob = () => useSyncExternalStore(jobStore.subscribe, jobStore.get);
let online = navigator.onLine; export const useOnline = () => useSyncExternalStore((f) => { const g = () => { online = navigator.onLine; f(); }; addEventListener('online', g); addEventListener('offline', g); return () => { removeEventListener('online', g); removeEventListener('offline', g); }; }, () => online);

export function start(s: Session, queue: string[] = []) { if (whereIs(s) === 'text') { go(`/session/${s.id}`); return; } playSession(s, { queue }); showPlayer(true); }
export const WHERE: Record<Place, { label: string; icon: typeof Cloud; about: string }> = { phone: { label: 'On this phone', icon: CircleCheck, about: 'Plays in airplane mode.' }, online: { label: 'Streams online', icon: Cloud, about: 'Needs a connection until you download it.' }, text: { label: 'Text only', icon: Type, about: 'Create narration to hear it.' } };
export function Where({ s, className, short }: { s: Session; className?: string; short?: boolean }) { useAll('downloads'); const w = WHERE[whereIs(s)]; return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap', className)}><w.icon size="1.1em" strokeWidth={2.2} aria-hidden={!short} aria-label={short ? w.label : undefined} />{!short && w.label}</span>; }
export const useSession = (id: string) => useRow('sessions', id);
export const lengthOf = (s: Session) => mins(estimate(s));
export function FavButton({ s, glass }: { s: Session; glass?: boolean }) { const row = useSession(s.id) ?? s; return <IconButton glass={glass ?? false} icon={Heart} on={row.fav} label={row.fav ? 'Remove from favourites' : 'Add to favourites'} onClick={() => patch('sessions', s.id, { fav: !row.fav, kept: true })} />; }
export function useSize(s: Session) { const [n, set] = useState<number | null>(null); const d = useAll('downloads'); useEffect(() => { let live = true; narratorFor(s).then((v) => sizeOf(['_shared', ...packsOf(s)], v)).then((x) => live && set(x)); return () => { live = false; }; }, [s.id, d.length]); return n; }
export async function saveOffline(s: Session) { const v = await narratorFor(s); patch('sessions', s.id, { kept: true }); if (await download(packsOf(s), v, s.title)) toast('Downloaded. It plays in airplane mode.'); else if (jobStore.get()?.error) toast(jobStore.get()!.error!); }
export const sizeLabel = (n: number | null) => (n ? bytes(n) : '');

export function PlayBadge({ s, big }: { s?: Session; big?: boolean }) { const p = usePlayer(); const on = !!s && p.session?.id === s.id && p.playing; const I = on ? Pause : Play; return <span className={cx('grid shrink-0 place-items-center rounded-full bg-white/92 text-[#a8325d] shadow-[0_6px_20px_rgb(70_20_40/.22)]', big ? 'h-16 w-16' : 'h-11 w-11')}><I size={big ? 26 : 18} fill="currentColor" strokeWidth={1.5} className={on ? '' : 'translate-x-[1.5px]'} /></span>; }
export function SessionCard({ s, kicker, tall, queue }: { s: Session; kicker?: string; tall?: boolean; queue?: string[] }) {
  return <button className="press block w-full text-left" onClick={() => start(s, queue)} aria-label={`Play ${s.title}, ${lengthOf(s)}`}><Cover art={s.cat} scrim className={cx('!rounded-[28px] shadow-[var(--shade)]', tall ? 'h-[clamp(216px,34vh,300px)]' : 'h-64')}><div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 p-5 text-white [text-shadow:0_1px_14px_rgb(60_14_36/.5)]"><div className="min-w-0">{kicker && <div className="t-sub mb-1 font-medium opacity-95">{kicker}</div>}<div className="t-1">{s.title}</div><div className="t-sub mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 opacity-95"><span>{lengthOf(s)}</span><Where s={s} /></div></div><PlayBadge s={s} big /></div></Cover></button>;
}
export function SessionRow({ s, detail, queue }: { s: Session; detail?: string; queue?: string[] }) {
  return <div className="flex items-center gap-3.5 px-4 py-2.5"><button className="press relative shrink-0" aria-label={`Play ${s.title}`} onClick={() => start(s, queue)}><Cover art={s.cat} small className="h-14 w-14 !rounded-[14px]" /><Playing id={s.id} /></button><button className="min-w-0 flex-1 text-left" onClick={() => go(`/session/${s.id}`)}><span className="t-body clamp2">{s.title}</span><span className="t-foot mt-0.5 flex items-center gap-1.5 text-ink2"><Where s={s} short /><span className="truncate">{detail ?? `${lengthOf(s)}, ${catOf(s.cat).short}`}</span></span></button><FavButton s={s} /></div>;
}
const Playing = ({ id }: { id: string }) => { const p = usePlayer(); if (p.session?.id !== id) return null; return <span className="absolute inset-0 grid place-items-center rounded-[14px] bg-black/25 text-white">{p.playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}</span>; };
export function AmbienceTile({ id, big }: { id: string; big?: boolean }) { const p = usePlayer(); const a = ambOf(id)!; const me = p.ambience === id; const on = me && p.playing; return <button className={cx('press text-left', big ? 'w-full' : 'w-32')} aria-pressed={on} aria-label={`${on ? 'Pause' : 'Play'} ${a.name}`} onClick={() => (me && p.status === 'ready' ? toggle() : playAmbience(id))}><Cover art={a.art} small className={big ? 'aspect-square' : 'h-32 w-32'}><span className="absolute bottom-2.5 right-2.5 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-[#a8325d]">{me && p.status === 'loading' ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : on ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" className="translate-x-px" />}</span></Cover><span className="t-sub mt-2 block font-medium">{a.name}</span><span className="t-foot block text-ink2">{a.about}</span></button>; }
