import { useState, type ReactNode } from 'react';
import { Check, ChevronRight, PenLine, Umbrella } from 'lucide-react';
import { get, useAll, type DayPlan, type Plan } from '../lib/store.ts';
import { toggleAction } from '../lib/engine/daily.ts';
import { addStep, answersTo, cleanBlock, cleanThen, hurdlesFor, planOf, planText, setStepPlan } from '../lib/engine/plans.ts';
import { cx, dayKey } from '../lib/util.ts';
import { go } from '../lib/nav.ts';
import type { CategoryId } from '../content/index.ts';
import { Button, List, Sheet, Tick, toast, useClose } from './ui.tsx';
import { Bubble } from './notebook.tsx';

/** One if-then sentence, small, under the thing it belongs to. */
export const PlanLine = ({ plan, className }: { plan: Plan; className?: string }) => <span className={cx('t-foot mt-1 flex items-start gap-1.5', className ?? 'text-ink2')}><Umbrella size={14} strokeWidth={2.1} className="mt-[2px] shrink-0" aria-hidden /><span className="min-w-0">{planText(plan)}</span></span>;

interface Asking { about: string; cat: CategoryId; goal?: boolean; plan?: Plan; hello?: string; onSave: (p: Plan) => void; onRemove?: () => void }
/** Two questions: what might stop you, and what you'll do if it does. */
export function PlanSheet({ open, onClose, ...a }: Asking & { open: boolean; onClose: () => void }) { return <Sheet open={open} onClose={onClose} title="If it gets hard" done={null} left={<CloseText text={a.hello ? 'Not now' : 'Close'} />} tall><Ask {...a} /></Sheet>; }
const CloseText = ({ text }: { text: string }) => { const close = useClose(); return <button className="t-body press min-h-[44px] whitespace-nowrap px-1 text-tint" onClick={close}>{text}</button>; };

function Choices({ label, items, value, own, pick, write, field, hint }: { label: string; items: readonly string[]; value: string; own: boolean; pick: (t: string) => void; write: (t: string) => void; field: string; hint: string }) {
  const row = 'flex min-h-[54px] w-full items-center gap-3.5 px-4 py-3 text-left transition-colors active:bg-fill'; const up = (t: string) => t[0].toUpperCase() + t.slice(1);
  return <div role="radiogroup" aria-label={label}><List className="!mt-5">{items.map((t) => { const on = !own && value === t; return <button key={t} role="radio" aria-checked={on} className={row} onClick={() => pick(t)}><span className="t-body min-w-0 flex-1">{up(t)}</span><span className={cx('tick', on && 'on')}><Check size={16} strokeWidth={3} /></span></button>; })}
    {own ? <label className="block px-4 py-3"><span className="t-foot block text-ink2">{field}</span><textarea autoFocus={!value} rows={2} maxLength={120} autoCapitalize="none" className="t-body mt-1 block w-full resize-none [field-sizing:content]" placeholder={hint} value={value} onChange={(e) => write(e.target.value.replace(/\n/g, ' '))} /></label> : <button className={cx(row, 'text-tint')} onClick={() => write('')}><span className="t-body min-w-0 flex-1 font-medium">Something else</span><PenLine size={19} /></button>}</List></div>;
}
/** Stays in reach on small screens, but never covers the box you're typing in. The negative offset covers the sheet's own bottom padding. */
const bar = (typing: boolean) => typing ? 'gutter mt-6 grid gap-1' : 'gutter sticky z-10 mt-2 grid gap-1 bg-gradient-to-t from-bg from-80% pt-9 bottom-[calc(-1*max(28px,env(safe-area-inset-bottom)))] -mb-[max(28px,env(safe-area-inset-bottom))] pb-[max(28px,env(safe-area-inset-bottom))] empty:hidden';
function Ask({ about, cat, goal, plan, hello, onSave, onRemove }: Asking) {
  const close = useClose(); const hurdles = hurdlesFor(cat, !!goal).map((h) => h.block); const [at, setAt] = useState<'block' | 'then'>('block'); const [block, setBlock] = useState(plan?.block ?? ''); const [then, setThen] = useState(plan?.then ?? '');
  const [ownB, setOwnB] = useState(!!plan && !hurdles.includes(plan.block)); const b = cleanBlock(block); const answers = answersTo(b); const [ownT, setOwnT] = useState(!!plan && !answers.includes(plan.then)); const t = cleanThen(then); const top = () => document.querySelector('.sheet .noscroll')?.scrollTo({ top: 0 });
  const next = (v: string) => { if (v !== plan?.block && !(ownT && then.trim())) { setThen(''); setOwnT(false); } setAt('then'); top(); };
  if (at === 'block') return <div className="pt-1"><Bubble face="curious" text={`${hello ? `${hello} ` : ''}What might stop you?`} /><p className="t-sub gutter mt-3 px-9 text-center text-ink2">{about}</p>
    <Choices label="What might stop you?" items={hurdles} value={block} own={ownB} field="If…" hint="my shift runs late" pick={(v) => { setOwnB(false); setBlock(v); setTimeout(() => next(v), 220); }} write={(v) => { setOwnB(true); setBlock(v); }} />
    <div className={bar(ownB)}>{(ownB || (plan && block)) && <Button wide disabled={!b} onClick={() => next(b)}>Next</Button>}{plan && onRemove && <Button wide kind="plain" small onClick={() => { onRemove(); close(); }}>Remove this plan</Button>}</div></div>;
  return <div className="pt-1"><Bubble face="thinking" text="If that happens, what will you do?" /><div className="gutter mt-3 text-center"><button className="t-sub press min-h-[44px] rounded-full bg-tintsoft px-4.5 py-2 font-medium text-tint" aria-label={`If ${b}. Change this`} onClick={() => { setAt('block'); top(); }}>If {b}</button></div>
    <Choices label="What will you do?" items={answers} value={then} own={ownT} field="Then I’ll…" hint="do ten minutes before breakfast" pick={(v) => { setOwnT(false); setThen(v); }} write={(v) => { setOwnT(true); setThen(v); }} />
    <div className={bar(ownT)}><div aria-live="polite">{t && <p className="t-quote pb-4 text-center !text-[1.2rem]">{planText({ block: b, then: t })}</p>}</div><Button wide disabled={!t} onClick={() => { onSave({ block: b, then: t }); close(); }}>Save my plan</Button></div></div>;
}

