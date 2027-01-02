/**
 * The companion's on-device personality. Every remark is based on what's actually stored:
 * habits, goals, check-ins, sessions and journal dates. Nothing is invented and nothing leaves the phone.
 */
import type { Focus } from '../../content/focus.ts';
import { GOAL_TO_CAT, QUESTIONS, catOf, type CategoryId } from '../../content/index.ts';
import { all, get, getSettings, setSettings, type Chat, type DayPlan, type Goal } from '../store.ts';
import { addDays, dayKey, dayOf, dayPart, daysBetween, hash, plural, rng, shuffle, weekStart } from '../util.ts';
import { dueOn, expected, streak } from './habits.ts';
import { evidence } from './affirm.ts';
import { asked, named } from './help.ts';
import { allowed, count, has, mention, noteOf, onlyAllowed, phrase, tidy, tip, unanswered } from './notes.ts';

export type PosyMood = 'happy' | 'proud' | 'curious' | 'sleepy' | 'cheeky' | 'caring' | 'thinking';
/** `note` marks a message that draws on the notebook, so it's never passed on to an AI service. */
export interface Say { text: string; mood: PosyMood; actions?: { label: string; to: string }[]; note?: boolean }
const choose = (a: string[], salt: string) => { const ok = onlyAllowed(a, (t) => t); return ok[hash(salt) % ok.length]; };
const first = () => getSettings().name.trim().split(' ')[0];
const you = () => (first() ? `, ${first()}` : '');

export function facts(today = dayKey()) {
  const y = addDays(today, -1); const habits = all('habits').filter((h) => !h.archived);
  const dueY = habits.filter((h) => dueOn(h, y)); const doneY = dueY.filter((h) => h.log[y]);
  const dueT = habits.filter((h) => dueOn(h, today)); const doneT = dueT.filter((h) => h.log[today]);
  const goals = all('goals').filter((g) => g.status === 'active');
  const late = goals.filter((g) => g.target && g.target < today).sort((a, b) => a.target!.localeCompare(b.target!));
  const behind = goals.filter((g) => { const e = expected(g); return e !== null && e - g.progress > 15 && !late.includes(g); }).sort((a, b) => (expected(b)! - b.progress) - (expected(a)! - a.progress));
  const quiet = goals.filter((g) => daysBetween(g.log.at(-1)?.date ?? g.start, today) >= 10);
  const best = habits.map((h) => ({ h, n: streak(h, today) })).sort((a, b) => b.n - a.n)[0];
  const slipping = habits.find((h) => { const d = [1, 2, 3].map((i) => addDays(today, -i)).filter((k) => dueOn(h, k)); return d.length >= 2 && d.every((k) => !h.log[k]) && Object.keys(h.log).length > 2; });
  const lastEntry = all('journal').map((e) => e.date).sort().at(-1); const lastPlay = all('sessions').map((s) => dayOf(s.lastPlayed)).sort().at(-1) || undefined;
  const planY = get('days', y); const moods = all('checkins').filter((c) => c.id > addDays(today, -7)).sort((a, b) => a.id.localeCompare(b.id));
  const doneGoals = all('goals').filter((g) => g.status === 'done' && g.doneAt && daysBetween(g.doneAt, today) <= 2);
  return { y, habits, dueY, doneY, dueT, doneT, goals, late, behind, quiet, best, slipping, lastEntry, lastPlay, planY, moods, doneGoals, today };
}
export const nextStep = (g: Goal) => g.actions.find((a) => !a.done)?.text ?? g.milestones.find((m) => !m.done)?.text;

