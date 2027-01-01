import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, AudioLines, ChevronDown, Check, CircleCheck, Heart, Pause, Play, Repeat, RotateCcw, RotateCw, SkipForward, SlidersHorizontal, TextQuote, Timer } from 'lucide-react';
import { get, patch, put, setSettings, useSettings } from '../lib/store.ts';
import { playSession, remix, seek, setRate, setRepeat, setSleep, skip, toggle, usePlayer, playAmbience } from '../lib/audio/player.ts';
import { AMBIENCES, ambOf } from '../lib/audio/ambience.ts';
import { isGen, recorded, whereIs } from '../lib/audio/voices.ts';
import { compose } from '../lib/engine/scenario.ts';

import { clock, cx, dayKey, uid } from '../lib/util.ts';
import { go } from '../lib/nav.ts';
import { artUrl, Button, Chips, List, Row, Segmented, Sheet, Slide, toast } from '../components/ui.tsx';
import { saveOffline, showPlayer, useJob, useSession } from '../components/session.tsx';
import { Posy } from '../components/Posy.tsx';

export function Player() {
  const p = usePlayer(); const s = useSession(p.session?.id ?? '') ?? p.session; const [closing, setClosing] = useState(false); const [words, setWords] = useState(true); const [sheet, setSheet] = useState<'sound' | 'timer' | null>(null); const job = useJob(); const [after, setAfter] = useState(false); const fin = useRef(p.finished); const drag = useRef<number | null>(null); const box = useRef<HTMLDivElement>(null);
  const close = () => { setClosing(true); setTimeout(() => showPlayer(false), 300); };
  useEffect(() => { if (p.finished !== fin.current) { fin.current = p.finished; if (!p.queue.length) setAfter(true); } }, [p.finished]); useEffect(() => { if (p.playing) setAfter(false); }, [p.playing]);
  useEffect(() => { if (p.kind === 'none') showPlayer(false); }, [p.kind]); useEffect(() => { box.current?.focus(); const k = (e: KeyboardEvent) => { if (sheet) return; if (e.key === 'Escape') close(); if (e.key === ' ' && !(e.target as Element).closest('button, input')) { e.preventDefault(); toggle(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [sheet]);
  const amb = p.kind === 'ambience'; const loading = p.status === 'loading'; const left = Math.max(0, p.duration - p.time);
  const down = (e: React.PointerEvent) => { if ((e.target as Element).closest('button')) return; drag.current = e.clientY; }, move = (e: React.PointerEvent) => { if (drag.current !== null && box.current) box.current.style.transform = `translateY(${Math.max(0, e.clientY - drag.current)}px)`; }, up = (e: React.PointerEvent) => { if (drag.current === null || !box.current) return; const d = e.clientY - drag.current; drag.current = null; box.current.style.transition = 'transform .3s var(--ease-ios)'; if (d > 120) { box.current.style.transform = 'translateY(100%)'; setTimeout(() => showPlayer(false), 260); } else box.current.style.transform = ''; };
  return (
    <div ref={box} className={cx('player outline-none', closing && 'closing')} role="dialog" aria-modal="true" aria-label={`Player, ${p.title}`} tabIndex={-1}>
      <div className="backdrop" style={{ backgroundImage: `url(${artUrl(p.art)})` }} /><div className="veil" />
      <div className="relative mx-auto flex h-full max-w-[520px] flex-col pb-[max(18px,env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)]">
        <header className="grid touch-none grid-cols-[44px_1fr_44px] items-center gap-2 px-4 pt-2" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <button className="round press" aria-label="Close player" onClick={close}><ChevronDown size={28} /></button><div className="t-sub text-center font-semibold">{amb ? 'Sounds' : p.subtitle}</div>
          {s && !amb ? <button className="round press" aria-pressed={!!s.fav} aria-label={s.fav ? 'Remove from favourites' : 'Add to favourites'} onClick={() => patch('sessions', s.id, { fav: !s.fav, kept: true })}><Heart size={23} fill={s.fav ? 'currentColor' : 'none'} /></button> : <span />}
        </header>

        <div className="relative min-h-0 flex-1">{p.status === 'error' ? <Problem text={p.error} id={s?.id} /> : after && s?.step ? <After step={s.step} id={s.id} close={close} /> : words && !amb && s ? <Words /> : <Orb />}</div>

        <div className="px-6">
          <h1 className="t-1">{p.title}</h1>
          {amb ? <p className="t-sub mt-1 opacity-90">{p.subtitle}</p> : <div className="mt-3"><input type="range" aria-label="Position" aria-valuetext={`${clock(p.time)} of ${clock(p.duration)}`} disabled={p.status !== 'ready'} min={0} max={Math.max(1, p.duration)} step={1} value={Math.min(p.time, p.duration || 1)} onChange={(e) => seek(+e.target.value)} style={{ ['--p' as any]: `${(p.time / Math.max(1, p.duration)) * 100}%`, ['--tint' as any]: '#fff', ['--fill' as any]: 'rgb(255 255 255 / .3)' }} /><div className="t-foot num -mt-0.5 flex justify-between opacity-90"><span>{clock(p.time)}</span><span>{p.sleep ? `Sleep: ${p.sleep.end ? 'end' : clock(Math.max(0, ((p.sleep.at ?? 0) - Date.now()) / 1000))}` : ''}</span><span>{p.duration ? `-${clock(left)}` : ''}</span></div></div>}
          <div className="mt-3 flex items-center justify-center gap-9">
            {!amb && <button className="round press h-14! w-14!" disabled={p.status !== 'ready'} aria-label="Back 15 seconds" onClick={() => skip(-15)}><span className="relative grid place-items-center"><RotateCcw size={34} strokeWidth={1.7} /><span className="absolute text-[10px] font-bold">15</span></span></button>}
            <button className="press grid h-[76px] w-[76px] place-items-center rounded-full bg-white text-[#9c2d57] shadow-[0_12px_40px_rgb(40_6_26/.4)]" aria-label={loading ? 'Preparing' : p.playing ? 'Pause' : 'Play'} onClick={() => { if (p.status === 'ready') { setAfter(false); toggle(); } else if (p.status === 'error' && s) playSession(s); else if (p.status === 'error' && p.ambience) playAmbience(p.ambience); }}>{loading ? <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-current border-t-transparent" /> : p.playing ? <Pause size={34} fill="currentColor" strokeWidth={1} /> : <Play size={34} fill="currentColor" strokeWidth={1} className="translate-x-0.5" />}</button>
            {!amb && <button className="round press h-14! w-14!" disabled={p.status !== 'ready'} aria-label="Forward 15 seconds" onClick={() => skip(15)}><span className="relative grid place-items-center"><RotateCw size={34} strokeWidth={1.7} /><span className="absolute text-[10px] font-bold">15</span></span></button>}
          </div>
          <div className="mt-5 flex items-center justify-between">
            {([!amb && [TextQuote, 'Words', () => setWords(!words), words], [SlidersHorizontal, 'Sound', () => setSheet('sound'), false], [Timer, 'Sleep timer', () => setSheet('timer'), !!p.sleep], !amb && [Repeat, 'Repeat', () => { setRepeat(!p.repeat); toast(p.repeat ? 'Repeat off' : 'This session will repeat'); }, p.repeat]] as const).filter((x) => x !== false).map((x) => { const [I, l, f, on] = x as unknown as [typeof Timer, string, () => void, boolean]; return <button key={l} className={cx('round press h-12! w-12!', on && 'bg-white/24')} aria-label={l} aria-pressed={on} onClick={f}><I size={22} /></button>; })}
            {s && !amb && (whereIs(s) === 'phone' ? <span className="round h-12! w-12!" role="img" aria-label="Saved on this phone"><CircleCheck size={22} /></span> : <button className="round press h-12! w-12!" aria-label="Download for offline" disabled={!!job && !job.error} onClick={() => saveOffline(s)}>{job && !job.error ? <span className="t-foot num">{Math.round((job.done / job.total) * 100)}%</span> : <ArrowDownToLine size={22} />}</button>)}
            {p.queue.length > 0 && <button className="round press h-12! w-12!" aria-label="Next session" onClick={() => { const n = get('sessions', p.queue[0]); if (n) playSession(n, { from: 0, queue: p.queue.slice(1) }); }}><SkipForward size={22} /></button>}
          </div>
        </div>
      </div>
      <Sheet open={sheet === 'sound'} onClose={() => setSheet(null)} title="Sound"><Sound amb={amb} /></Sheet><Sheet open={sheet === 'timer'} onClose={() => setSheet(null)} title="Sleep timer"><Sleep amb={amb} done={() => setSheet(null)} /></Sheet>
    </div>
  );
}

/** Follows the narration. Tap any passage to go there. */
function Words() {
  const p = usePlayer(); const s = p.session!; const ref = useRef<HTMLDivElement>(null); const held = useRef(0); const cues = p.cues.length ? p.cues : s.segments.map((_, i) => ({ t: 0, end: 0, seg: i })); const now = p.seg;
  useEffect(() => { const el = ref.current?.children[now] as HTMLElement | undefined; if (el && Date.now() > held.current) ref.current!.scrollTo({ top: Math.max(0, el.offsetTop - 84), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [now, p.cues.length]);
  const hold = () => { held.current = Date.now() + 5000; };
  return <div ref={ref} className="lines noscroll absolute inset-0 overflow-y-auto px-6 pb-40 pt-5 [mask-image:linear-gradient(transparent,#000_52px,#000_68%,transparent)]" onTouchMove={hold} onWheel={hold}>{cues.map((c, i) => <p key={i} className="mb-7"><button disabled={!p.cues.length} className={cx('t-quote w-full text-left text-white [text-shadow:0_1px_18px_rgb(50_12_36/.5)] disabled:opacity-100', i === now ? 'opacity-100' : 'opacity-50')} style={{ textWrap: 'pretty', transition: 'opacity .5s' }} aria-current={i === now || undefined} onClick={() => { held.current = 0; seek(c.t); }}>{s.segments[c.seg].text}</button></p>)}</div>;
}
function Orb() {
  const p = usePlayer(); const v = p.peaks.length ? Math.max(...Array.from(p.peaks.slice(Math.max(0, Math.floor(p.time * 12) - 2), Math.floor(p.time * 12) + 2)), 0) : 0; const k = p.playing ? 1 + v * 0.22 : 1;
  return <div className="absolute inset-0 grid place-items-center"><div className="relative grid h-[min(62vw,250px)] w-[min(62vw,250px)] place-items-center">{[1.34, 1.16, 1].map((r, i) => <span key={r} className="absolute inset-0 rounded-full" style={{ transform: `scale(${r * (1 + (k - 1) * (3 - i) * 0.5)})`, transition: 'transform .4s ease-out', background: `radial-gradient(circle at 36% 28%, rgb(255 255 255 / ${0.16 + i * 0.13}), rgb(255 226 238 / ${0.06 + i * 0.1}))`, boxShadow: 'inset 0 0 0 1px rgb(255 255 255 / .28)' }} />)}<AudioLines size={54} strokeWidth={1.3} className="relative" /></div></div>;
}
function Problem({ text, id }: { text: string; id?: string }) {
  const s = id ? get('sessions', id) : undefined; const any = () => { const n = compose({ cat: s?.cat, length: 'short', intensity: 'light' }); if (whereIs(n) === 'phone') playSession(n, { from: 0 }); else toast('Nothing is downloaded yet'); };
  return <div className="grid h-full place-content-center justify-items-center px-8 text-center" role="alert"><Posy mood="caring" size={110} /><h2 className="t-3 mt-4">This one can’t play right now</h2><p className="t-sub mt-2 max-w-[300px] opacity-95">{text}</p><div className="mt-5 flex flex-wrap justify-center gap-2.5">{s && <Button small kind="white" onClick={() => playSession(s)}>Try again</Button>}{s && !s.segments.some((x) => isGen(x.pack)) && <Button small kind="white" onClick={any}>Play a downloaded one</Button>}</div></div>;
}
function After({ step, id, close }: { step: string; id: string; close: () => void }) {
  const k = dayKey(); const [added, setAdded] = useState(false); const add = () => { const d = get('days', k); if (d) { patch('days', k, { actions: [...d.actions, { id: uid(), text: step }] }); setAdded(true); } };
  return <div className="rise grid h-full place-content-center justify-items-center px-7 text-center"><Posy mood="proud" size={104} hop={1} /><p className="t-sub mt-4 font-semibold">Now bring it with you</p><p className="t-quote mt-2">{step}</p><div className="mt-6 flex flex-wrap justify-center gap-2.5">{added ? <span className="t-sub flex min-h-11 items-center gap-2 font-semibold"><Check size={19} />Added to today</span> : <Button small kind="white" onClick={add}>Add to today</Button>}<Button small kind="white" onClick={() => { close(); setTimeout(() => go(`/session/${id}`), 320); }}>See session</Button></div></div>;
}

function Sound({ amb }: { amb: boolean }) {
  const st = useSettings(); const p = usePlayer(); const s = useSession(p.session?.id ?? ''); const set = (x: Partial<typeof st>) => { setSettings(x); remix(); }; const pick = [{ id: 'none', name: 'None' }, ...AMBIENCES.map((a) => ({ id: a.id, name: a.name }))]; const rec = s && s.segments.every((x) => !isGen(x.pack));
  if (amb) return <><div className="gutter"><h3 className="t-head mb-1">Volume</h3><Slide label="Volume" min={0.05} max={0.8} step={0.05} value={st.ambGain} set={(v) => set({ ambGain: v })} /></div><h3 className="t-head gutter mb-2 mt-5">Sound</h3><Chips label="Sound" items={pick.slice(1)} value={p.ambience ?? 'pad'} set={(id) => playAmbience(id)} /></>;
  return <div><h3 className="t-head gutter mb-2">Behind the voice</h3><Chips label="Background sound" items={pick} value={st.ambience} set={(id) => set({ ambience: id })} /><p className="t-foot gutter mt-1.5 text-ink2">{ambOf(st.ambience)?.about ?? 'Only the voice'}</p>
    <List><div className="px-4 py-3"><div className="t-sub mb-0.5 font-medium">Voice</div><Slide label="Voice volume" min={0.4} max={1.3} step={0.05} value={st.voiceGain} set={(v) => set({ voiceGain: v })} /></div><div className="px-4 py-3"><div className="t-sub mb-0.5 font-medium">Background</div><Slide label="Background volume" min={0} max={0.8} step={0.05} value={st.ambGain} set={(v) => set({ ambGain: v })} /></div></List>
    <div className="gutter mt-6"><h3 className="t-head mb-2.5">Speed</h3><Segmented label="Speed" value={String(st.rate)} set={(v) => setRate(+v)} items={[{ id: '0.8', name: '0.8×' }, { id: '0.9', name: '0.9×' }, { id: '1', name: '1×' }, { id: '1.1', name: '1.1×' }, { id: '1.25', name: '1.25×' }]} />
      <h3 className="t-head mb-2.5 mt-6">Pauses between passages</h3><Segmented label="Pauses" value={String(st.gap)} set={(v) => set({ gap: +v })} items={[{ id: '0.5', name: 'Short' }, { id: '1', name: 'Natural' }, { id: '1.7', name: 'Long' }, { id: '2.6', name: 'Very long' }]} />
      {rec && s && <><h3 className="t-head mb-2.5 mt-6">Narrator</h3><Segmented label="Narrator" value={p.voice} set={(v) => { put('sessions', { ...s, voice: v }); setSettings({ voice: v }); remix(true); }} items={recorded().map((v) => ({ id: v.id, name: v.name }))} /></>}</div></div>;
}
function Sleep({ amb, done }: { amb: boolean; done: () => void }) {
  const p = usePlayer(); const on = (l: string) => p.sleep?.label === l; const choose = (m: number | 'end' | null) => { setSleep(m); done(); toast(m === null ? 'Sleep timer off' : m === 'end' ? 'Stops when this session ends' : `Stops in ${m} minutes`); };
  return <><List className="!mt-1">{[10, 15, 30, 45, 60].map((m) => <Row key={m} title={`${m} minutes`} chevron={false} value={on(`${m} minutes`) ? <Check size={20} className="text-tint" /> : undefined} onClick={() => choose(m)} />)}{!amb && <Row title="End of session" chevron={false} value={p.sleep?.end ? <Check size={20} className="text-tint" /> : undefined} onClick={() => choose('end')} />}{p.sleep && <Row danger title="Turn off timer" chevron={false} onClick={() => choose(null)} />}</List><p className="t-foot gutter mt-3 px-9 text-ink2">{amb ? 'The sound stops when the time is up.' : 'It waits for the narrator to finish the sentence before stopping.'}</p></>;
}
