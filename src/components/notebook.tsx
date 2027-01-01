import { useState } from 'react';
import { Check, ChevronRight, Headphones, PenLine, X } from 'lucide-react';
import { useSettings } from '../lib/store.ts';
import { AREAS, questionOf, type Question } from '../content/index.ts';
import { allowed, answerText, chosen, fromBlueprint, noteOf, ownLines, starters, todaysQuestion } from '../lib/engine/notes.ts';
import { answer, confirmNote, forget, notToday, restore, skip } from '../lib/engine/notebook.ts';
import { cx, dayKey } from '../lib/util.ts';
import { go } from '../lib/nav.ts';
import { Button, IconButton, List, Sheet, toast, useClose } from './ui.tsx';
import { Posy, type Face } from './Posy.tsx';

export interface Draft { picks: string[]; own: string }
export const draftOf = (q: Question): Draft => ({ picks: noteOf(q.id)?.picks ?? [], own: noteOf(q.id)?.own ?? '' });
const many = (q: Question) => (q.many ?? 1) > 1;
export const toggle = (q: Question, d: Draft, id: string): Draft => ({ ...d, picks: d.picks.includes(id) ? d.picks.filter((x) => x !== id) : many(q) ? [...d.picks, id].slice(-q.many!) : [id] });

/** Tap an answer, or write your own. */
export function Answers({ q, d, set, onPick }: { q: Question; d: Draft; set: (d: Draft) => void; onPick?: (d: Draft) => void }) {
  const [write, setWrite] = useState(!!d.own); const told = fromBlueprint(q);
  const row = 'flex min-h-[54px] w-full items-center gap-3.5 px-4 py-3 text-left transition-colors active:bg-fill';
  return <><List className="!mt-5" footer={many(q) && q.many! < q.options.length ? `Choose up to ${q.many === 2 ? 'two' : 'three'}.` : many(q) ? 'Choose as many as you like.' : undefined}>
    {q.options.map((o) => { const on = d.picks.includes(o.id); return <button key={o.id} role={many(q) ? 'checkbox' : 'radio'} aria-checked={on} className={row} onClick={() => { const n = toggle(q, d, o.id); set(n); if (!many(q) && !write && n.picks.length) onPick?.(n); }}><span className="t-body min-w-0 flex-1">{o.text}</span><span className={cx('tick', on && 'on')}><Check size={16} strokeWidth={3} /></span></button>; })}
    {told && d.own !== told && <button className={row} onClick={() => { setWrite(true); set({ ...d, own: told }); }}><span className="min-w-0 flex-1"><span className="t-foot block text-ink2">From your Life Blueprint</span><span className="t-body block">“{told}”</span></span><ChevronRight size={17} className="shrink-0 text-ink3" /></button>}
    {write ? <label className="block px-4 py-3"><span className="t-foot block text-ink2">{q.id === 'off' || q.id === 'fake' ? 'Your own words to avoid, separated by commas' : 'In your own words'}</span><textarea autoFocus={!d.own} rows={2} maxLength={160} className="t-body mt-1 block w-full resize-none [field-sizing:content]" placeholder={q.own} value={d.own} onChange={(e) => set({ ...d, own: e.target.value })} /></label>
      : <button className={cx(row, 'text-tint')} onClick={() => setWrite(true)}><span className="t-body min-w-0 flex-1 font-medium">{q.id === 'off' || q.id === 'fake' ? 'Add your own words' : 'Say it my way'}</span><PenLine size={19} /></button>}
  </List></>;
}

/** What an answer changes, shown with the real line whenever there is one. */
export function Effect({ q }: { q: Question }) {
  useSettings(); const line = chosen(q).filter((o) => o.line && allowed(o.line)).at(-1)?.line; const own = ownLines().find((l) => l.q.id === q.id)?.text;
  return <div className="gutter mt-5"><div className="rounded-[22px] bg-tintsoft p-5">{line ? <><p className="t-foot flex items-center gap-1.5 font-semibold text-tint"><Headphones size={15} />You’ll hear this in your sessions</p><p className="t-read mt-2">{line}</p></> : own ? <><p className="t-foot font-semibold text-tint">In your affirmations, to read</p><p className="t-read mt-2">{own}</p></> : <p className="t-sub">{AREAS.find((a) => a.id === q.area)!.use}</p>}</div></div>;
}

export function Bubble({ face, text, hop }: { face: Face; text: string; hop?: number }) { return <div className="gutter flex items-end gap-1"><Posy size={96} mood={face} hop={hop} className="-ml-1" /><div key={text} className="rise card relative mb-3 flex-1 !rounded-[22px_22px_22px_6px] px-4 py-3.5" aria-live="polite"><p className="t-body">{text}</p></div></div>; }