/** One message a day: the single most useful thing to say. */
export function dailyMessage(plan: DayPlan, focus: Focus): string {
  const f = facts(plan.id); const s = plan.id; const step = plan.actions[0]?.text; const small = step ? step[0].toLowerCase() + step.slice(1) : 'one small thing';
  const gentle = has('push', 'soft'), bossy = has('push', 'boss'), hush = has('off', 'missed'); // how hard to push, and whether missed things come up at all
  const say = (soft: string[], firm: string[] = soft, boss: string[] = firm) => choose(gentle ? soft : bossy ? boss : firm, s);
  /** A note of yours, on about two days in five, or whenever there's nothing more useful to say. */
  const yours = () => { const t = /money|career|business/.test(focus.cat) && hash(s + 'tip') % 3 === 0 ? tip('earn', s) : ''; if (t && allowed(t)) return t; const m = mention(s, focus.cat); if (m) setSettings({ usage: { ...getSettings().usage, [m.use]: s } }); return m?.text; };
  const ideas: (() => string | false | undefined)[] = [
    () => f.doneGoals[0] && `I’m still thinking about “${f.doneGoals[0].name}.” You finished it! Today can be lighter, you’ve earned that. Just keep the door open: ${small}.`,
    () => !hush && f.late[0] && say([`“${f.late[0].name}” is past its date, and nothing bad happened. When you have a minute, we could move the date together. That’s all.`], [`Okay, let’s talk. “${f.late[0].name}” went past its date, and that’s not a verdict on you. Move the date or shrink the goal, but let’s not pretend we can’t see it.`, `So, “${f.late[0].name}.” The date came and went. I’m not upset and you’re not in trouble. Pick a new date today and we start again from there.`], [`“${f.late[0].name}” is past its date. New date, today, before lunch. I’m standing right here with a pen.`]),
    () => hash(s + 'note') % 5 < 2 && yours(),
    () => f.best && f.best.n >= 5 && say([`${f.best.n} days of “${f.best.h.name}.” Do you know how many people are still planning to start? Anyway. Today’s theme is ${focus.name.toLowerCase()}. First up: ${small}.`, `I see you, with your ${f.best.n}-day streak. “${f.best.h.name}” is just who you are now. Bring that energy to one more thing today.`]),
    () => !hush && f.slipping && say([`“${f.slipping.name}” can wait for a better week, or come back tiny. Both are fine. I just didn’t want you to think you’d failed it.`], [`“${f.slipping.name}” has gone a bit quiet these past few days. No drama. What’s the version so small you’d laugh at it? Do that one.`, `I noticed “${f.slipping.name}” slipped. You don’t have to make up the days you missed. You only have to do today’s.`], [`“${f.slipping.name}.” Today. The tiny version. Don’t negotiate with me, I’m small and I have all day.`]),
    () => !hush && f.behind[0] && say([`If there’s a little room today, “${f.behind[0].name}” would love ten minutes. If there isn’t, it’ll keep.`], [`You said “${f.behind[0].name}” mattered this year, and it’s running a little behind. So what’s one thing we’re actually doing about it today? We don’t need a perfect day. We just need to stop postponing it.`, `Honest moment: “${f.behind[0].name}” needs about fifteen minutes of your attention. Not a whole new personality. Fifteen minutes.`], [`“${f.behind[0].name}” is behind, and you know it, and I know it. Fifteen minutes, timer on, phone away. Go. I’ll be proud of you afterwards.`]),
    () => !!f.dueY.length && f.doneY.length === f.dueY.length && `You kept every habit yesterday. All ${f.dueY.length === 1 ? 'of it' : f.dueY.length + ' of them'}. I’d like it on record that I noticed. Today’s theme is ${focus.name.toLowerCase()}, and your first move is easy: ${small}.`,
    () => !hush && !!f.lastEntry && daysBetween(f.lastEntry, s) > 5 && `It’s been ${daysBetween(f.lastEntry, s)} days since you wrote anything. I miss your handwriting, and yes, I know it’s typing. Two lines tonight? I’ve left you a question.`,
    () => !f.goals.length && !f.habits.length && !count() && choose([`Hi${you()}. I don’t know your goals yet, and I’d love to. Give me one thing you want this year and I’ll keep asking you about it, kindly and relentlessly.`, `We’ve got a whole year in front of us and a very clean page. Tell me one thing you want to be true by December, and we’ll start embarrassingly small.`], s),
    yours,
  ];
  for (const idea of ideas) { const t = idea(); if (t && allowed(t)) return t; }
  return choose([`Today is about ${focus.name.toLowerCase()}. You don’t have to become a new person by lunch. Just ${small}, and let that count.`, `Here’s the plan${you()}: listen first, then ${small}. The listening makes you braver. The doing makes it real.`, `A quiet little ${focus.name.toLowerCase()} day. I picked three things, and none of them are dramatic. Start with the easiest one, I won’t tell anybody.`, `I’ve a good feeling about today. Not a magical one, a practical one. You ${small}, and we’ll see what opens up.`], s);
}

