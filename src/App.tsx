import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { BookOpen, CircleUserRound, Headphones, House, Pause, Play, Target, WifiOff, X } from 'lucide-react';
import { go, replace, useRoute, currentTab } from './lib/nav.ts';
import { useSettings, useStorageError, clearStorageError } from './lib/store.ts';
import { buildDay } from './lib/engine/daily.ts';
import { keepReady } from './lib/audio/voices.ts';
import { onCheer } from './lib/engine/goals.ts';
import { playerState, stop, toggle, usePlayer } from './lib/audio/player.ts';
import { clock, cx, dayKey } from './lib/util.ts';
import { artUrl, Button, confirmAlert, Overlays, Screen } from './components/ui.tsx';
import { Posy } from './components/Posy.tsx';
import { startTour, Tour, useTrip } from './components/tour.tsx';
import { showPlayer, useJob, useOnline, usePlayerOpen } from './components/session.tsx';
import { Home } from './screens/Home.tsx';
import { Day } from './screens/Day.tsx';
import { Sessions, Category, SessionPage, PlaylistPage, Downloads, AmbienceScreen } from './screens/Sessions.tsx';
import { Compose, WriteOwn } from './screens/Compose.tsx';
import { Player } from './screens/Player.tsx';
import { Onboarding } from './screens/Onboarding.tsx';
const Studio = lazy(() => import('./screens/Studio.tsx'));
const Blueprint = lazy(() => import('./screens/Blueprint.tsx').then((m) => ({ default: m.Blueprint }))), LifePage = lazy(() => import('./screens/Blueprint.tsx').then((m) => ({ default: m.LifePage }))), GoalPage = lazy(() => import('./screens/Blueprint.tsx').then((m) => ({ default: m.GoalPage }))), GoalEdit = lazy(() => import('./screens/Blueprint.tsx').then((m) => ({ default: m.GoalEdit })));
const Habits = lazy(() => import('./screens/Habits.tsx').then((m) => ({ default: m.Habits }))), HabitPage = lazy(() => import('./screens/Habits.tsx').then((m) => ({ default: m.HabitPage })));
const Journal = lazy(() => import('./screens/Journal.tsx').then((m) => ({ default: m.Journal }))), Editor = lazy(() => import('./screens/Journal.tsx').then((m) => ({ default: m.Editor })));
const Methods = lazy(() => import('./screens/Methods.tsx').then((m) => ({ default: m.Methods }))), MethodPage = lazy(() => import('./screens/Methods.tsx').then((m) => ({ default: m.MethodPage })));
const Astrology = lazy(() => import('./screens/Astrology.tsx').then((m) => ({ default: m.Astrology }))), SkyCalendar = lazy(() => import('./screens/Astrology.tsx').then((m) => ({ default: m.SkyCalendar }))), BirthPage = lazy(() => import('./screens/Astrology.tsx').then((m) => ({ default: m.BirthPage })));
const Companion = lazy(() => import('./screens/Companion.tsx')); const Notebook = lazy(() => import('./screens/Notebook.tsx').then((m) => ({ default: m.Notebook }))), Ask = lazy(() => import('./screens/Notebook.tsx').then((m) => ({ default: m.Ask })));
const Wins = lazy(() => import('./screens/Keepsakes.tsx').then((m) => ({ default: m.Wins }))), Vision = lazy(() => import('./screens/Keepsakes.tsx').then((m) => ({ default: m.Vision }))), Report = lazy(() => import('./screens/Report.tsx'));
const Help = lazy(() => import('./screens/Help.tsx').then((m) => ({ default: m.Help }))), HelpPage = lazy(() => import('./screens/Help.tsx').then((m) => ({ default: m.HelpPage })));
const Profile = lazy(() => import('./screens/Profile.tsx').then((m) => ({ default: m.Profile }))), Setting = lazy(() => import('./screens/Profile.tsx').then((m) => ({ default: m.Setting })));

const TABS = [{ id: 'home', name: 'Home', icon: House }, { id: 'sessions', name: 'Sessions', icon: Headphones }, { id: 'blueprint', name: 'Blueprint', icon: Target }, { id: 'journal', name: 'Journal', icon: BookOpen }, { id: 'profile', name: 'Profile', icon: CircleUserRound }];

