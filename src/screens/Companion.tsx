import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Ellipsis, NotebookPen, Trash2 } from 'lucide-react';
import { all, del, getSettings, put, setSettings, useAll, useSettings, type Chat } from '../lib/store.ts';
import { opener, reply, type PosyMood, type Say } from '../lib/engine/companion.ts';
import { aiChat, aiReady } from '../lib/ai.ts';
import { answerText, count, noteOf, stale, starters, todaysQuestion, unanswered, type Next } from '../lib/engine/notes.ts';
import { answer, confirmNote, notToday, skip } from '../lib/engine/notebook.ts';
import { questionOf, type Question } from '../content/index.ts';
import { draftOf, QuestionSheet, removeNote, toggle } from '../components/notebook.tsx';
import { compose } from '../lib/engine/scenario.ts';
import { cx, dayOf, dayKey, fmt, fmtTime, uid } from '../lib/util.ts';
import { go } from '../lib/nav.ts';
import { confirmAlert, Field, IconButton, List, Row, Screen, Sheet } from '../components/ui.tsx';
import { Posy } from '../components/Posy.tsx';
import { start, useOnline } from '../components/session.tsx';
import { startTour } from '../components/tour.tsx';

const QUICK = ['What should I do now?', 'I’m procrastinating', 'I’m overwhelmed', 'I did it!', 'How’s my week?', 'I’m tired'];
const say = (s: Say, live?: boolean) => put('chat', { id: uid(), at: new Date().toISOString(), from: 'posy', text: s.text, actions: s.actions, mood: s.mood, live, ...(s.note && { note: true }) });

/* ---------- questions for the notebook, asked in the chat ---------- */
const post = (from: 'me' | 'posy', text: string, more: Partial<Chat> = {}) => put('chat', { id: uid(), at: new Date().toISOString(), from, text, note: true, ...more });
const ask = ({ q, check }: Next) => post('posy', check ? `A quick check. ${q.label}: ${answerText(q)}. Is that still true?` : q.ask, { mood: 'curious', ask: `${check ? 'check' : 'ask'}:${q.id}` });
/** At most one a day on its own. The first time, an invitation to do the first five together. */
function askToday() {
  if (!getSettings().askDaily || getSettings().askedOn === dayKey()) return; if (starters().length === 5) { post('posy', 'And can I ask you something? I know your goals, but I don’t really know you yet. Five quick questions, and you can skip any of them.', { mood: 'curious', actions: [{ label: 'Ask me', to: '/notebook/ask' }] }); notToday(); return; }
  const t = todaysQuestion(); if (t) ask(t);
}
/** Whenever you tap "Ask me something". */
function askNow() { post('me', 'Ask me something'); const q = unanswered()[0]; if (q) return ask({ q }); const old = stale()[0]; if (old) return ask({ q: old, check: true }); post('posy', 'I’ve asked you everything I had! It’s all in the notebook. If something’s changed, go and tell me there.', { mood: 'proud', actions: [{ label: 'Open the notebook', to: '/notebook' }] }); }
const pending = (m: Chat) => { const [kind, id] = (m.ask ?? '').split(':'); const q = questionOf(id ?? ''); if (!q) return null; const n = noteOf(q.id); const check = kind === 'check'; return check ? (n && (n.ok ?? n.at) < m.at ? { q, check } : null) : n || (getSettings().skips[q.id] ?? '') >= dayOf(m.at) ? null : { q, check }; };
function Chips({ q, check }: { q: Question; check: boolean }) {
  const st = useSettings(); const [d, setD] = useState(() => draftOf(q)); const [sheet, setSheet] = useState(false); const many = (q.many ?? 1) > 1; const chip = 't-sub press min-h-11 rounded-full px-4 font-semibold';
  const told = () => { post('me', answerText(q)); post('posy', q.back, { mood: 'proud' }); };
  const give = (picks: string[]) => { answer(q.id, picks); told(); };
  return <div className="mb-1 flex max-w-[96%] flex-wrap gap-2" role="group" aria-label={`Answers for ${st.companion}`}>
    {check ? <><button className={cx(chip, 'bg-tintsoft text-tint')} onClick={() => { confirmNote(q.id); post('me', 'Still true'); post('posy', 'Good. I’ll keep it just as it is.', { mood: 'happy' }); }}>Still true</button><button className={cx(chip, 'bg-tintsoft text-tint')} onClick={() => setSheet(true)}>It’s changed</button><button className={cx(chip, 'bg-tintsoft text-tint')} onClick={() => { removeNote(q); post('me', 'Forget that one'); post('posy', 'Gone. I never heard it.', { mood: 'happy' }); }}>Forget it</button></>
      : <>{q.options.map((o) => { const on = d.picks.includes(o.id); return <button key={o.id} aria-pressed={many ? on : undefined} className={cx(chip, on ? 'bg-tint text-on' : 'bg-tintsoft text-tint')} onClick={() => (many ? setD(toggle(q, d, o.id)) : give([o.id]))}>{o.text}</button>; })}
        {many && d.picks.length > 0 && <button className={cx(chip, 'bg-tint text-on')} onClick={() => give(d.picks)}>That’s it</button>}
        <button className={cx(chip, 'text-tint shadow-[inset_0_0_0_1px_var(--line)]')} onClick={() => setSheet(true)}>My own words</button><button className={cx(chip, 'text-ink2')} onClick={() => { skip(q.id); post('me', 'Skip this one'); post('posy', 'No problem at all. I’ll ask you something else another day.', { mood: 'happy' }); }}>Skip</button></>}
    <QuestionSheet id={sheet ? q.id : null} onClose={() => setSheet(false)} onSaved={told} /></div>;
}