export function opener(): Say {
  const f = facts(); const p = dayPart(); const hi = { morning: 'Good morning', afternoon: 'Hey', evening: 'Good evening', night: 'You’re up late' }[p] + you();
  const a: Say['actions'] = [];
  if (p === 'night') return { text: `${hi}. Nothing useful happens after midnight except sleep. Want me to put something on, so your brain has somewhere soft to go?`, mood: 'sleepy', actions: [{ label: 'Play a sleep session', to: '/compose/sleep' }, { label: 'Rain, please', to: '/ambience' }] };
  if (f.planY && f.planY.actions.length) {
    const d = f.planY.actions.filter((x) => x.done).length; const left = f.planY.actions.find((x) => !x.done);
    if (d === f.planY.actions.length) return { text: `${hi}! You did ${d > 3 ? 'everything on your list' : 'all three priorities'} yesterday. I did a little dance. What felt good about it?`, mood: 'proud', actions: [{ label: 'See today', to: '/day' }] };
    if (left && !has('off', 'missed') && allowed(left.text)) { if (f.goals[0]) a.push({ label: 'Open my goals', to: '/blueprint' }); return { text: `${hi}. Quick check on yesterday: ${d ? `${d} of ${f.planY.actions.length} done, and I’ll take it` : 'the list didn’t happen, and that’s allowed'}. Is “${left.text}” still worth doing, or shall we let it go properly?`, mood: d ? 'curious' : 'caring', actions: [{ label: 'See today', to: '/day' }, ...a] }; }
  }
  return { text: `${hi}. ${choose(['How are we, really?', 'What’s on your mind today?', 'Tell me one good thing and one annoying thing.'], dayKey() + p)}`, mood: 'happy' };
}

const sessionFor = (c: CategoryId, label = `Play something for ${catOf(c).short.toLowerCase()}`) => ({ label, to: `/category/${c}` });
const hit = (t: string, w: RegExp) => w.test(t);