function page(route: string): ReactNode {
  const [, a, b, c] = route.split('/');
  switch (a) {
    case 'home': return <Home />; case 'day': return <Day />; case 'sessions': return <Sessions />; case 'category': return <Category id={b} />; case 'session': return <SessionPage id={b} />; case 'compose': return <Compose mode={b} />; case 'write': return <WriteOwn />;
    case 'playlist': return <PlaylistPage id={b} />; case 'downloads': return <Downloads />; case 'ambience': return <AmbienceScreen />; case 'studio': return <Studio cat={b} />;
    case 'blueprint': return b === 'life' ? <LifePage /> : <Blueprint />; case 'goal': return b === 'new' ? <GoalEdit preset={c} /> : c === 'edit' ? <GoalEdit id={b} /> : <GoalPage id={b} />; case 'habits': return <Habits />; case 'habit': return <HabitPage id={b} />;
    case 'journal': return b === 'new' ? <Editor template={c} /> : b ? <Editor id={b} /> : <Journal />; case 'methods': return <Methods />; case 'method': return <MethodPage id={b} />;
    case 'astrology': return b === 'calendar' ? <SkyCalendar /> : b === 'birth' ? <BirthPage /> : <Astrology />; case 'companion': return <Companion />; case 'notebook': return b === 'ask' ? <Ask area={c} /> : <Notebook />; case 'wins': return <Wins />; case 'vision': return <Vision />; case 'report': return <Report kind={b} />; case 'help': return b ? <HelpPage id={b} /> : <Help />; case 'profile': return b ? <Setting id={b} /> : <Profile />;
    default: return <Screen title="Not here" back><div className="gutter t-body text-ink2">This page doesn’t exist any more. <button className="font-semibold text-tint" onClick={() => replace('/home')}>Go to Home</button></div></Screen>;
  }
}
/** Writing and talking need the whole screen, so the tab bar steps aside. */
const focused = (r: string) => /^\/(journal\/.+|companion|write|notebook\/ask|goal\/(new|.+\/edit))/.test(r);