/** On a goal: the plan if there is one, or the question if there isn't. */
export function PlanCard({ plan, live, onOpen }: { plan?: Plan; live: boolean; onOpen: () => void }) {
  if (!plan) return live ? <div className="gutter mt-7"><div className="card p-5"><h2 className="t-head">What might stop you?</h2><p className="t-sub mt-0.5 text-ink2">Two quick questions, so a hard day already has a plan.</p><div className="mt-4"><Button small kind="soft" icon={Umbrella} onClick={onOpen}>Make a plan</Button></div></div></div> : null;
  return <div className="gutter mt-7"><button className="press flex w-full items-center gap-4 rounded-[22px] bg-tintsoft p-5 text-left" aria-label={`${planText(plan)} Change this plan`} onClick={onOpen}><span className="min-w-0 flex-1"><span className="t-foot flex items-center gap-1.5 font-semibold text-tint"><Umbrella size={15} strokeWidth={2.2} />If it gets hard</span><span className="t-read mt-1.5 block">{planText(plan)}</span></span><ChevronRight size={18} className="shrink-0 text-ink3" /></button></div>;
}

/** Today's priorities, each with its plan for the hard part. Steps you added yourself open their plan when tapped. */
export function Priorities({ day, header, className }: { day: DayPlan; header?: string; className?: string }) {
  useAll('goals'); const [open, setOpen] = useState<string | null>(null); const cur = day.actions.find((a) => a.id === open);
  return <><List header={header} className={className} tip="priorities">{day.actions.map((a) => { const g = a.goal ? get('goals', a.goal) : undefined; const plan = a.done ? undefined : planOf(a); const words = <><span className={cx('t-body block transition-colors', a.done && 'text-ink3 line-through decoration-1')}>{a.text}</span>{g && <button className="t-foot mt-0.5 block max-w-full truncate text-left text-tint" onClick={() => go(`/goal/${g.id}`)}>{g.name}</button>}{plan && <PlanLine plan={plan} />}</>;
    return <div key={a.id} className="flex min-h-[56px] items-center gap-3.5 px-4 py-3"><Tick on={!!a.done} label={a.text} onClick={() => toggleAction(day, a.id)} />{a.added && !a.done ? <button className="min-w-0 flex-1 text-left" aria-label={`${a.text}. ${a.plan ? 'Change the plan' : 'Make a plan'}`} onClick={() => setOpen(a.id)}>{words}{!a.plan && <span className="t-foot mt-0.5 block text-tint">Plan for the hard part</span>}</button> : <span className="min-w-0 flex-1">{words}</span>}</div>; })}</List>
    <PlanSheet open={!!cur} onClose={() => setOpen(null)} about={cur?.text ?? ''} cat={cur?.cat ?? 'dreamlife'} plan={cur?.plan} onSave={(p) => { setStepPlan(cur!.id, p); toast('Plan saved'); }} onRemove={() => setStepPlan(cur!.id)} /></>;
}

/** What to do with a session's real-life step: plan it, just add it, or see that it's there. */
export function StepActions({ text, cat, light, children }: { text: string; cat: CategoryId; light?: boolean; children?: ReactNode }) {
  const days = useAll('days'); const a = days.find((d) => d.id === dayKey())?.actions.find((x) => x.text === text); const [open, setOpen] = useState(false);
  const add = (p?: Plan) => { const undo = addStep(text, p, cat); if (a) toast('Plan saved'); else toast(p ? 'On today’s list, with your plan' : 'Added to today', { label: 'Undo', run: undo }); };
  return <>{a && <><p className={cx('t-sub flex min-h-[32px] items-center gap-2 font-semibold', light ? 'justify-center' : 'text-sage')}><Check size={19} />{a.done ? 'Done today' : 'On today’s list'}</p>{a.plan && !a.done && <PlanLine plan={a.plan} className={light ? 'mx-auto max-w-[300px] justify-center text-left opacity-95' : 'text-ink2'} />}</>}
    <div className={cx('flex flex-wrap gap-2.5', a ? 'mt-3' : light ? 'mt-5' : 'mt-4', light && 'justify-center')}>{!a?.done && <Button small kind={light ? (a ? 'veil' : 'white') : a ? 'soft' : 'fill'} icon={Umbrella} onClick={() => setOpen(true)}>{a?.plan ? 'Change the plan' : a ? 'Plan for the hard part' : 'Plan it'}</Button>}{!a && <Button small kind={light ? 'veil' : 'soft'} onClick={() => add()}>Just add it</Button>}{children}</div>
    <PlanSheet open={open} onClose={() => setOpen(false)} about={text} cat={cat} plan={a?.plan} onSave={add} onRemove={a?.plan ? () => setStepPlan(a.id) : undefined} /></>;
}
