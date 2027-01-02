import { useMemo, useState } from 'react';
import { ArrowDownToLine, AudioLines, BookOpen, Bookmark, CalendarDays, ChartNoAxesColumn, CloudOff, CloudSun, Ellipsis, FlaskConical, Flame, HardDrive, Headphones, Heart, LayoutList, ListMusic, LockKeyhole, MessageCircle, Mic, Moon, NotebookPen, Palette, Pencil, PenLine, Play, Plus, RefreshCw, Repeat, Search, SearchX, ShieldCheck, SlidersHorizontal, Smartphone, Sparkles, Sun, Target, TextQuote, Timer, Trophy, Umbrella, Volume2, VolumeX, X, type LucideIcon } from 'lucide-react';
import { useSettings } from '../lib/store.ts';
import { GROUPS, named, search, TOPICS, topicOf } from '../lib/engine/help.ts';
import type { Topic } from '../content/help.ts';
import { go } from '../lib/nav.ts';
import { Button, Cover, Empty, List, Row, Screen } from '../components/ui.tsx';
import { Posy } from '../components/Posy.tsx';
import { point, startTour } from '../components/tour.tsx';

const ICON: Record<string, LucideIcon> = { sun: Sun, headphones: Headphones, flask: FlaskConical, play: Play, mic: Mic, plus: Plus, pencil: PenLine, download: ArrowDownToLine, moon: Moon, quote: TextQuote, list: ListMusic, target: Target, chart: ChartNoAxesColumn, umbrella: Umbrella, flame: Flame, layout: LayoutList, sparkles: Sparkles, trophy: Trophy, book: BookOpen, chat: MessageCircle, notebook: NotebookPen, sky: CloudSun, phone: Smartphone, shield: ShieldCheck, lock: LockKeyhole, palette: Palette, refresh: RefreshCw, mute: VolumeX, cloud: CloudOff, search: SearchX, drive: HardDrive, heart: Heart,
  words: TextQuote, sliders: SlidersHorizontal, timer: Timer, repeat: Repeat, speaker: Volume2, bookmark: Bookmark, calendar: CalendarDays, dots: Ellipsis, edit: Pencil };
const iconOf = (k: string) => ICON[k] ?? AudioLines;
/** Names of buttons stand out, and buttons without words show their picture too. */
function Rich({ t }: { t: string }) { return <>{named(t).split(/\*\*(.+?)\*\*/).map((x, i) => { if (i % 2 === 0) return x; const [, k, label] = /^(?:(\w+):)?(.+)$/.exec(x)!; const I = k ? iconOf(k) : null; return <b key={i} className="font-semibold text-ink">{I && <I size="1.05em" strokeWidth={2.2} className="ml-0.5 mr-1 inline-block align-[-.14em] text-tint" aria-hidden />}{label}</b>; })}</>; }
const TopicRow = ({ t }: { t: Topic }) => <Row icon={iconOf(t.icon)} title={named(t.title)} onClick={() => go(`/help/${t.id}`)} />;

let kept = ''; // so coming back from a page still shows what you searched for
export function Help() {
  const st = useSettings(); const [q, setQ] = useState(kept); const hits = useMemo(() => search(q), [q, st.companion]); const type = (v: string) => { kept = v; setQ(v); };
  return <Screen back title="Help" art="friends"><div className="gutter mt-1"><label className="flex min-h-11 items-center gap-2 rounded-full bg-fill px-4 text-ink2"><Search size={18} /><input type="search" className="t-body grow text-ink" placeholder="What do you need?" aria-label="Search Help" value={q} onChange={(e) => type(e.target.value)} />{q && <button aria-label="Clear" className="-mr-3 grid h-11 w-11 place-items-center" onClick={() => type('')}><X size={17} /></button>}</label></div>
    {q.trim() ? hits.length ? <List>{hits.map((t) => <Row key={t.id} icon={iconOf(t.icon)} title={named(t.title)} detail={named(t.short)} onClick={() => go(`/help/${t.id}`)} />)}</List> : <Empty title="Nothing on that yet" text="Try one plain word, like “download,” “voice” or “backup.”" action="See everything" onAction={() => type('')} /> : <>
      <div className="gutter mt-5"><button className="press block w-full text-left" onClick={startTour}><Cover art="friends" scrim className="h-44 !rounded-[28px]"><span className="absolute inset-x-5 bottom-5 z-10 flex items-end gap-3 text-white [text-shadow:0_1px_12px_rgb(60_14_36/.5)]"><span className="min-w-0 flex-1"><span className="t-1 block">Take the tour</span><span className="t-sub mt-1 block opacity-95">One minute, on your own screens</span></span><Posy size={84} mood="happy" className="-mb-2" /></span></Cover></button></div>
      {GROUPS.map((g) => <List key={g.id} header={named(g.name)}>{TOPICS.filter((t) => t.group === g.id).map((t) => <TopicRow key={t.id} t={t} />)}</List>)}
      <p className="t-foot gutter mt-6 px-9 text-center text-ink2">All of this works offline. You can also ask {st.companion}, in your own words.</p></>}
  </Screen>;
}

export function HelpPage({ id }: { id: string }) {
  useSettings(); const t = topicOf(id); if (!t) return <Screen back title="Help"><Empty title="That page isn’t here" text="Have a look at the full list." action="All of Help" onAction={() => go('/help')} /></Screen>;
  const also = (t.also ?? []).map(topicOf).filter((x): x is Topic => !!x); const g = t.go; const open = () => { if (!g) return; if (g.at) point({ to: g.to, at: g.at, face: 'happy', title: named(t.title), text: named(g.say ?? '') }); else go(g.to); };
  return <Screen back title={named(t.title)} art="friends"><p className="t-read gutter -mt-1 text-ink2"><Rich t={t.short} /></p>
    {t.steps && <ol className="gutter mt-7 grid gap-4">{t.steps.map((s, i) => <li key={s} className="flex gap-3.5"><span className="t-sub num mt-px grid h-7 w-7 shrink-0 place-items-center rounded-full bg-tintsoft font-semibold text-tint">{i + 1}</span><span className="t-body min-w-0 pt-0.5"><Rich t={s} /></span></li>)}</ol>}
    {t.more && (t.steps ? <section className="gutter mt-8"><div className="rounded-[22px] bg-fill p-5"><h2 className="t-head">Good to know</h2><div className="t-sub mt-2 grid gap-2.5 text-ink2">{t.more.map((m) => <p key={m}><Rich t={m} /></p>)}</div></div></section> : <div className="gutter t-body mt-6 grid gap-4">{t.more.map((m) => <p key={m}><Rich t={m} /></p>)}</div>)}
    {g && <div className="gutter mt-8"><Button wide onClick={open}>{g.label}</Button></div>}
    {also.length > 0 && <List header="You might also like">{also.map((x) => <TopicRow key={x.id} t={x} />)}</List>}
  </Screen>;
}
