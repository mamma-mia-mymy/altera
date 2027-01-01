import { useState } from 'react';
import { BookOpen, Check, Flame, Play, Plus, Repeat2, Sparkle } from 'lucide-react';
import { get, patch, put, useAll, useRow, useSettings } from '../lib/store.ts';
import { buildDay, toggleAction } from '../lib/engine/daily.ts';
import { toSession } from '../lib/engine/affirm.ts';
import { dueOn } from '../lib/engine/habits.ts';
import { FOCUSES, focusOf } from '../content/focus.ts';
import { cx, dayOf, fmt, uid } from '../lib/util.ts';
import { go } from '../lib/nav.ts';
import { Button, Cover, List, Row, Screen, Section, Sheet, Tick, toast, useClose } from '../components/ui.tsx';
import { Posy } from '../components/Posy.tsx';
import { SessionCard, SessionRow, start } from '../components/session.tsx';
import { useToday } from './Home.tsx';
import { CheckInSheet } from './CheckIn.tsx';
import { guessIcon } from './habitIcons.tsx';
import { practice, useChart } from '../lib/astroText.ts';

const DEST: Record<string, string> = { listen: '#play', affirm: '/studio', priorities: '#plan', habits: '/habits', step: '/blueprint', journal: '/journal/new/question', review: '#review', night: '#night' };
export function useRoutine() {
  const day = useToday(); const s = useSettings(); const habits = useAll('habits'); const entries = useAll('journal'); const sessions = useAll('sessions'); const check = useRow('checkins', day.id);
  const heard = (id: string) => dayOf(sessions.find((x) => x.id === id)?.lastPlayed) === day.id; const due = habits.filter((h) => dueOn(h, day.id));
  const auto: Record<string, boolean> = { listen: heard(day.sessionId), night: heard(day.eveningId), habits: due.length > 0 && due.every((h) => h.log[day.id]), step: day.actions.some((a) => a.done), journal: entries.some((e) => e.date === day.id), review: !!check?.evening };
  return { day, items: s.routine.filter((r) => r.on).map((r) => ({ ...r, done: day.routine[r.id] ?? auto[r.id] ?? false })) };
}

