import { useEffect, useState } from 'react';
import { PenLine, Play, Shuffle, Sparkles } from 'lucide-react';
import { put, setSettings, useAll, useSettings, type Session } from '../lib/store.ts';
import { CATEGORIES, catOf, GOAL_TO_CAT, LENGTHS, MOODS, type CategoryId, type Mood } from '../content/index.ts';
import { compose, fromText } from '../lib/engine/scenario.ts';
import { AMBIENCES } from '../lib/audio/ambience.ts';
import { recorded } from '../lib/audio/voices.ts';
import { aiReady, aiScene, paragraphs } from '../lib/ai.ts';
import { activeGoals } from '../lib/engine/goals.ts';
import { cx, pick } from '../lib/util.ts';
import { go, replace } from '../lib/nav.ts';
import { Button, Chips, Cover, Field, List, Row, Screen, Segmented } from '../components/ui.tsx';
import { Posy } from '../components/Posy.tsx';
import { SessionCard, start, useSession } from '../components/session.tsx';

const surprise = () => { const g = activeGoals().map((x) => GOAL_TO_CAT[x.category]); const cat = Math.random() < 0.55 && g.length ? pick(g, Math.random) : pick(CATEGORIES, Math.random).id; const s = compose({ cat, length: pick(['short', 'medium'], Math.random), intensity: Math.random() < 0.5 ? 'deep' : 'light' }); put('sessions', s); return s.id; };

export function Compose({ mode }: { mode?: string }) { return mode === 'surprise' ? <Surprise /> : <Builder preset={mode} />; }

function Surprise() {
  const [id, setId] = useState<string | null>(null); useEffect(() => { setId((x) => x ?? surprise()); }, []); const s = useSession(id ?? '');
  return <Screen back title="Here’s one for you" art={s?.cat}>{s && <div className="gutter mt-4"><div key={s.id} className="rise"><SessionCard s={s} tall kicker={catOf(s.cat).name} /><p className="t-read mt-6 text-ink2">{s.segments.find((x) => x.kind === 'beat')?.text}</p></div><div className="mt-7 grid gap-2.5"><Button wide icon={Play} onClick={() => start(s)}>Play</Button><Button wide kind="soft" icon={Shuffle} onClick={() => setId(surprise())}>Something else</Button></div></div>}</Screen>;
}