export function App() {
  const route = useRoute(); const s = useSettings(); const open = usePlayerOpen(); const trip = useTrip(); const err = useStorageError(); const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches); const [cheer, setCheer] = useState<{ title: string; text: string; goal?: string } | null>(null); const [, day] = useState(dayKey());
  useEffect(() => { const m = matchMedia('(prefers-color-scheme: dark)'); const f = () => setDark(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  const night = s.theme === 'night' || (s.theme === 'auto' && dark);
  useEffect(() => { document.documentElement.dataset.theme = night ? 'night' : 'light'; try { localStorage.setItem('altera-night', night ? '1' : ''); } catch { /* only affects the opening screen */ } document.querySelector('meta[name=theme-color]')?.setAttribute('content', open ? '#4a2540' : night ? '#150f18' : '#fbf3f4'); }, [night, open]);
  useEffect(() => { onCheer(setCheer); const roll = () => { if (!document.hidden && s.onboarded) { const d = buildDay(); day(dayKey()); keepReady([d.sessionId, d.eveningId]); } }; roll(); document.addEventListener('visibilitychange', roll); const t = setInterval(roll, 60000); return () => { document.removeEventListener('visibilitychange', roll); clearInterval(t); }; }, [s.onboarded]);
  useEffect(() => { if (err) confirmAlert({ title: 'Couldn’t save', text: err, yes: 'OK', no: null }).then(clearStorageError); }, [err]);
  useEffect(() => { if (s.onboarded && s.tour === 'due' && !trip && !open && route === '/home') startTour(); }, [s.onboarded, s.tour, trip, open, route]);
  if (!s.onboarded) return <><Onboarding /><Overlays /></>;
  return <><div inert={open || !!trip || undefined}><Suspense fallback={<div className="screen" aria-busy="true" />}><div key={route}>{page(route)}</div></Suspense><Tabs route={route} hidden={focused(route)} /></div>{open && <Player />}{trip && <Tour key={trip.id} t={trip} />}{cheer && <Cheer c={cheer} done={() => { const g = cheer.goal; setCheer(null); if (g) go(`/goal/${g}`); }} />}<Overlays /></>;
}

function Tabs({ route, hidden }: { route: string; hidden: boolean }) {
  const online = useOnline(); const job = useJob(); const [up, setUp] = useState(false); const tab = route.split('/')[1]; const on = TABS.some((t) => t.id === tab) ? tab : currentTab();
  useEffect(() => { const v = visualViewport; if (!v) return; const f = () => setUp(innerHeight - v.height > 140); v.addEventListener('resize', f); return () => v.removeEventListener('resize', f); }, []);
  return <nav className={cx('tabs', (hidden || up) && 'off')} aria-label="Main" inert={hidden || undefined}>
    {(!online || (job && !job.error)) && <div className="t-foot glass mx-auto flex items-center gap-2 rounded-full px-3.5 py-1.5 font-medium text-ink2" role="status">{job && !job.error ? <button onClick={() => go('/downloads')}>Downloading {Math.round((job.done / job.total) * 100)}%</button> : <><WifiOff size={14} />Offline. Your downloads still play.</>}</div>}
    <MiniPlayer />
    <div className="tabrow glass">{TABS.map((t) => <button key={t.id} aria-current={on === t.id ? 'page' : undefined} onClick={() => { if (route === '/' + t.id) document.querySelector('.screen')?.scrollTo({ top: 0, behavior: 'smooth' }); else go('/' + t.id); }}><t.icon size={22} strokeWidth={on === t.id ? 2.3 : 1.9} /><span className="t-cap font-medium">{t.name}</span></button>)}</div>
  </nav>;
}
function MiniPlayer() {
  const p = usePlayer(); if (p.kind === 'none') return null;
  return <div className="glass rise flex items-center gap-3 rounded-full py-1.5 pl-1.5 pr-1"><button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => showPlayer(true)} aria-label={`Open player, ${p.title}`}><img src={artUrl(p.art, true)} alt="" className="h-11 w-11 rounded-full object-cover" /><span className="min-w-0"><span className="t-sub block truncate font-semibold">{p.title}</span><span className="t-foot block truncate text-ink2">{p.status === 'loading' ? 'Preparing' : p.status === 'error' ? 'Couldn’t play' : p.kind === 'ambience' ? p.subtitle : `${clock(Math.max(0, p.duration - p.time))} left`}</span></span></button><button className="round" disabled={p.status !== 'ready'} aria-label={p.playing ? 'Pause' : 'Play'} onClick={() => toggle()}>{p.playing ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}</button><button className="round -ml-3 text-ink2" aria-label="Close player" onClick={() => { if (playerState().playing) toggle(false); stop(); }}><X size={19} /></button></div>;
}
function Cheer({ c, done }: { c: { title: string; text: string; goal?: string }; done: () => void }) {
  const bits = Array.from({ length: 34 }, (_, i) => i);
  return <div className="sheetwrap !z-[80]"><div className="dim" />{bits.map((i) => <i key={i} className="absolute top-0 rounded-full" style={{ left: `${(i * 37) % 100}%`, width: 7 + (i % 4) * 3, height: 10 + (i % 3) * 6, background: ['#f4a3bb', '#d9c3f2', '#f3dcae', '#ffffff', '#e77f9d'][i % 5], ['--dx' as any]: `${((i * 53) % 90) - 45}px`, ['--r' as any]: `${(i * 97) % 720}deg`, animation: `fall ${2.6 + (i % 5) * 0.45}s ${(i % 9) * 0.14}s cubic-bezier(.3,.2,.6,1) both` }} />)}<div className="alert !w-[min(340px,calc(100%-40px))]" role="alertdialog" aria-modal="true" aria-label={c.title}><div className="-mt-20 flex justify-center"><Posy mood="proud" size={124} hop={1} /></div><h2 className="t-1 mt-2">{c.title}</h2><p className="t-read mt-2 text-ink2">{c.text}</p><div className="mt-5"><Button wide onClick={done}>{c.goal ? 'Look back at it' : 'Keep going'}</Button></div></div></div>;
}