const PLAN = [{ id: 'bath', text: 'a shower' }, { id: 'food', text: 'something warm to eat' }, { id: 'walk', text: 'one lap around the block' }, { id: 'music', text: 'your song, all the way through' }, { id: 'person', text: 'message your one person' }, { id: 'sleep', text: 'lights out early' }];
/** Shapes a caring answer around what you said helps on a bad day. */
function kindly(base: Say, salt: string): Say {
  const helps = phrase('soothe', salt); const hint = helps ? ` You once told me ${helps} ${/^“/.test(helps) ? 'helps' : 'helps you'}. Start there.` : ''; const own = noteOf('badday')?.own; const way = ['quiet', 'plan', 'joke', 'proof'].find((w) => has('badday', w));
  if (!way) return hint || own ? { ...base, text: base.text + hint + (own ? ` And I remember what you asked me for on days like this: “${own.replace(/[.\s]+$/, '')}.”` : ''), note: true } : base;
  if (way === 'quiet') return { ...base, mood: 'caring', note: true, text: choose(['Okay. I’m here. You don’t have to explain it, and I’m not going to fix it.', 'I’ve got you. No questions. I’ll just sit here for a while.'], salt) + hint, actions: [{ label: 'Put on rain', to: '/ambience' }, { label: 'Something gentle to hear', to: '/category/spirit' }] };
  if (way === 'plan') { const own2 = PLAN.find((p) => has('soothe', p.id)); return { ...base, note: true, text: `You asked me for a plan on days like this, so here it is. One: a glass of water. Two: ${own2?.text ?? 'five slow breaths'}. Three: ten minutes on the smallest real thing, or bed, if it’s late. Nothing else counts today.`, actions: [{ label: 'Breathe for a minute', to: '/method/breathwork' }, ...(base.actions ?? []).filter((a) => a.to !== '/method/breathwork').slice(0, 1)] }; }
  if (way === 'joke') return { ...base, note: true, text: `${base.text} ${choose(['Also, for the record, I’d fight whoever did this. I’m very small, but I bite ankles.', 'And if it helps, I tripped over absolutely nothing this morning, and I don’t even have proper feet.', 'In other news, I’ve been practicing my serious face for you, and it’s going terribly.'], salt)}${hint}` };
  const e = evidence(); const line = e.length ? e[hash(salt) % e.length].text : phrase('proud', salt) ? `You told me you’re quietly proud of ${phrase('proud', salt)}. That’s still true today.` : 'You’ve had heavy days before this one, and every single one of them ended.';
  return { ...base, note: true, text: `You asked me to remind you, so I am. ${line}${hint}`, actions: [{ label: 'Look at my wins', to: '/wins' }, ...(base.actions ?? []).slice(0, 1)] };
}
/** What you've told Posy about a topic, added to the end of an answer. */
function recall(c: CategoryId, salt: string): string {
  if (c === 'love') { const n = phrase('never', salt), w = phrase('wednesday', salt); const t = [n && `And from my notes: your person would never ${n}. Keep that close.`, w && `You told me you want someone who ${w}. Is that what’s happening here?`].filter((x): x is string => !!x && allowed(x)); return t.length ? ' ' + tidy(t[hash(salt) % t.length]) : ''; }
  if (c === 'money') { const t = [tip('tight', salt), tip('earn', salt), phrase('enough', salt) && `Your finish line is ${phrase('enough', salt)}, remember.`].filter((x) => x && allowed(x)); return t.length ? ' ' + tidy(t[hash(salt) % t.length]) : ''; }
  if (c === 'career' || c === 'business') { const w = phrase('want', salt); return w ? tidy(` You told me you’d love to make your money from ${w}. Does this move you closer?`) : ''; }
  if (c === 'glowup') { const p = phrase('proud', salt); return p ? tidy(` And you’re quietly proud of ${p}, which no mirror can show you.`) : ''; }
  return '';
}
const ASKS: Partial<Record<CategoryId, 'lover' | 'money' | 'life'>> = { love: 'lover', money: 'money', career: 'money', business: 'money' };
/** What Posy knows, read back. */
function known(): Say {
  const n = QUESTIONS.filter((q) => noteOf(q.id) && q.area !== 'limits'); if (!n.length) return { mood: 'curious', text: 'Not nearly enough. I know your goals and your habits, and that’s about it. Can I ask you five quick things?', actions: [{ label: 'Ask me', to: '/notebook/ask' }] };
  return { mood: 'proud', note: true, text: `I’ve got ${plural(n.length, 'page')} on you. ${shuffle(n.filter((q) => q.mine), rng(dayKey() + n.length)).slice(0, 3).map((q) => tidy(`${q.label}: ${phrase(q.id)}.`)).join(' ')} Anything I’ve got wrong, you can change.`, actions: [{ label: 'Open my notebook', to: '/notebook' }] };
}

/** When you're stuck, your own if-then plan beats anything Posy could make up. Said once, then the usual answers. */
function planned(history: Chat[]): Say | null {
  const d = get('days', dayKey()); const mine = d?.actions.find((a) => !a.done && a.plan); const f = facts(); const g = mine ? undefined : [...f.behind, ...f.quiet, ...f.goals].find((x) => x.plan); const p = mine?.plan ?? g?.plan; if (!p) return null;
  const line = tidy(`You left yourself a plan for the hard part. You wrote: “If ${p.block}, I’ll ${p.then}.” Is that what’s going on? Then let’s do exactly that.`); if (!allowed(line) || history.some((m) => m.text === line)) return null;
  return { mood: 'cheeky', note: true, text: line, actions: [g ? { label: `Open “${g.name}”`, to: `/goal/${g.id}` } : { label: 'See today', to: '/day' }, { label: 'Tame distractions', to: '/method/attention' }] };
}