function Builder({ preset }: { preset?: string }) {
  const st = useSettings(); useAll('goals'); const sleep = preset === 'sleep'; const ready = aiReady(); const [cat, setCat] = useState<CategoryId>(CATEGORIES.some((c) => c.id === preset) ? (preset as CategoryId) : sleep ? 'spirit' : 'love'); const [length, setLength] = useState(sleep ? 'sleep' : st.length); const [mood, setMood] = useState<Mood | 'any'>('any'); const [depth, setDepth] = useState(st.intensity); const [by, setBy] = useState<'library' | 'ai'>('library'); const [wish, setWish] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const make = async () => {
    setErr(''); let s: Session;
    if (by === 'ai') { setBusy(true); try { const d = await aiScene({ cat, mood: mood === 'any' ? 'relaxing' : mood, minutes: { short: 3, medium: 6, long: 10, sleep: 12 }[length] ?? 6, intensity: depth, wish }); s = { ...fromText(d.title, paragraphs(d.passages), cat, 'ai', d.step), mood: mood === 'any' ? 'relaxing' : mood }; put('sessions', s); replace(`/session/${s.id}`); return; } catch (e: any) { setErr(e.message); } finally { setBusy(false); } return; }
    s = compose({ cat, length, mood: mood === 'any' ? undefined : mood, intensity: depth, part: undefined }); put('sessions', s); start(s);
  };
  return <Screen back title={sleep ? 'For sleep' : 'Create a session'} sub={sleep ? 'Slow scenes that fade into sound.' : undefined} art={cat}>
    <section className="mt-1"><div className="hscroll" role="radiogroup" aria-label="Category">{CATEGORIES.map((c) => <button key={c.id} role="radio" aria-checked={c.id === cat} className="press w-28 text-left" onClick={() => setCat(c.id)}><Cover art={c.id} small className={cx('h-32 w-28 transition-shadow', c.id === cat && 'shadow-[0_0_0_2.5px_var(--bg),0_0_0_5.5px_var(--tint)]')} /><span className={cx('t-foot mt-2.5 block text-center', c.id === cat ? 'font-semibold text-tint' : 'text-ink2')}>{c.short}</span></button>)}</div></section>
    {ready && <div className="gutter mt-7"><Segmented label="Written by" value={by} set={setBy} items={[{ id: 'library', name: 'ALTERA library' }, { id: 'ai', name: 'New, written by AI' }]} />{by === 'ai' && <textarea className="t-body card mt-3 block w-full resize-none !rounded-[18px] px-4 py-3.5" rows={3} value={wish} onChange={(e) => setWish(e.target.value)} placeholder="What should happen in it? A place, a person, a small moment." aria-label="What should happen" />}</div>}
    <div className="gutter mt-7"><h2 className="t-head mb-2.5">Length</h2><Segmented label="Length" value={length} set={setLength} items={LENGTHS.map(({ id, name }) => ({ id, name }))} /><p className="t-foot mt-2 px-1 text-ink2">{LENGTHS.find((l) => l.id === length)?.about}</p></div>
    {length !== 'sleep' && <><h2 className="t-head gutter mb-1.5 mt-6">Mood</h2><Chips label="Mood" value={mood} set={setMood} items={[{ id: 'any', name: 'Let it choose' }, ...MOODS]} />
      <div className="gutter mt-6"><h2 className="t-head mb-2.5">Imagery</h2><Segmented label="Imagery" value={depth} set={(v) => { setDepth(v); setSettings({ intensity: v }); }} items={[{ id: 'light', name: 'Light' }, { id: 'deep', name: 'Immersive' }]} /><p className="t-foot mt-2 px-1 text-ink2">{depth === 'deep' ? 'Adds sensory passages and longer pauses to picture things.' : 'The story, at an easy pace.'}</p></div></>}
    <List><Field label="Narrator"><select aria-label="Narrator" className="text-right text-tint" value={recorded().some((v) => v.id === st.voice) ? st.voice : 'af_heart'} onChange={(e) => setSettings({ voice: e.target.value })}>{recorded().map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></Field><Field label="Background sound"><select aria-label="Background sound" className="max-w-full text-right text-tint" value={st.ambience} onChange={(e) => setSettings({ ambience: e.target.value })}><option value="none">None</option>{AMBIENCES.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field></List>
    <div className="gutter mt-7">{err && <p role="alert" className="t-sub mb-3 text-center font-medium text-tint">{err}</p>}{busy ? <div className="card grid justify-items-center p-6 text-center"><Posy mood="thinking" size={92} /><p className="t-head mt-3">Writing your scene</p><p className="t-sub mt-1 text-ink2">This can take up to a minute.</p></div> : <Button wide icon={by === 'ai' ? Sparkles : Play} onClick={make}>{by === 'ai' ? 'Write it' : 'Play it'}</Button>}</div>
    <List><Row icon={PenLine} title="Write your own instead" onClick={() => go('/write')} /></List>
    <p className="t-foot gutter mt-4 px-9 text-center text-ink2">{by === 'ai' ? 'Your wish, goal names and today’s focus go to your own AI service. Your journal never does.' : 'Arranged on this phone from ALTERA’s written scenes, avoiding the ones you’ve heard lately.'}</p>
  </Screen>;
}

export function WriteOwn() {
  const [t, setT] = useState(''), [title, setTitle] = useState(''), [cat, setCat] = useState<CategoryId>('dreamlife'); const words = t.trim() ? t.trim().split(/\s+/).length : 0;
  const save = () => { const s = fromText(title.trim() || 'In my own words', t, cat, 'own'); put('sessions', s); replace(`/session/${s.id}`); };
  return <Screen back label="Write your own" right={<Button small disabled={words < 5} onClick={save}>Save</Button>} art={cat}><div className="gutter mt-2"><input className="t-large w-full" placeholder="Title" aria-label="Title" value={title} onChange={(e) => setTitle(e.target.value)} /><p className="t-sub mt-2 text-ink2">Write to “you,” as if it’s happening now. Leave an empty line wherever you’d like a pause.</p></div><div className="mt-4"><Chips label="Category" items={CATEGORIES.map((c) => ({ id: c.id, name: c.short }))} value={cat} set={setCat} /></div>
    <div className="gutter mt-4"><textarea className="t-read min-h-[46vh] w-full resize-none" placeholder={'You unlock the door to your own apartment…\n\nThe kettle is already on.'} aria-label="Your scene" value={t} onChange={(e) => setT(e.target.value)} /><p className="t-foot num text-ink2">{words} words</p></div></Screen>;
}
