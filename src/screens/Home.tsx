import { useMemo, useState } from 'react';
import { ArrowRight, ChevronRight, Moon, MoonStar, Plus, Shuffle } from 'lucide-react';
import { useAll, useRow, useSettings, get } from '../lib/store.ts';
import { buildDay, toggleAction } from '../lib/engine/daily.ts';
import { dueOn, streak } from '../lib/engine/habits.ts';
import { focusOf } from '../content/focus.ts';
import { AMBIENCES } from '../lib/audio/ambience.ts';
import { cx, dayKey, dayPart, fmt, plural } from '../lib/util.ts';
import { go } from '../lib/nav.ts';
import { Button, List, Ring, Row, Screen, Section, Tick } from '../components/ui.tsx';
import { MoodRow, moodOf, Posy } from '../components/Posy.tsx';
import { AmbienceTile, SessionCard, SessionRow } from '../components/session.tsx';
import { PosyAsks } from '../components/notebook.tsx';
import { CheckInSheet } from './CheckIn.tsx';
import { HabitIcon, toggleHabit } from './habitIcons.tsx';
import { useChart, weather } from '../lib/astroText.ts';

export const useToday = () => { const k = dayKey(); const row = useRow('days', k); return row ?? buildDay(k); };
const HELLO = { morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening', night: 'Still up' };

export function Home() {
  const s = useSettings(); const day = useToday(); const focus = focusOf(day.focus); const part = dayPart(); const late = part === 'evening' || part === 'night'; const check = useRow('checkins', day.id); const [sheet, setSheet] = useState<{ mood?: number; evening?: boolean } | null>(null);
  const goals = useAll('goals').filter((g) => g.status === 'active'); const habits = useAll('habits').filter((h) => dueOn(h, day.id)); useAll('sessions');
  const hero = get('sessions', late ? day.eveningId : day.sessionId); const other = get('sessions', late ? day.sessionId : day.eveningId); const first = s.name.trim().split(' ')[0]; const done = day.actions.filter((a) => a.done).length;
  const face = part === 'night' ? 'sleepy' : done === 3 ? 'proud' : check && check.mood <= 2 ? 'caring' : 'happy';
  return (
    <Screen label={fmt(new Date(), { weekday: 'long', month: 'short', day: 'numeric' })} art={focus.cat} hero={
      <div className="gutter -mt-10 pb-1"><p className="t-sub font-medium text-ink2">{fmt(new Date(), { weekday: 'long', month: 'long', day: 'numeric' })}</p><h1 className="t-hero mt-1">{HELLO[part]}{first && `, ${first}`}</h1></div>}>
      <button className="gutter mt-5 flex w-full items-end gap-1 text-left" onClick={() => go('/companion')} aria-label={`${s.companion} says: ${day.message}. Open chat`}>
        <Posy size={96} mood={face} className="-ml-1" /><span className="card press relative mb-3 flex-1 !rounded-[22px_22px_22px_6px] px-4 py-3.5"><span className="t-sub block">{day.message}</span><span className="t-foot mt-2 flex items-center gap-0.5 font-semibold text-tint">Talk to {s.companion}<ChevronRight size={14} /></span></span>
      </button>

      {hero && <div className="gutter mt-5"><SessionCard s={hero} tall kicker={late ? 'Tonight’s Reality Session' : 'Today’s Reality Session'} /></div>}

      <PosyAsks />

      {late && !check?.evening ? <div className="gutter mt-6"><button className="card press flex w-full items-center gap-4 p-4 text-left" onClick={() => setSheet({ evening: true })}><span className="grid h-12 w-12 place-items-center rounded-full bg-tintsoft text-tint"><MoonStar size={22} /></span><span className="flex-1"><span className="t-head block">Close the day</span><span className="t-sub block text-ink2">Two questions, one minute</span></span><ArrowRight size={19} className="text-ink3" /></button></div>
        : !check ? <section className="gutter mt-6"><div className="card px-3 pb-3 pt-4"><h2 className="t-head px-1.5 pb-2">How are you, honestly?</h2><MoodRow set={(mood) => setSheet({ mood })} /></div></section> : null}

      <Section title={focus.name} more="Full day" onMore={() => go('/day')}>
        <p className="t-read gutter -mt-2 text-ink2">Today, you’re {day.identity[0].toLowerCase() + day.identity.slice(1)}.</p>
        <List className="!mt-4">{day.actions.map((a) => <div key={a.id} className="flex min-h-[56px] items-center gap-3.5 px-4 py-3"><Tick on={!!a.done} label={a.text} onClick={() => toggleAction(day, a.id)} /><span className="min-w-0 flex-1"><span className={cx('t-body block transition-colors', a.done && 'text-ink3 line-through decoration-1')}>{a.text}</span>{a.goal && <button className="t-foot mt-0.5 block truncate text-tint" onClick={() => go(`/goal/${a.goal}`)}>{get('goals', a.goal)?.name}</button>}</span></div>)}</List>
      </Section>

      <Section title="Said to you today" more="Studio" onMore={() => go('/studio')}>
        <div className="hscroll">{day.affs.map((l) => <button key={l.id} className="card press flex min-h-44 w-[76vw] max-w-[310px] items-center px-5 py-6 text-left" onClick={() => go('/studio')}><span className="t-read !text-[1.2rem]">{l.text}</span></button>)}</div>
      </Section>

      <Section title="Habits" more={habits.length ? 'See all' : undefined} onMore={() => go('/habits')}>
        {habits.length ? <div className="hscroll !gap-5">{habits.map((h) => { const on = !!h.log[day.id]; const n = streak(h); return <button key={h.id} role="checkbox" aria-checked={on} aria-label={`${h.name}${n ? `, ${plural(n, 'day')} in a row` : ''}`} className="press w-[72px] text-center" onClick={() => toggleHabit(h, day.id)}><Ring value={on ? 100 : 0} size={68} width={4.5}><span className={cx('grid h-[52px] w-[52px] place-items-center rounded-full transition-colors duration-300', on ? 'bg-tint text-on' : 'bg-card text-ink2')}><HabitIcon id={h.icon} size={23} /></span></Ring><span className="t-foot clamp2 mt-2 font-medium">{h.name}</span></button>; })}</div>
          : <div className="gutter"><button className="card press flex w-full items-center gap-4 p-4 text-left" onClick={() => go('/habits')}><span className="grid h-12 w-12 place-items-center rounded-full bg-tintsoft text-tint"><Plus size={22} /></span><span className="flex-1"><span className="t-head block">{day.habit}</span><span className="t-sub block text-ink2">Today’s suggestion. Start with one.</span></span></button></div>}
      </Section>

      <Section title="This month’s goals" more={goals.length ? 'Blueprint' : undefined} onMore={() => go('/blueprint')}>
        {goals.length ? <div className="hscroll">{[...goals].sort((a, b) => (a.target ?? '9').localeCompare(b.target ?? '9')).slice(0, 8).map((g) => <button key={g.id} className="card press flex w-40 flex-col p-4 text-left" onClick={() => go(`/goal/${g.id}`)}><Ring value={g.progress} size={60} width={6} label={`${g.progress} percent`}><span className="t-foot num font-semibold">{g.progress}%</span></Ring><span className="t-sub clamp2 mt-3 min-h-[2.7em] font-semibold">{g.name}</span><span className="t-foot mt-1 text-ink2">{g.target ? `By ${fmt(g.target, { month: 'short', day: 'numeric' })}` : g.category}</span></button>)}</div>
          : <div className="gutter"><div className="card p-5"><p className="t-read">What’s one thing you want to be true by December?</p><div className="mt-4"><Button small onClick={() => go('/goal/new')}>Set your first goal</Button></div></div></div>}
      </Section>

      {s.astroOn && <SkyCard />}

      <Section title="Something to listen to" more="Soundscapes" onMore={() => go('/ambience')}>
        <div className="hscroll">{AMBIENCES.filter((a) => a.group.includes(late ? 'Sleep' : 'Deep focus') || a.id === 'pad').slice(0, 6).map((a) => <AmbienceTile key={a.id} id={a.id} />)}</div>
        <List className="!mt-5">{other && <SessionRow s={other} detail={late ? 'This morning’s session' : 'For tonight'} />}<Row icon={Shuffle} title="Surprise me" detail="A new session, chosen for you" onClick={() => go('/compose/surprise')} /><Row icon={Moon} title="Sleep session" detail="About 20 minutes, fading into sound" onClick={() => go('/compose/sleep')} /></List>
      </Section>
      {check && <p className="t-foot gutter mt-8 text-center text-ink2">You checked in {moodOf(check.mood).name.toLowerCase()} today. <button className="font-semibold text-tint" onClick={() => setSheet({ mood: check.mood })}>Change</button></p>}
      <CheckInSheet open={!!sheet} evening={sheet?.evening} mood={sheet?.mood} onClose={() => setSheet(null)} />
    </Screen>
  );
}
function SkyCard() {
  const c = useChart(); const w = useMemo(() => c && weather(c), [c, dayKey(), new Date().getHours()]);
  if (!c || !w) return <Section title="Your sky"><div className="gutter"><button className="card press w-full p-5 text-left" onClick={() => go('/astrology/birth')}><span className="t-head block">Add your birth details</span><span className="t-sub mt-1 block text-ink2">ALTERA works out your chart and today’s transits on this phone.</span></button></div></Section>;
  return <Section title="Your sky today" more="Astrology" onMore={() => go('/astrology')}><div className="gutter"><button className="press relative block w-full overflow-hidden rounded-[24px] p-5 text-left text-white" style={{ background: 'url(./art/dreamlife-s.webp) 50% 18%/cover' }} onClick={() => go('/astrology')}><span className="absolute inset-0 bg-[#3b2464]/45" /><span className="relative block"><span className="t-3 block">{w.headline}</span><span className="t-sub mt-1.5 block opacity-95">{w.text}</span><span className="t-sub mt-3 block font-semibold">{w.tip}</span></span></button></div></Section>;
}
