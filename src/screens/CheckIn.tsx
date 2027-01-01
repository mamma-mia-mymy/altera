import { useEffect, useState } from 'react';
import { get, patch, put, type CheckIn } from '../lib/store.ts';
import { dayKey, uid } from '../lib/util.ts';
import { Button, Segmented, Sheet, toast, useClose } from '../components/ui.tsx';
import { MoodRow, Posy } from '../components/Posy.tsx';

const WORDS: Record<number, string[]> = { 1: ['Overwhelmed', 'Sad', 'Numb', 'Angry', 'Lonely'], 2: ['Tired', 'Anxious', 'Restless', 'Flat', 'Tender'], 3: ['Steady', 'Distracted', 'Unsure', 'Quiet', 'Busy'], 4: ['Hopeful', 'Calm', 'Curious', 'Loved', 'Focused'], 5: ['Proud', 'Excited', 'Grateful', 'Free', 'In love with life'] };
const REPLY: Record<number, string> = { 1: 'Thank you for telling me the truth. Today only needs the smallest version of everything.', 2: 'Okay. Gentle day. One priority, something warm to eat, and we’ll call it good.', 3: 'Okay is a perfectly respectable place to start from.', 4: 'Lovely. Spend a little of that on the thing you’ve been putting off.', 5: 'Look at you! Write down what helped, so we can do it on purpose next time.' };
const area = 't-body card block w-full resize-none !rounded-[18px] px-4 py-3.5 placeholder:text-ink3';

export function CheckInSheet({ open, onClose, mood, evening }: { open: boolean; onClose: () => void; mood?: number; evening?: boolean }) { return <Sheet open={open} onClose={onClose} title={evening ? 'Close the day' : 'Check in'} done={null} left={<CancelLink />}>{evening ? <Evening /> : <Morning start={mood} />}</Sheet>; }
export const CancelLink = () => { const close = useClose(); return <button className="t-body press min-h-[44px] px-1 text-tint" onClick={close}>Cancel</button>; };

function Morning({ start }: { start?: number }) {
  const close = useClose(); const k = dayKey(); const old = get('checkins', k); const [mood, setMood] = useState(start ?? old?.mood); const [energy, setEnergy] = useState(String(old?.energy ?? 2)); const [word, setWord] = useState(old?.word); const [note, setNote] = useState(old?.note ?? '');
  useEffect(() => { if (word && mood && !WORDS[mood].includes(word)) setWord(undefined); }, [mood]);
  const save = () => { put('checkins', { ...old, id: k, mood: mood!, energy: +energy, word, note: note.trim() || undefined, at: new Date().toISOString() } as CheckIn); toast('Checked in'); close(); };
  return <div className="gutter"><MoodRow value={mood} set={setMood} />{mood && <div className="rise">
    <p className="t-read mt-4 px-2 text-center text-ink2">{REPLY[mood]}</p>
    <h3 className="t-head mb-2.5 mt-6">Closest word</h3><div className="flex flex-wrap gap-2">{WORDS[mood].map((w) => <button key={w} aria-pressed={w === word} className={`t-sub press min-h-[42px] rounded-full px-4 font-medium ${w === word ? 'bg-tint text-on' : 'bg-card'}`} onClick={() => setWord(w === word ? undefined : w)}>{w}</button>)}</div>
    <h3 className="t-head mb-2.5 mt-6">Energy</h3><Segmented label="Energy" value={energy} set={setEnergy} items={[{ id: '1', name: 'Low' }, { id: '2', name: 'Medium' }, { id: '3', name: 'High' }]} />
    <h3 className="t-head mb-2.5 mt-6">Anything behind it?</h3><textarea className={area} rows={3} placeholder="Optional. Only you can see this." value={note} onChange={(e) => setNote(e.target.value)} />
    <div className="mt-6"><Button wide onClick={save}>Save</Button></div></div>}</div>;
}
function Evening() {
  const close = useClose(); const k = dayKey(); const old = get('checkins', k); const [win, setWin] = useState(old?.evening?.win ?? ''); const [better, setBetter] = useState(old?.evening?.better ?? ''); const [mood, setMood] = useState(old?.mood); const [keep, setKeep] = useState(true); const day = get('days', k); const open = day?.actions.filter((a) => !a.done) ?? [];
  const save = () => { put('checkins', { id: k, energy: 2, at: new Date().toISOString(), ...old, mood: mood ?? 3, evening: { win: win.trim(), better: better.trim(), at: new Date().toISOString() } }); if (day) patch('days', k, { routine: { ...day.routine, review: true } }); if (keep && win.trim()) put('wins', { id: uid(), date: k, text: win.trim(), kind: 'win' }); toast('Day closed. Sleep well.'); close(); };
  return <div className="gutter"><div className="flex justify-center"><Posy mood="sleepy" size={104} /></div>
    <h3 className="t-head mb-2.5 mt-5">What went right, even slightly?</h3><textarea className={area} rows={3} value={win} onChange={(e) => setWin(e.target.value)} placeholder="One true thing" />{win.trim() && <label className="t-sub mt-2.5 flex items-center gap-2.5 px-1 text-ink2"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="h-5 w-5 appearance-auto accent-[var(--tint)]" />Add it to your wins</label>}
    <h3 className="t-head mb-2.5 mt-6">What would make tomorrow one percent easier?</h3><textarea className={area} rows={2} value={better} onChange={(e) => setBetter(e.target.value)} placeholder="Lay out clothes, sleep earlier, send the message first" />
    {!old && <><h3 className="t-head mb-2.5 mt-6">And how was it, overall?</h3><MoodRow value={mood} set={setMood} /></>}
    {open.length > 0 && <p className="t-sub mt-6 text-ink2">{open.length === day!.actions.length ? 'The list didn’t happen today, and that’s allowed.' : `${day!.actions.length - open.length} of ${day!.actions.length} priorities done.`} Anything left from a goal will come back by itself.</p>}
    <div className="mt-6"><Button wide disabled={!win.trim() && !better.trim()} onClick={save}>Close the day</Button></div></div>;
}
