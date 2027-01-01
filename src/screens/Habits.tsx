import { useState } from 'react';
import { Archive, Flame, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { all, del, patch, put, useAll, useRow, type Habit } from '../lib/store.ts';
import { bestStreak, dueOn, rate, streak } from '../lib/engine/habits.ts';
import { focusOf } from '../content/focus.ts';
import { addDays, cx, dayKey, fmt, fromKey, plural, uid } from '../lib/util.ts';
import { back, go } from '../lib/nav.ts';
import { Button, confirmAlert, Empty, IconButton, List, Ring, Row, Screen, Section, Segmented, Sheet, Tick, toast, useClose } from '../components/ui.tsx';
import { Heat, MonthGrid } from '../components/charts.tsx';
import { useToday } from './Home.tsx';
import { CancelLink } from './CheckIn.tsx';
import { guessIcon, HabitIcon, ICONS, toggleHabit } from './habitIcons.tsx';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'], LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const daysLabel = (d: number[]) => (d.length === 7 ? 'Every day' : d.length === 5 && !d.includes(0) && !d.includes(6) ? 'Weekdays' : d.length === 2 && d.includes(0) && d.includes(6) ? 'Weekends' : [...d].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((x) => LONG[x].slice(0, 3)).join(', '));
export function Habits() {
  const day = useToday(); const hs = useAll('habits'); const live = hs.filter((h) => !h.archived); const k = dayKey(); const due = live.filter((h) => dueOn(h, k)); const done = due.filter((h) => h.log[k]).length; const [edit, setEdit] = useState<Partial<Habit> | null>(null); const [old, setOld] = useState(false); const arch = hs.filter((h) => h.archived); const ideas = focusOf(day.focus).habits.filter((n) => !live.some((h) => h.name === n));
  const level = (d: string) => { const q = live.filter((h) => dueOn(h, d)); return q.length ? q.filter((h) => h.log[d]).length / q.length : null; }; const label = (d: string) => { const q = live.filter((h) => dueOn(h, d)); return `${fmt(d, { weekday: 'short', month: 'short', day: 'numeric' })}: ${q.length ? `${q.filter((h) => h.log[d]).length} of ${q.length} kept` : 'nothing due'}`; };
  return <Screen back title="Habits" art="health" right={<IconButton icon={Plus} label="New habit" onClick={() => setEdit({})} />}>
    {live.length ? <>
      <div className="gutter mt-2 flex items-center gap-5"><Ring value={due.length ? (done / due.length) * 100 : 0} size={92} width={10} label={`${done} of ${due.length} done today`}><span className="t-3 num">{done}/{due.length}</span></Ring><div><p className="t-3">{!due.length ? 'Nothing due today' : done === due.length ? 'All kept. That’s the day.' : done ? 'Nicely moving' : 'Start with the easiest'}</p><p className="t-sub mt-0.5 text-ink2">Missing once is a day. Coming back is the habit.</p></div></div>
      <List>{live.map((h) => { const n = streak(h); const on = !!h.log[k]; const isDue = h.days.includes(fromKey(k).getDay()); return <div key={h.id} className="flex items-center gap-3.5 px-4 py-3"><span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors', on ? 'bg-tint text-on' : 'bg-tintsoft text-tint')}><HabitIcon id={h.icon} size={20} /></span><button className="min-w-0 flex-1 text-left" onClick={() => go(`/habit/${h.id}`)}><span className="t-body block font-medium">{h.name}</span><span className="t-foot mt-0.5 flex items-center gap-1 text-ink2">{n > 1 && <Flame size={13} className="text-tint" />}{n > 1 ? `${n} in a row` : daysLabel(h.days)}</span><span className="mt-2 flex gap-1" aria-hidden>{Array.from({ length: 7 }, (_, i) => addDays(k, i - 6)).map((d) => <i key={d} className={cx('h-1.5 flex-1 rounded-full', h.log[d] ? 'bg-tint' : h.days.includes(fromKey(d).getDay()) ? 'bg-fill' : 'bg-transparent')} />)}</span></button>{isDue && <Tick on={on} label={h.name} onClick={() => toggleHabit(h, k)} />}</div>; })}</List>
      <Section title="Your pattern"><div className="gutter"><div className="card p-5"><Heat level={level} label={label} /></div></div></Section></> : <Empty art="health" title="One small thing, most days" text="Choose something you could do on your worst day. You can always grow it later." action="Add a habit" onAction={() => setEdit({})} />}
    {ideas.length > 0 && <List header={`Good for ${focusOf(day.focus).name.toLowerCase()}`}>{ideas.map((n) => <Row key={n} title={n} right={<Button small kind="soft" label={`Add ${n}`} onClick={() => setEdit({ name: n, icon: guessIcon(n) })}>Add</Button>} />)}</List>}
    {arch.length > 0 && <List><Row icon={Archive} title="Archived" value={arch.length} onClick={() => setOld(!old)} />{old && arch.map((h) => <Row key={h.id} title={h.name} onClick={() => go(`/habit/${h.id}`)} />)}</List>}
    <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit habit' : 'New habit'} done={null} left={<CancelLink />}>{edit && <HabitForm h={edit} />}</Sheet>
  </Screen>;
}
function HabitForm({ h }: { h: Partial<Habit> }) {
  const close = useClose(); const [name, setName] = useState(h.name ?? ''), [icon, setIcon] = useState(h.icon ?? ''), [days, setDays] = useState(h.days ?? [0, 1, 2, 3, 4, 5, 6]), [time, setTime] = useState<Habit['time']>(h.time ?? 'morning'); const shown = icon || guessIcon(name);
  const save = () => { put('habits', { id: h.id ?? uid(), name: name.trim(), icon: shown, days, time, log: h.log ?? {}, createdAt: h.createdAt ?? new Date().toISOString(), archived: h.archived }); toast(h.id ? 'Saved' : 'Habit added'); close(); };
  return <div className="gutter"><div className="card flex items-center gap-3.5 p-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-tint text-on"><HabitIcon id={shown} /></span><input autoFocus={!h.name} className="t-3 grow" placeholder="Drink water first" aria-label="Habit name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></div>
    <h3 className="t-head mb-2.5 mt-6">Days</h3><div className="flex justify-between">{[1, 2, 3, 4, 5, 6, 0].map((d) => { const on = days.includes(d); return <button key={d} aria-pressed={on} aria-label={LONG[d]} className={cx('t-sub press grid h-11 w-11 place-items-center rounded-full font-semibold', on ? 'bg-tint text-on' : 'bg-card text-ink2')} onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])}>{DAYS[d]}</button>; })}</div>
    <h3 className="t-head mb-2.5 mt-6">When</h3><Segmented label="Time of day" value={time} set={setTime} items={[{ id: 'morning', name: 'Morning' }, { id: 'day', name: 'Daytime' }, { id: 'evening', name: 'Evening' }]} />
    <h3 className="t-head mb-2.5 mt-6">Icon</h3><div className="grid grid-cols-8 gap-1.5">{Object.keys(ICONS).map((i) => <button key={i} aria-label={i} aria-pressed={i === shown} className={cx('press grid aspect-square place-items-center rounded-full', i === shown ? 'bg-tint text-on' : 'text-ink2')} onClick={() => setIcon(i)}><HabitIcon id={i} size={20} /></button>)}</div>
    <div className="mt-6"><Button wide disabled={!name.trim() || !days.length} onClick={save}>{h.id ? 'Save' : 'Add habit'}</Button></div></div>;
}
export function HabitPage({ id }: { id: string }) {
  const h = useRow('habits', id); const [month, setMonth] = useState(dayKey().slice(0, 7)); const [edit, setEdit] = useState(false); if (!h) return <Screen back title="Habit"><Empty title="This habit isn’t here" text="It may have been deleted." /></Screen>;
  const goals = all('goals').filter((g) => g.habits.includes(id) && g.status === 'active'); const Stat = ({ v, l }: { v: string | number; l: string }) => <div className="text-center"><div className="t-1 num">{v}</div><div className="t-foot text-ink2">{l}</div></div>;
  return <Screen back title={h.name} sub={daysLabel(h.days)} art="health" right={<IconButton icon={Pencil} size={19} label="Edit habit" onClick={() => setEdit(true)} />}>
    <div className="gutter mt-3"><div className="card grid grid-cols-3 py-5"><Stat v={streak(h)} l="Current streak" /><Stat v={bestStreak(h)} l="Best streak" /><Stat v={`${Math.round(rate(h) * 100)}%`} l="Last 4 weeks" /></div></div>
    <div className="gutter mt-5"><div className="card p-3 pb-4"><MonthGrid month={month} set={setMonth} max={dayKey()} onDay={(k) => toggleHabit(h, k)} render={(k) => ({ on: !!h.log[k], label: h.log[k] ? 'kept' : 'not kept' })} /><p className="t-foot mt-3 text-center text-ink2">Tap a day to correct it.</p></div></div>
    {goals.length > 0 && <List header="Feeds into">{goals.map((g) => <Row key={g.id} title={g.name} value={`${g.progress}%`} onClick={() => go(`/goal/${g.id}`)} />)}</List>}
    <List footer={`${plural(Object.keys(h.log).length, 'time')} since ${fmt(h.createdAt, { month: 'long', day: 'numeric' })}.`}>{h.archived ? <Row icon={RotateCcw} title="Bring it back" chevron={false} onClick={() => patch('habits', id, { archived: false })} /> : <Row icon={Archive} title="Archive" detail="Keeps the history, stops the reminders on Home" chevron={false} onClick={() => { patch('habits', id, { archived: true }); back(); }} />}<Row icon={Trash2} danger title="Delete habit" chevron={false} onClick={async () => { if (await confirmAlert({ title: `Delete “${h.name}”?`, text: 'Its history goes too. Archiving keeps it.', yes: 'Delete', danger: true })) { back(); del('habits', id); } }} /></List>
    <Sheet open={edit} onClose={() => setEdit(false)} title="Edit habit" done={null} left={<CancelLink />}><HabitForm h={h} /></Sheet></Screen>;
}