export default function Companion() {
  const st = useSettings(); useOnline(); const msgs = [...useAll('chat')].sort((a, b) => a.at.localeCompare(b.at)).slice(-120); const [t, setT] = useState(''); const [busy, setBusy] = useState(false); const [hop, setHop] = useState(0); const [menu, setMenu] = useState(false); const end = useRef<HTMLDivElement>(null); const ai = aiReady(); const last = msgs.findLast((m) => m.from === 'posy'); const lastAsk = msgs.findLast((m) => m.ask)?.id; const mood = busy ? 'thinking' : ((last?.mood as PosyMood) ?? 'happy'); const alive = useRef(true);
  useEffect(() => { alive.current = true; if (!all('chat').some((m) => dayOf(m.at) === dayKey())) { say(opener()); setTimeout(askToday, 30); } return () => { alive.current = false; }; }, []);
  useEffect(() => { const s = end.current?.closest('.screen'); s?.scrollTo({ top: s.scrollHeight, behavior: msgs.length > 1 ? 'smooth' : 'auto' }); }, [msgs.length, busy]);
  useEffect(() => { const v = visualViewport; if (!v) return; const f = () => { const s = end.current?.closest('.screen') as HTMLElement | null; if (!s) return; s.style.height = `${v.height}px`; s.style.top = `${v.offsetTop}px`; s.scrollTop = s.scrollHeight; }; v.addEventListener('resize', f); return () => v.removeEventListener('resize', f); }, []);
  const send = async (x: string) => {
    const text = x.trim(); if (!text || busy) return; setT(''); const hist = all('chat').filter((m) => !m.note && !m.ask); put('chat', { id: uid(), at: new Date().toISOString(), from: 'me', text }); const local = reply(text, hist); const urgent = local.actions?.some((a) => /^(tel:|\/help|\/tour)/.test(a.to)); setBusy(true);
    try { if (aiReady() && !urgent) { const answer = await aiChat([...hist.sort((a, b) => a.at.localeCompare(b.at)), { from: 'me', text } as Chat], getSettings().name); say({ text: answer, mood: local.mood, actions: local.actions?.slice(0, 1) }, true); } else { await new Promise((r) => setTimeout(r, Math.min(1500, 500 + local.text.length * 4))); say(local); } } catch { say(local); } finally { if (alive.current) setBusy(false); setHop((h) => h + 1); }
  };
  const act = (to: string) => { if (to === '/compose/sleep') { const s = compose({ length: 'sleep', intensity: 'deep', cat: 'spirit' }); put('sessions', s); start(s); } else if (to === '/tour') startTour(); else go(to); };
  return <Screen back label={st.companion} pad={false} right={<IconButton icon={Ellipsis} label="Chat options" onClick={() => setMenu(true)} />} footer={
    <form className="sticky bottom-0 z-10 bg-gradient-to-t from-bg from-60% pb-[max(12px,env(safe-area-inset-bottom))] pt-6" onSubmit={(e) => { e.preventDefault(); send(t); }}><div className="hscroll !m-0 !gap-2 !py-2">{<button type="button" className="t-sub press min-h-10 rounded-full bg-tintsoft px-4 font-semibold text-tint" onClick={askNow}>Ask me something</button>}{QUICK.map((q) => <button type="button" key={q} className="t-sub press min-h-10 rounded-full bg-card px-4 font-medium text-tint shadow-[inset_0_0_0_1px_var(--line)]" onClick={() => send(q)}>{q}</button>)}</div><div className="gutter mt-1"><div className="flex items-end gap-1.5 rounded-[26px] bg-card p-1.5 pl-5 shadow-[inset_0_0_0_1px_var(--line)]"><textarea rows={1} className="t-body max-h-32 flex-1 resize-none py-2.5 [field-sizing:content]" placeholder={`Message ${st.companion}`} aria-label={`Message ${st.companion}`} value={t} enterKeyHint="send" onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(t); } }} /><button type="submit" aria-label="Send" disabled={!t.trim() || busy} className="press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-tint text-on"><ArrowUp size={22} strokeWidth={2.5} /></button></div></div></form>}>
    <div className="flex flex-col items-center pb-4 pt-1"><button aria-label={`Poke ${st.companion}`} onClick={() => setHop(hop + 1)}><Posy mood={mood} size={128} hop={hop} /></button><p className="t-foot mt-2 text-ink2">{ai ? 'AI replies from your service' : 'Simple on-device replies'}</p></div>
    <div className="gutter flex flex-col gap-2 pb-2" role="log" aria-live="polite">{msgs.map((m, i) => { const newDay = i === 0 || dayOf(msgs[i - 1].at) !== dayOf(m.at); return <div key={m.id} className="contents">{newDay && <p className="t-foot my-2 text-center text-ink2">{dayOf(m.at) === dayKey() ? 'Today' : fmt(new Date(m.at), { weekday: 'long', month: 'short', day: 'numeric' })}, {fmtTime(m.at)}</p>}<div className={cx('t-body max-w-[84%] whitespace-pre-wrap px-4 py-2.5', m.from === 'me' ? 'self-end rounded-[22px_22px_6px_22px] bg-tint text-on' : 'self-start rounded-[22px_22px_22px_6px] bg-card shadow-[var(--shade)]')}>{m.text}</div>{m.ask && m.id === lastAsk && pending(m) && <Chips key={m.id} {...pending(m)!} />}{m.actions && m.actions.length > 0 && <div className="mb-1 flex max-w-[92%] flex-wrap gap-2">{m.actions.map((a) => <button key={a.to + a.label} className="t-sub press min-h-11 rounded-full bg-tintsoft px-4 font-semibold text-tint" onClick={() => act(a.to)}>{a.label}</button>)}</div>}</div>; })}
      {busy && <div className="flex gap-1.5 self-start rounded-[22px_22px_22px_6px] bg-card px-4 py-4" aria-label="Typing">{[0, 1, 2].map((i) => <i key={i} className="h-2 w-2 rounded-full bg-ink3" style={{ animation: `typing 1.2s ${i * 0.16}s infinite` }} />)}</div>}<div ref={end} /></div>
    <Sheet open={menu} onClose={() => setMenu(false)} title="Chat"><List className="!mt-1" footer={ai ? 'Messages go to your own AI service, with goal and habit names for context. Your notebook and journal are never sent.' : 'Replies are made on this phone from your goals, habits, check-ins and notebook. Connect an AI service in Profile for real conversation.'}><Field label="Name"><input aria-label="Companion’s name" value={st.companion} maxLength={20} onChange={(e) => setSettings({ companion: e.target.value })} onBlur={(e) => !e.target.value.trim() && setSettings({ companion: 'Posy' })} /></Field><Row icon={NotebookPen} title="Notebook" value={count() || 'Empty'} onClick={() => { setMenu(false); go('/notebook'); }} /><Row title="AI replies" value={ai ? 'On' : 'Off'} onClick={() => { setMenu(false); go('/profile/ai'); }} /><Row icon={Trash2} danger title="Clear conversation" chevron={false} onClick={async () => { if (await confirmAlert({ title: 'Clear the conversation?', text: 'Your goals, habits, notebook and journal aren’t affected.', yes: 'Clear', danger: true })) { all('chat').forEach((m) => del('chat', m.id)); setMenu(false); say(opener()); } }} /></List></Sheet>
  </Screen>;
}