/** One question, from asking to "got it". */
export function AskOne({ q, next, onNext, onSkip, sticky, write }: { q: Question; next: string; onNext: () => void; onSkip?: () => void; sticky?: boolean; write?: boolean }) {
  const [d, setD] = useState(() => draftOf(q)); const [done, setDone] = useState(false); const empty = !d.picks.length && !d.own.trim();
  const save = (x = d) => { answer(q.id, x.picks, x.own); setDone(true); document.querySelector('.screen')?.scrollTo({ top: 0 }); };
  const bar = cx('gutter grid gap-1', sticky ? 'sticky bottom-0 z-10 mt-auto bg-gradient-to-t from-bg from-65% pb-[max(16px,env(safe-area-inset-bottom))] pt-8' : 'mt-6');
  return <><Bubble face={done ? 'proud' : 'curious'} hop={done ? 1 : 0} text={done ? q.back : q.ask} />
    {done ? <div key="done" className="rise"><p className="t-sub gutter mt-4 text-ink2">{q.label}</p><p className="t-quote gutter mt-1 !text-[1.3rem]">{answerText(q)}</p><Effect q={q} /></div> : <Answers key={q.id} q={q} d={d} set={setD} onPick={write ? undefined : (x) => setTimeout(() => save(x), 240)} />}
    <div className={bar}>{done ? <><Button wide onClick={onNext}>{next}</Button><Button wide kind="plain" small onClick={() => setDone(false)}>Change my answer</Button></> : <><Button wide disabled={empty} onClick={() => save()}>That’s my answer</Button>{onSkip && <Button wide kind="plain" small onClick={onSkip}>Skip this one</Button>}</>}</div></>;
}
export function QuestionSheet({ id, onClose, onSaved }: { id: string | null; onClose: () => void; onSaved?: (q: Question) => void }) {
  const q = id ? questionOf(id) : undefined; return <Sheet open={!!q} onClose={onClose} title="A question for you" done={null} left={<Cancel />} tall>{q && <InSheet q={q} onSaved={onSaved} />}</Sheet>;
}
const Cancel = () => { const close = useClose(); return <button className="t-body press min-h-[44px] px-1 text-tint" onClick={close}>Close</button>; };
function InSheet({ q, onSaved }: { q: Question; onSaved?: (q: Question) => void }) { const close = useClose(); return <div className="pt-1"><AskOne q={q} next="Done" onNext={() => { onSaved?.(q); close(); }} onSkip={() => { skip(q.id); close(); }} /></div>; }

/** Removes a note and offers to bring it back. */
export function removeNote(q: Question) { const n = noteOf(q.id); if (!n) return; forget(q.id); toast('Note removed', { label: 'Undo', run: () => restore(q.id, n) }); }

/** The card on Home: five questions to begin with, and then at most one a day. */
export function PosyAsks() {
  const st = useSettings(); const [open, setOpen] = useState<string | null>(null); const first = starters(); const quiet = !st.askDaily || st.askedOn === dayKey(); const t = first.length ? null : todaysQuestion();
  const sheet = <QuestionSheet id={open} onClose={() => setOpen(null)} />; if (quiet || (!first.length && !t)) return sheet;
  const close = <IconButton icon={X} glass={false} size={18} label="Not today" onClick={notToday} />;
  if (first.length) return <div className="gutter mt-6"><div className="card relative p-5 pr-12"><div className="absolute right-1.5 top-1.5 text-ink3">{close}</div><div className="flex items-center gap-4"><Posy head still size={54} /><div className="min-w-0 flex-1"><h2 className="t-head">{first.length === 5 ? 'Can I get to know you?' : 'Shall we finish?'}</h2><p className="t-sub mt-0.5 text-ink2">{first.length === 5 ? 'Five quick questions, so your sessions sound like your life.' : first.length === 1 ? 'One question left.' : `${['', '', 'Two', 'Three', 'Four'][first.length]} questions left.`}</p></div></div><div className="mt-4"><Button small onClick={() => go('/notebook/ask')}>{first.length === 5 ? 'Ask me' : 'Carry on'}</Button></div></div>{sheet}</div>;
  const q = t!.q;
  return <div className="gutter mt-6"><div className="card relative p-5 pr-12"><div className="absolute right-1.5 top-1.5 text-ink3">{close}</div><p className="t-foot font-semibold text-tint">{t!.check ? 'Is this still true?' : `${st.companion}’s question for today`}</p>
    {t!.check ? <><p className="t-sub mt-1.5 text-ink2">{q.label}</p><p className="t-read">{answerText(q)}</p><div className="mt-4 flex flex-wrap gap-2"><Button small onClick={() => { confirmNote(q.id); toast('Still true. Noted.'); }}>Still true</Button><Button small kind="soft" onClick={() => setOpen(q.id)}>It’s changed</Button></div></>
      : <><p className="t-read mt-1.5">{q.ask}</p><div className="mt-4"><Button small onClick={() => setOpen(q.id)}>Answer</Button></div></>}</div>{sheet}</div>;
}