/** Basic offline conversation. It looks for what you're dealing with, then answers with your own data and one next step. */
export function reply(input: string, history: Chat[]): Say {
  const t = input.toLowerCase().replace(/[‘’]/g, "'"); const f = facts(); const salt = input + history.length; const g = f.behind[0] ?? f.quiet[0] ?? f.goals[0]; const step = g && nextStep(g);
  if (hit(t, /\b(kill(ing)? myself|suicid\w*|end(ing)? (my life|it all)|want(ed)? to die|wanna die|(don'?t|do not|didn'?t) (want to|wanna) (be here|be alive|live|exist|wake up)|hurt(ing)? myself|self.?harm\w*|cut(ting)? myself|(no|any) (reason|point) (to|in) liv(e|ing)|better off (dead|without me)|magpakamatay|ayoko (na|nang) mabuhay)\b/)) return { mood: 'caring', text: 'I’m really glad you told me, and I’m taking it seriously. This is bigger than something an app should hold, and you shouldn’t hold it alone either. Please reach a real person now: someone you trust who can be with you, or a crisis line. In the Philippines the NCMH Crisis Hotline is open all day, every day: 1553 (toll-free landline) or 0917-899-8727. If you’re in immediate danger, call 911. None of your goals matter more than you being safe tonight.', actions: [{ label: 'Call 1553', to: 'tel:1553' }, { label: 'Call 0917-899-8727', to: 'tel:+639178998727' }] };
  // Questions about the app get the app's answer, unless there's a feeling in there too. That comes first.
  const about = hit(t, /\b(panic|anxi|overwhelm|stress|scared|sad|cry|cried|lonely|alone|hurt|depress|empty|exhaust|hopeless|worthless|hate)/) ? undefined : asked(input);
  if (about) return { mood: 'happy', text: `${choose(['That one I know.', 'Easy, I’ve got you.', 'Let me show you.'], salt)} ${named(about.short)}`, actions: [{ label: 'Show me how', to: `/help/${about.id}` }] };
  if (hit(t, /\b(show me around|(take|start|see|replay) the (tour|tutorial)|(is there|where('?s| is)|want|need) (a|the) (tour|tutorial)|how (do|can) i use (this|the app|altera|it)|how does (this|the app|altera|it)( app)? work|what can (you|this app|altera) do)\b/)) return { mood: 'happy', text: 'Come on, I’ll walk you through it. It takes about a minute. Or look things up in Help whenever you like.', actions: [{ label: 'Take the tour', to: '/tour' }, { label: 'Open Help', to: '/help' }] };
  if (/^\W*(please |pls )?help( please| pls)?\W*$/.test(t)) return { mood: 'caring', text: 'I’m here. Is it the app that’s being difficult, or the day?', actions: [{ label: 'The app', to: '/help' }, { label: 'The day', to: '/journal/new/checkin' }] };
  if (hit(t, /\b(know (about )?me|remember about me|my notes?|(your|the) notebook|what do you (know|remember))\b/)) return known();
  if (hit(t, /\b(ask me|a question for me)\b/)) return unanswered().length ? { mood: 'curious', text: 'Oh, gladly.', actions: [{ label: 'Ask me', to: '/notebook/ask' }] } : known();
  if (hit(t, /\b(panic\w*|can'?t breathe|anxi\w*|overwhelm\w*|stress\w*|worr(y|ied|ying)|scared|nervous|kabado)\b/)) return kindly({ mood: 'caring', text: choose(['Okay. Shoulders down first. We’ll do one minute of slow breathing, and then we’ll write down the one part of this that’s actually yours to control. Everything else can wait outside.', 'That sounds like a lot at once. You don’t have to solve it, you have to get your breath back. One minute with me, then we choose one small thing.'], salt), actions: [{ label: 'Breathe for a minute', to: '/method/breathwork' }, { label: 'Sort what I control', to: '/method/control' }] }, salt);
  if (hit(t, /\b(procrastinat|lazy|avoid|postpon|later|can'?t start|stuck|tinatamad|scroll|distract|wasted)/)) return planned(history) ?? { mood: 'cheeky', text: step ? choose([`Mm-hm. I had a feeling. Here’s my offer: ${step.replace(/\.$/, '')}, for fifteen minutes, badly. You’re allowed to stop after that. You won’t want to, but you’re allowed.`, `Let me say this with love: you’ve been planning to feel ready. Ready isn’t coming, but fifteen minutes is right here. Start with “${step.replace(/\.$/, '')}.”`], salt) : 'I say this with love: you’re waiting to feel ready, and ready is never on time. Name one thing. Now make it so small it’s almost silly. That’s today’s version.', actions: [g ? { label: `Open “${g.name}”`, to: `/goal/${g.id}` } : { label: 'Set one goal', to: '/goal/new' }, { label: 'Tame distractions', to: '/method/attention' }] };
  if (hit(t, /\b(fail\w*|missed|gave up|giv(e|ing) up|behind|messed up|broke my streak|ruined|disappoint\w*|guilty)\b/)) return kindly({ mood: 'caring', text: choose(['Missing it once is just a day. The habit you’re really building is coming back, and look, you’re here. What’s the smallest restart you could do before tonight?', 'You haven’t ruined anything. A streak is a number, and you’re a person. Shall we make it smaller, or shall we move the date? Both of those count as being serious.'], salt), actions: [{ label: 'Look at my habits', to: '/habits' }, ...(g ? [{ label: 'Adjust a goal', to: `/goal/${g.id}` }] : [])] }, salt);
  if (hit(t, /\b(sad|cry(ing)?|cried|lonely|alone|heartbr\w*|miss (him|her|them)|hurts?|depress\w*|empty|malungkot|iyak|umiiyak|bad day)\b/)) return kindly({ mood: 'caring', text: choose(['Come here. You don’t have to turn this into a lesson right now. Is there one person who knows your full stops, who you could message tonight? I’ll sit here in the meantime.', 'I’m sorry. That’s heavy. Let’s not fix it, let’s just make tonight softer: something warm to drink, one person who loves you, and no big decisions.'], salt), actions: [{ label: 'Write it out', to: '/journal/new/checkin' }, { label: 'Something gentle to hear', to: '/category/spirit' }] }, salt);
  if (hit(t, /\b(tired|exhaust\w*|burn(ed|t|ing)?.?out|sleepy|drained|pagod|no energy)\b/)) return kindly({ mood: 'sleepy', text: choose(['Then the plan is rest, and I mean properly. Resting isn’t you falling behind. It’s where the strength gets made. What can we take off today’s list?', 'Okay, tired version of the day: one priority, warm food, early night. I’ll defend this decision if anyone asks.'], salt), actions: [{ label: 'Play a sleep session', to: '/compose/sleep' }, { label: 'Put on rain', to: '/ambience' }] }, salt);
  if (hit(t, /\b(i did|i finished|done|finally|passed|got the|i got|proud|won|success|completed|nagawa|natapos)\b/)) return { mood: 'proud', text: choose(['Wait, wait, don’t rush past it. Say it again, slower. You did that! Put it in your wins so you can’t argue with me about it in three weeks.', 'Look at you!! I’m not even surprised, I’m just loud. That goes straight into the evidence folder.', 'Okay, main character. What did you do differently this time? I want to remember it for when you’re having a harder week.'], salt), actions: [{ label: 'Save it as a win', to: '/wins' }] };
  if (hit(t, /\b(what should i do|what now|plan|priorit\w*|today|start my day|help me)\b/)) { const d = get('days', dayKey()); const open = d?.actions.filter((x) => !x.done) ?? []; return { mood: 'thinking', text: open.length ? `Easy. You’ve ${plural(open.length, 'priority', 'priorities')} left today. Do this one first: ${open[0].text}. Then come back and tell me, so I can be annoying about it.` : 'Your priorities are done. Honestly? Go and enjoy something. If you’re itching to do more, choose one tiny step on a goal and stop there.', actions: [{ label: 'See today', to: '/day' }] }; }
  if (hit(t, /\b(how am i doing|progress|report|week|month|pattern|streak)\b/)) { const w = weekly(); return { mood: 'curious', text: w.text, actions: [{ label: 'See the full report', to: '/report' }] }; }
  if (hit(t, /\b(retrograde|astrolog\w*|transits?|moon|mercury|horoscope|chart|eclipse)\b/)) return { mood: 'curious', text: 'I’ve got the real sky worked out for today, against your own chart. Read it like weather: it can tell you to bring a jacket. It doesn’t get to cancel your plans.', actions: [{ label: 'Cosmic weather', to: '/astrology' }] };
  if (hit(t, /\b(should i text|ghost(ed|ing)?|left me on read|mixed signals?|situationship|do(es)? (he|she|they) like|my ex)\b/)) return { mood: 'cheeky', text: choose(['I’m going to be honest, because I like you. If you need a group meeting to work out whether somebody’s interested, you’ve got your answer. What would clear look like? Expect that.', 'Hmm. Are you waiting for a reply, or for permission to stop waiting? You’re allowed to choose the second one.'], salt) + recall('love', salt), note: !!recall('love', salt), actions: [sessionFor('love', 'Hear what clear feels like')] };
  const topics: [RegExp, CategoryId, string[]][] = [
    [/\b(money|savings?|debt|broke|budget|salary|utang|bills?|pera|sweldo)\b/, 'money', ['Money talk, good, I like us like this. Before any big plan: do you know today’s number? Open the app, look at it calmly, write it down. Everything starts there.', 'Let’s keep it boring and powerful: one pot, one small automatic transfer, one look a week. Which of those three is missing?']],
    [/\b(job|career|work|boss|interview|portfolio|resume|client|promotion|trabaho)\b/, 'career', ['So you said you wanted to take your work seriously this year. I believe you. What’s one thing we’re actually doing about it today? One line on the portfolio counts.', 'Here’s what I’d do: thirty minutes on the skill that pays, then show one person. Visible and imperfect beats brilliant and hidden.']],
    [/\b(business|sell|shop|customers?|brand|product|negosyo)\b/, 'business', ['Have you asked five real people yet? I know, I know, it’s less fun than choosing a font. But five answers will save you a month.']],
    [/\b(love|boyfriend|girlfriend|partner|date|dating|relationship|crush|jowa)\b/, 'love', ['Tell me this: around this person, are you more yourself or less? Your answer is better than any advice I’ve got.', 'You get to want something clear and kind, and you don’t have to audition for it. What would that look like on a normal Wednesday?']],
    [/\b(ugly|looks?|outfit|skin|hair|body|weight|glow|appearance)\b/, 'glowup', ['First, stand down with the harsh voice, nobody hired it. Second, pick one caring thing for tonight: your skin, your shoes, or tomorrow’s outfit. We refine. We don’t repair.']],
    [/\b(school|study|exam|thesis|class|grades?|acads|quiz|review)\b/, 'academic', ['Close the notes and explain it to me like I’m five. Wherever you get stuck, that’s exactly the page to open. That’s the whole method.', 'One twenty-five minute block, phone in another room. I’ll wait here looking supportive.']],
    [/\b(friends?|lonely|party|social|barkada)\b/, 'friends', ['Somebody has to send the first message, and annoyingly I think it’s you. A day, a place, done. Who are we inviting?']],
    [/\b(family|mom|dad|parents|home|ate|kuya|lola)\b/, 'family', ['Families, hm? You can love them and disagree with them in the very same sentence. What would you say if you knew it would land kindly?']],
    [/\b(travel|trip|flight|passport|vacation|beach)\b/, 'travel', ['Ooh. Where? Give me a place and a month, and go look up one real price. It stops being a dream the moment it’s a number.']],
    [/\b(exercise|gym|walk|health|diet|sleep|water)\b/, 'health', ['Small and daily, please, no grand declarations. Ten minutes today, in a way you’d happily repeat tomorrow.']],
  ];
  for (const [re, c, lines] of topics) if (re.test(t)) { const goal = f.goals.find((x) => GOAL_TO_CAT[x.category] === c); const st = goal && nextStep(goal); return { mood: 'curious', text: choose(lines, salt) + (goal ? ` Your goal “${goal.name}” is at ${goal.progress}%${st ? `, and the next step is “${st.replace(/\.$/, '')}.”` : '.'}` : '') + recall(c, salt), note: !!recall(c, salt), actions: [goal ? { label: 'Open the goal', to: `/goal/${goal.id}` } : { label: 'Make it a goal', to: '/goal/new' }, ASKS[c] && unanswered(ASKS[c]).length ? { label: 'Let Posy ask about it', to: `/notebook/ask/${ASKS[c]}` } : sessionFor(c)] }; }
  if (hit(t, /\b(hi|hello|hey|good (morning|evening|afternoon)|kumusta)\b/)) return { mood: 'happy', text: choose(['Hi! I was just thinking about you. How did yesterday go, honestly?', 'Hello, you. Give me the headline version of your day.'], salt) };
  if (hit(t, /\b(thank|salamat|love you|ily)\b/)) return { mood: 'happy', text: choose(['Always. Now go and drink some water, I can’t do that part for you.', 'Oh, stop it. No, go on. Anyway, I’m proud of you.'], salt) };
  if (hit(t, /\b(session|listen|play|affirmation|visuali)/)) return { mood: 'happy', text: 'Good idea. Tell me the kind of life you want to walk around in for a few minutes, and I’ll set it up. Then we do one real thing after, that’s the deal.', actions: [{ label: 'Create a session', to: '/compose' }, { label: 'Surprise me', to: '/compose/surprise' }] };
  return { mood: 'thinking', text: choose(['I hear you. So if we turned that into one thing you could do in the next day, what would it be?', 'Hmm, tell me a bit more. Is this something you want to change, something you want to feel, or something you just need to say out loud?', 'Okay. And what would the you of next December say about it?', 'Noted. I’m small, but I’m paying attention. Want to write it down properly, or shall we do something about it?'], salt), actions: [{ label: 'Write about it', to: '/journal/new/free' }] };
}

export function weekly(today = dayKey()) {
  const from = addDays(today, -6); const days = Array.from({ length: 7 }, (_, i) => addDays(from, i)); const habits = all('habits').filter((h) => !h.archived);
  let due = 0, done = 0; const byDay: Record<string, number> = {};
  for (const k of days) for (const h of habits) if (dueOn(h, k)) { due++; if (h.log[k]) { done++; byDay[k] = (byDay[k] ?? 0) + 1; } }
  const entries = all('journal').filter((e) => e.date >= from).length; const heard = all('sessions').filter((s) => dayOf(s.lastPlayed) >= from).length;
  const top = habits.map((h) => ({ h, n: days.filter((k) => h.log[k]).length })).sort((a, b) => b.n - a.n)[0]; const low = habits.filter((h) => days.some((k) => dueOn(h, k))).map((h) => ({ h, n: days.filter((k) => h.log[k]).length })).sort((a, b) => a.n - b.n)[0];
  const moods = all('checkins').filter((c) => c.id >= from); const avg = moods.length ? moods.reduce((n, c) => n + c.mood, 0) / moods.length : 0;
  const bits = [due ? `You kept ${done} of ${due} habits in the last seven days.` : '', top && top.n > 1 ? `“${top.h.name}” was your steadiest, ${top.n} days.` : '', low && top && low.h !== top.h && low.n <= 1 && !has('off', 'missed') ? `“${low.h.name}” barely got a turn, so let’s shrink it or drop it.` : '', entries ? `You wrote ${plural(entries, 'time')}.` : '', heard ? `You listened to ${plural(heard, 'session')}.` : ''].filter(Boolean);
  return { from, due, done, byDay, entries, heard, top, low, avg, start: weekStart(today), text: bits.length ? bits.join(' ') : 'I haven’t got enough to go on yet. Give me a few days of habits and check-ins, and I’ll tell you what I’m seeing. I’m nosy like that.' };
}