export function Day() {
  const { day, items } = useRoutine(); const s = useSettings(); const focus = focusOf(day.focus); const [pickFocus, setPick] = useState(false); const [review, setReview] = useState(false); const chart = useChart(); const habits = useAll('habits'); useAll('sessions');
  const am = get('sessions', day.sessionId), pm = get('sessions', day.eveningId); const has = habits.some((h) => h.name === day.habit && !h.archived); const pr = chart && s.astroOn ? practice(chart, day.id) : null;
  const act = (id: string) => { const d = DEST[id]; if (!d) return; if (d === '#play' && am) start(am); else if (d === '#night' && pm) start(pm); else if (d === '#review') setReview(true); else if (d === '#plan') document.getElementById('plan')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); else go(d); };
  const hear = () => { const x = toSession(`${focus.name} affirmations`, day.affs); put('sessions', x); start(x); };
  return (
    <Screen back title="Your day" sub={fmt(day.id, { weekday: 'long', month: 'long', day: 'numeric' })} art={focus.cat} right={<Button kind="glass" small icon={Repeat2} onClick={() => setPick(true)}>{focus.name}</Button>}>
      <section className="gutter mt-4 text-center"><p className="t-sub font-medium text-ink2">Who you are today</p><p className="t-quote mt-2">{day.identity}</p><p className="t-read mx-auto mt-4 max-w-[330px] text-ink2">{day.shift}</p></section>
      {am && <div className="gutter mt-7"><SessionCard s={am} kicker="Listen first" /></div>}
      <List header="Three priorities"><div id="plan" />{day.actions.map((a) => <div key={a.id} className="flex min-h-[56px] items-center gap-3.5 px-4 py-3"><Tick on={!!a.done} label={a.text} onClick={() => toggleAction(day, a.id)} /><span className="min-w-0 flex-1"><span className={cx('t-body block', a.done && 'text-ink3 line-through decoration-1')}>{a.text}</span>{a.goal && <button className="t-foot mt-0.5 text-tint" onClick={() => go(`/goal/${a.goal}`)}>{get('goals', a.goal)?.name}</button>}</span></div>)}</List>
      <List header="Your routine" footer={<button className="-my-2 min-h-11 font-semibold text-tint" onClick={() => go('/profile/routine')}>Edit routine</button>}>{(['morning', 'day', 'evening'] as const).flatMap((p) => items.filter((r) => r.part === p).map((r) => <Row key={r.id} lead={<Tick on={r.done} label={r.label} onClick={() => patch('days', day.id, { routine: { ...day.routine, [r.id]: !r.done } })} />} title={r.label} detail={{ morning: 'Morning', day: 'Daytime', evening: 'Evening' }[p]} right={DEST[r.id] && !r.done ? <Button small kind="plain" label={`Go to ${r.label}`} onClick={() => act(r.id)}>Go</Button> : undefined} />))}</List>
      <Section title="Said to you today"><div className="gutter"><div className="card divide-y divide-line px-5">{day.affs.map((l) => <p key={l.id} className="t-read py-4">{l.text}</p>)}</div><div className="mt-4 flex gap-2.5"><Button small icon={Play} onClick={hear}>Hear all {day.affs.length}</Button><Button small kind="soft" onClick={() => go('/studio')}>Make more</Button></div></div></Section>
      <List header="Worth a minute">
        <Row icon={BookOpen} title={day.question} detail="Journal question" onClick={() => go('/journal/new/question')} />
        <Row icon={Flame} title={day.challenge} detail="Today’s challenge" right={<Tick on={!!day.challengeDone} label="Challenge done" onClick={() => patch('days', day.id, { challengeDone: !day.challengeDone })} />} />
        <Row icon={Sparkle} title={day.habit} detail={has ? 'Already one of your habits' : 'Suggested habit'} right={has ? <Check size={20} className="text-sage" /> : <Button small kind="soft" icon={Plus} onClick={() => { put('habits', { id: uid(), name: day.habit, icon: guessIcon(day.habit), days: [0, 1, 2, 3, 4, 5, 6], time: 'day', log: {}, createdAt: new Date().toISOString() }); toast('Added to your habits'); }}>Add</Button>} />
        {pr && <Row title={pr.text} detail={`For your ${pr.body === 'Ascendant' ? `${pr.sign} rising` : `${pr.body} in ${pr.sign}`}`} lead={<span className="w-[21px] text-center text-lg text-lav">☽{'\uFE0E'}</span>} />}
      </List>
      {pm && <List header="For tonight"><SessionRow s={pm} /></List>}
      <p className="t-foot gutter mt-6 px-9 text-center text-ink2">Put together on this phone from ALTERA’s written library and your own goals. It works without a connection.</p>
      <Sheet open={pickFocus} onClose={() => setPick(false)} title="Change today’s focus" done="Close"><FocusPick now={day.focus} /></Sheet>
      <CheckInSheet open={review} evening onClose={() => setReview(false)} />
    </Screen>
  );
}
function FocusPick({ now }: { now: string }) {
  const close = useClose();
  return <div className="gutter"><div className="mb-4 flex items-center gap-3"><Posy mood="curious" size={64} /><p className="t-sub text-ink2">What does today need? I’ll rebuild the plan around it. Ticked priorities start fresh.</p></div><div className="grid grid-cols-2 gap-3">{FOCUSES.map((f) => <button key={f.id} className="press text-left" aria-pressed={f.id === now} onClick={() => { if (f.id !== now) { buildDay(undefined, f.id); toast(`Today is ${f.name.toLowerCase()} now`); } close(); }}><Cover art={f.cat} small scrim className={cx('h-28', f.id === now && 'outline-3 outline-offset-2 outline-tint')}><span className="t-head absolute bottom-3 left-3.5 z-10 text-white">{f.name}</span></Cover></button>)}</div></div>;
}
