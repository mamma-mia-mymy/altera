import { useMemo, useState } from 'react';
import { ChevronRight, ListPlus, MessageCircleQuestion, Trash2 } from 'lucide-react';
import { setSettings, useSettings } from '../lib/store.ts';
import { AREAS, QUESTIONS, type Area, type Question } from '../content/index.ts';
import { answerText, count, noteOf, stale, starters, unanswered } from '../lib/engine/notes.ts';
import { answer, confirmNote, forgetAll, skip } from '../lib/engine/notebook.ts';
import { cx, plural } from '../lib/util.ts';
import { go, replace } from '../lib/nav.ts';
import { Button, confirmAlert, Cover, List, Row, Screen, Sheet, toast, Toggle, useClose } from '../components/ui.tsx';
import { Answers, AskOne, draftOf, Effect, removeNote } from '../components/notebook.tsx';
import { Posy } from '../components/Posy.tsx';
import { CancelLink } from './CheckIn.tsx';
import { LIFE } from './Blueprint.tsx';

const LIFE_IN: Partial<Record<Area, string[]>> = { life: ['lifestyle', 'travel'], lover: ['love'], money: ['money', 'career'] };

export function Notebook() {
  const st = useSettings(); const [edit, setEdit] = useState<Question | null>(null); const n = count(); const left = unanswered(); const old = new Set(stale().map((q) => q.id));
  return <Screen back title={`${st.companion}’s Notebook`} art="dreamlife" sub={n ? `${plural(n, 'note')}, all yours to change.` : 'Nothing in here yet.'}>
    {!n ? <div className="gutter mt-3"><div className="card flex flex-col items-center p-6 text-center"><Posy mood="curious" size={120} /><p className="t-read mt-3">What do you want your life to look like? Who’s in it? How do you like to be told you’re wonderful? I’d like to write it down properly.</p><div className="mt-5 w-full"><Button wide onClick={() => go('/notebook/ask')}>Ask me five questions</Button></div></div></div>
      : left.length > 0 && <div className="gutter mt-2"><Button wide icon={MessageCircleQuestion} onClick={() => go('/notebook/ask')}>Ask me more</Button></div>}
    {AREAS.map((a) => { const qs = QUESTIONS.filter((q) => q.area === a.id); const mine = qs.filter((q) => noteOf(q.id)); const open = qs.length - mine.length; const life = LIFE.filter((l) => LIFE_IN[a.id]?.includes(l.id) && st.blueprint[l.id]?.trim());
      return <section key={a.id} className="mt-9" aria-label={a.name}><div className="gutter flex items-center gap-4"><Cover art={a.art} small className="h-12 w-12 shrink-0 !rounded-2xl" /><div className="min-w-0 flex-1"><h2 className="t-3">{a.name}</h2><p className="t-sub text-ink2 [text-wrap:balance]">{a.line}</p></div></div>
        <List className="!mt-4" footer={mine.length ? a.use.replace('Posy', st.companion) : undefined}>
          {mine.map((q) => <button key={q.id} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors active:bg-fill" onClick={() => setEdit(q)}><span className="min-w-0 flex-1"><span className="t-foot block text-ink2">{q.label}{old.has(q.id) && <span className="font-semibold text-tint">, still true?</span>}</span><span className="t-read mt-0.5 block break-words">{answerText(q)}</span></span><ChevronRight size={17} className="shrink-0 text-ink3" /></button>)}
          {life.map((l) => <button key={l.id} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors active:bg-fill" onClick={() => go('/blueprint/life')}><span className="min-w-0 flex-1"><span className="t-foot block text-ink2">{l.name}, from your Life Blueprint</span><span className="t-read clamp2 mt-0.5 block break-words">{st.blueprint[l.id]}</span></span><ChevronRight size={17} className="shrink-0 text-ink3" /></button>)}
          {open > 0 && <Row icon={ListPlus} title={mine.length ? `${plural(open, 'more question')}` : open === 1 ? 'Answer this one' : `Answer these ${open}`} onClick={() => go(`/notebook/ask/${a.id}`)} />}
        </List></section>; })}
    <List header="How it works" footer={`Your notes stay on this phone and in the backups you make. They’re never sent anywhere, and ${st.companion} only learns from these questions, not from your chat.`}>
      <Row title="One question a day" right={<Toggle label="One question a day" on={st.askDaily} set={(askDaily) => setSettings({ askDaily })} />} />
      {n > 0 && <Row icon={Trash2} danger chevron={false} title="Remove every note" onClick={async () => { if (await confirmAlert({ title: 'Remove every note?', text: `Your sessions and affirmations go back to being general, and what you told ${st.companion} leaves the chat too. This can’t be undone.`, yes: 'Remove all', danger: true })) { forgetAll(); toast('The notebook’s empty again'); } }} />}
    </List>
    <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.label} done={null} left={<CancelLink />} tall>{edit && <Edit key={edit.id} q={edit} old={old.has(edit.id)} />}</Sheet>
  </Screen>;
}

function Edit({ q, old }: { q: Question; old: boolean }) {
  const close = useClose(); const [d, setD] = useState(() => draftOf(q)); const was = draftOf(q); const same = d.own.trim() === was.own && d.picks.length === was.picks.length && d.picks.every((p) => was.picks.includes(p)); const empty = !d.picks.length && !d.own.trim();
  return <div className="pb-2"><p className="t-read gutter">{q.ask}</p><Answers q={q} d={d} set={setD} /><div className="gutter mt-6 grid gap-1">{old && same ? <Button wide onClick={() => { confirmNote(q.id); toast('Still true. Noted.'); close(); }}>Still true</Button> : <Button wide disabled={same || empty} onClick={() => { answer(q.id, d.picks, d.own); toast('Note updated'); close(); }}>Save</Button>}<Button wide kind="plain" onClick={() => { removeNote(q); close(); }}>Remove this note</Button></div>{same && <Effect q={q} />}</div>;
}

/** Questions one after another, each with the whole screen to itself. */
export function Ask({ area }: { area?: string }) {
  const st = useSettings(); const list = useMemo(() => { const a = AREAS.find((x) => x.id === area)?.id; if (a) return unanswered(a); const s = starters(); return s.length ? s : unanswered().slice(0, 5); }, [area]); const [i, setI] = useState(0); const q = list[i]; const got = list.filter((x) => noteOf(x.id));
  const next = () => { setI(i + 1); document.querySelector('.screen')?.scrollTo({ top: 0 }); }; const more = unanswered().length;
  if (!q) return <Screen back label={`${st.companion}’s Notebook`} pad={false}><div className="rise flex min-h-[calc(100dvh-52px-env(safe-area-inset-top))] flex-col"><div className="gutter flex flex-col items-center pt-4 text-center"><Posy mood={got.length ? 'proud' : 'happy'} size={140} hop={1} /><h1 className="t-1 mt-4">{got.length ? 'It’s all written down' : list.length ? 'Another day, then' : 'You’ve told me everything'}</h1><p className="t-body mt-2 max-w-[320px] text-ink2">{got.length ? 'Your sessions, affirmations and the way I talk to you already fit a little better.' : list.length ? 'I’ll keep the questions warm. They’re in the notebook whenever you like.' : 'There’s nothing left to ask. You can change any of it whenever you change.'}</p></div>
    {got.length > 0 && <List className="!mt-6">{got.map((x) => <div key={x.id} className="px-4 py-3"><span className="t-foot block text-ink2">{x.label}</span><span className="t-read block break-words">{answerText(x)}</span></div>)}</List>}
    <div className="gutter mt-auto grid gap-1 pb-[max(20px,env(safe-area-inset-bottom))] pt-8"><Button wide onClick={() => replace('/home')}>Go to today</Button><Button wide kind="plain" small onClick={() => replace('/notebook')}>{more ? `Open the notebook (${plural(more, 'question')} left)` : 'Open the notebook'}</Button></div></div></Screen>;
  return <Screen back label={`${i + 1} of ${list.length}`} pad={false}><div className="flex min-h-[calc(100dvh-52px-env(safe-area-inset-top))] flex-col"><div className="gutter mb-3 flex gap-1.5" aria-hidden>{list.map((x, k) => <i key={x.id} className={cx('h-1 flex-1 rounded-full transition-colors duration-500', k <= i ? 'bg-tint' : 'bg-ink3/30')} />)}</div><AskOne key={q.id} q={q} sticky next={i === list.length - 1 ? 'Finish' : 'Next'} onNext={next} onSkip={() => { skip(q.id); next(); }} /></div></Screen>;
}
