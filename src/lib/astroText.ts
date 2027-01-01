/** Plain-language readings. Positions are calculated; the meanings are tradition, worded as prompts rather than predictions. */
import { useMemo } from 'react';
import { natalChart, SIGNS, sky, transits, type Aspect, type Chart, type Placement, type Sign, type SkyEvent, type Transit } from './astro.ts';
import { useSettings } from './store.ts';
import { dayKey, fromKey, hash } from './util.ts';
import type { CategoryId } from '../content/index.ts';

let memo: { k: string; c: Chart } | null = null;
export function useChart(): Chart | null { const b = useSettings().birth; return useMemo(() => { if (!b) return null; const k = JSON.stringify(b); if (memo?.k !== k) memo = { k, c: natalChart(b) }; return memo.c; }, [b]); }

export const HOUSE: Record<number, string> = { 1: 'self and first impressions', 2: 'money and what you value', 3: 'words, learning and everyday errands', 4: 'home, family and roots', 5: 'romance, play and making things', 6: 'routines, work habits and health', 7: 'partnership and one-to-one relationships', 8: 'trust, shared money and deep change', 9: 'travel, study and big ideas', 10: 'career and reputation', 11: 'friends, groups and long hopes', 12: 'rest, solitude and the inner world' };
export const ord = (n: number) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
export const ROLE: Record<string, string> = { Sun: 'Your core, and what makes you feel alive', Moon: 'Your feelings, and what makes you feel safe', Mercury: 'How you think and speak', Venus: 'How you love, and what you find beautiful', Mars: 'How you act, and what you do with anger', Jupiter: 'Where you grow, and where you overdo it', Saturn: 'Where you learn slowly and keep what you learn', Uranus: 'Where you need freedom', Neptune: 'Where you dream, and where things blur', Pluto: 'Where you change completely', 'North Node': 'The direction that stretches you', Ascendant: 'How you enter a room', Midheaven: 'What you’re known for' };

const order = SIGNS; const line = (s: string) => Object.fromEntries(s.trim().split('\n').map((l, i) => [order[i], l.trim()])) as Record<Sign, string>;
const READ: Record<string, Record<Sign, string>> = {
  Sun: line(`You come alive at the start of things, and you’d rather try than wonder. Finishing is the skill that makes your courage pay.
You build slowly, and what you build stays. Your challenge is noticing when steady has quietly turned into stuck.
You’re curious first and everything else second. You’re at your best with two good projects, not nine.
You lead with care and remember how people felt. You’re also allowed to be the one who’s looked after.
You warm a room by being fully in it. You shine best when you aren’t checking whether anybody noticed.
You show love by improving things. The work is letting something be good before it’s perfect.
You see every side and make things kinder. Your growth is in choosing, even when somebody won’t be pleased.
You feel things all the way down and can’t be bothered with small talk. Your power is depth, and your practice is letting go.
You need a horizon. You’re generous with hope, and stronger still when hope comes with a date.
You’re playing a long game, and you’re good at it. Remember that rest is part of the plan, not a prize for it.
You see how things could be, slightly ahead of everybody. Let people close enough to come with you.
You’re sensitive, imaginative and quietly perceptive. You thrive when your dreams are given edges: a time, a place and a first step.`),
  Moon: line(`Your feelings arrive fast and leave fast. Moving your body settles you before talking does.
You calm down through the senses: food, fabric, familiar places. Sudden change costs you more than you admit.
You feel better once you’ve put it into words. Talking isn’t the same as feeling, though, so leave a little silence too.
You feel everything, including what belongs to other people. Home and a few trusted people refill you.
You need warmth you can see and hear. Ask for the applause sometimes, you’re allowed to want it.
You settle yourself by sorting things out. Be careful that helping doesn’t become a way not to feel.
Discord in a room lands in your body. Peace matters to you, and so does saying the thing that briefly disturbs it.
You feel privately and completely. Trust comes slowly, and once it’s there you’re astonishingly loyal.
You recover by getting perspective: a trip, a joke, a bigger view. Some feelings still need you to sit still.
You handle feelings by handling things. You’re dependable and contained, and you soften when someone notices how much you carry.
You step back to understand what you feel. Distance helps you, as long as you tell people you’re coming back.
You absorb the mood around you like water. Time alone isn’t a luxury for you, it’s how you find your own feelings again.`),
  Mercury: line(`You think out loud and you think quickly. Your honesty is refreshing, and one breath before sending makes it twice as strong.
You take your time and then you mean it. People trust your words because you don’t scatter them.
Your mind makes links other people miss. Writing things down keeps the good ones from escaping.
You remember everything with the feeling attached. You explain things best through a story.
You speak so people listen. Ask one more question than you answer and they’ll follow you anywhere.
You notice the detail that changes the whole answer. Share the draft before it’s flawless.
You’re fair, tactful and persuasive. Say your own view first now and then, before you’ve checked theirs.
You ask the question under the question. Choose carefully when to be that direct, and it becomes a gift.
You get to the big idea at once and say it frankly. Checking the small print will save you twice.
You think in structures and next steps. People believe you because you don’t oversell.
Your ideas come in sideways, and they’re often early. Draw the map so others can see the route.
You think in images and impressions. Notes, voice memos and lists turn that into something others can use.`),
  Venus: line(`You love directly and you like a spark. Keep choosing the person after the chase is over.
You love through loyalty, touch and time. You’re worth somebody who isn’t in a hurry.
You fall for conversation first. Look for someone you never run out of things to say to.
You love by looking after people. The right person looks after you back, without being asked twice.
You love generously and out loud. You deserve to be celebrated, not only appreciated.
You love in small, useful ways. Let someone do things for you without quietly redoing them.
You’re made for partnership and have a gift for beauty. Be as fair to yourself as you are to them.
You love deeply or not at all. Real closeness for you includes being able to relax.
You need love with room in it. The best partner for you is also an adventure.
You love seriously and show it by turning up. Let it be fun as well as solid.
You love as a friend first. Say the tender thing plainly sometimes, because people can’t always guess.
You love with enormous tenderness and can see the best in anyone. Look at what they do as kindly, and as clearly, as what they might become.`),
  Mars: line(`You act at once. Short, intense bursts suit you, with proper rest between.
You’re slow to start and nearly impossible to stop. Protect your pace.
Your energy follows your interest. Switch between two tasks on purpose, not by accident.
You fight for people you love. Say you’re hurt before it comes out as distance.
You work with your whole heart when it means something. Pick work you’d put your name on.
You get things done by doing them properly. Decide what “enough” means before you begin.
You move best with a partner or an audience. Conflict is allowed, and it can even be kind.
You have quiet, relentless focus. Point it at something you’re building, rather than someone you’re watching.
You need a target and a lot of sky. Break the big quest into this week’s piece.
You have patience with ambition, which is a rare pair. You can outwork almost anything, so choose what deserves it.
You do it your own way and you do it better for that. A deadline you set yourself works best.
You move with your mood and your imagination. Start gently, same time every day, and let the current carry you.`),
  Ascendant: line(`You arrive quickly and people feel your energy before you speak. You look braver than you feel, and it usually works.
You come across as calm, grounded and easy to be near. People relax around you.
You seem bright, quick and interested. People remember talking to you.
You come across as gentle and a little guarded. People tell you things.
You’re noticed, whether you plan to be or not. Warmth is your best accessory.
You come across as composed, observant and polished. People see the care in how you do things, usually before you see it yourself.
You seem gracious and easy to like. Style and balance come naturally to you.
You have presence. People feel looked at, in a good way, when you pay attention.
You seem open and up for it. You make a room feel bigger.
You come across as capable and self-possessed. People assume you’ve got a plan, and often you do.
You seem original and a little hard to place. That’s part of the appeal.
You come across as soft, kind and slightly elsewhere. People feel understood near you.`),
  Midheaven: line(`You’re known for going first. Leading, launching and anything with a start line suit you.
You’re known for quality and reliability. Work that lasts, or that’s beautiful, suits you.
You’re known for words, ideas and being good at more than one thing. Communication, teaching, media or anything with variety suits you.
You’re known for care. Work that protects, feeds or shelters people suits you.
You’re known for presence. Creative, visible or leading work suits you.
You’re known for skill and precision. Work that fixes, refines or heals suits you.
You’re known for taste and diplomacy. Design, people and fairness suit you.
You’re known for depth. Research, strategy and work that transforms things suit you.
You’re known for vision. Teaching, travel, publishing or anything international suits you.
You’re known for getting to the top of things. Long projects with real responsibility suit you.
You’re known for ideas ahead of their time. Technology, community or reinvention suits you.
You’re known for imagination and compassion. Art, healing or anything that moves people suits you.`),
};
const STYLE = line(`bold, direct and quick
steady, sensual and patient
curious, quick and talkative
protective, tender and intuitive
warm, proud and generous
careful, practical and exact
fair, graceful and cooperative
private, intense and determined
open, restless and hopeful
disciplined, patient and ambitious
independent, inventive and principled
imaginative, sensitive and fluid`);
export const readPlacement = (p: Placement) => READ[p.body]?.[p.sign] ?? `This part of you is ${STYLE[p.sign]}. ${p.body === 'North Node' ? 'It’s less a talent than a direction, and it gets easier the more you practise it.' : 'You share this sign with people born around the same time, so the house below makes it personal.'}`;
export const readHouse = (p: Placement) => p.house ? `It lands in your ${ord(p.house)} house, so you’ll meet it most in ${HOUSE[p.house]}.` : '';
export const styleOf = (s: Sign) => STYLE[s];
const RULER: Record<Sign, string> = { Aries: 'Mars', Taurus: 'Venus', Gemini: 'Mercury', Cancer: 'Moon', Leo: 'Sun', Virgo: 'Mercury', Libra: 'Venus', Scorpio: 'Mars', Sagittarius: 'Jupiter', Capricorn: 'Saturn', Aquarius: 'Saturn', Pisces: 'Jupiter' };
export function rulerOf(c: Chart) { const name = RULER[c.asc.sign]; const p = c.planets.find((x) => x.body === name)!; return { p, text: `With ${c.asc.sign} rising, ${name} is the planet that steers your whole chart. Yours is in ${p.sign}, in the ${ord(p.house!)} house. In practice, when you’re ${STYLE[p.sign]} about ${HOUSE[p.house!]}, the rest of your life tends to line up behind it.` }; }

const NOUN: Record<string, string> = { Sun: 'your sense of self', Moon: 'your feelings', Mercury: 'how you think and speak', Venus: 'how you love', Mars: 'your drive', Jupiter: 'your optimism', Saturn: 'your discipline', Uranus: 'your need for freedom', Neptune: 'your imagination', Pluto: 'your intensity', 'North Node': 'your direction', Ascendant: 'how you come across', Midheaven: 'your public life' };
export const possess = (b: string) => (b === 'Ascendant' ? 'your Ascendant' : b === 'Midheaven' ? 'your Midheaven' : `your ${b}`);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const readAspect = (a: Aspect) => ({ fusion: `${cap(NOUN[a.a])} and ${NOUN[a.b]} work as one. It’s a strong note in you, and hard to play quietly.`, ease: `${cap(NOUN[a.a])} and ${NOUN[a.b]} help each other. It comes so easily that you may not count it as a talent. Count it.`, friction: `${cap(NOUN[a.a])} and ${NOUN[a.b]} rub against each other. It’s uncomfortable, and it’s also where a lot of your push comes from.`, tension: `${cap(NOUN[a.a])} and ${NOUN[a.b]} pull in opposite directions. You don’t have to pick one. You’re learning to let them take turns.` })[a.tone as 'ease'];

const BRINGS: Record<string, [string, string]> = { // [when it flows, when it presses]
  Sun: ['a little extra light and energy', 'attention on something you might prefer to skip'], Moon: ['a softer, more responsive mood for a few hours', 'a mood that passes by tonight'], Mercury: ['clear words and quick thinking', 'crossed wires, busy thoughts or rushed replies'],
  Venus: ['warmth, good taste and easier company', 'wanting to be liked a bit more than usual'], Mars: ['drive and a shorter distance between deciding and doing', 'impatience, or a shorter fuse'], Jupiter: ['room to grow and a generous mood', 'the temptation to say yes to everything'],
  Saturn: ['focus, patience and results that last', 'a slow, serious stretch that asks you to be realistic'], Uranus: ['fresh ideas and a welcome change of pace', 'restlessness and plans that shift'], Neptune: ['imagination and compassion', 'fog, so facts are worth checking twice'], Pluto: ['the strength to clear something out', 'strong feelings about control'], 'North Node': ['a nudge in a direction that suits you', 'a stretch outside what’s familiar'],
};
const DO: Record<string, [string, string]> = {
  Sun: ['Do the thing you want to be seen for.', 'Choose one priority and let the others wait.'], Moon: ['Ask someone how they really are.', 'Eat something, rest, and decide tomorrow.'], Mercury: ['Send the message, pitch the idea, or have the conversation.', 'Read it twice before you send it, and confirm the time.'], Venus: ['Make plans with someone you love, or make something around you beautiful.', 'Skip the impulse purchase and the message that fishes for reassurance.'],
  Mars: ['Start the hard thing early and use the push.', 'Move your body before you answer anyone.'], Jupiter: ['Apply, ask, or aim slightly higher than feels polite.', 'Check your calendar before you promise anything.'], Saturn: ['Do the unglamorous part. It will hold.', 'Make the goal smaller and the date real.'], Uranus: ['Try a new way of doing one ordinary thing.', 'Leave gaps in the day, because something may move.'], Neptune: ['Write, draw, pray or listen to music.', 'Put agreements in writing and wait a day on big ones.'], Pluto: ['Delete, donate or finish something for good.', 'Notice what you’re gripping, and loosen one finger.'], 'North Node': ['Say yes to the option that grows you.', 'Take the smallest version of the unfamiliar step.'],
};
const hard = (t: { a: string; tone: string }) => t.tone === 'friction' || t.tone === 'tension' || (t.tone === 'fusion' && ['Saturn', 'Pluto', 'Neptune', 'Uranus', 'Mars'].includes(t.a));
export const transitTitle = (t: Transit) => `${t.a} ${t.verb} ${possess(t.b)}`;
export const readTransit = (t: Transit) => `When it comes to ${NOUN[t.b]}, you may ${hard(t) ? 'notice' : 'feel'} ${BRINGS[t.a][hard(t) ? 1 : 0]}.`;
export const doTransit = (t: Transit) => DO[t.a][hard(t) ? 1 : 0];
export const lastsFor = (t: Transit) => (t.a === 'Moon' ? 'A few hours' : ['Sun', 'Mercury', 'Venus'].includes(t.a) ? 'A few days' : t.a === 'Mars' ? 'About a week' : t.a === 'Jupiter' ? 'A few weeks' : 'Several weeks or longer');

const THEMES: { id: string; name: string; by: string[]; on: string[]; quiet: string }[] = [
  { id: 'talk', name: 'Communication', by: ['Mercury'], on: ['Mercury'], quiet: 'Nothing is pressing on this today. Say things simply.' },
  { id: 'love', name: 'Love and friendship', by: ['Venus'], on: ['Venus'], quiet: 'Quiet skies here. An ordinary kind message is plenty.' },
  { id: 'work', name: 'Career and money', by: ['Saturn', 'Jupiter', 'Mars'], on: ['Midheaven', 'Saturn', 'Mars', 'Jupiter'], quiet: 'No strong weather here. Routine work goes well on days like this.' },
  { id: 'heart', name: 'Emotions', by: ['Moon', 'Neptune', 'Pluto'], on: ['Moon', 'Sun'], quiet: 'A fairly even day. Check in with yourself anyway.' },
];
export function themes(ts: Transit[], main?: Transit) { const used = new Set<Transit>(); return THEMES.map((th) => { const t = ts.find((x) => !used.has(x) && th.on.includes(x.b) && x.b !== x.a) ?? ts.find((x) => !used.has(x) && th.by.includes(x.a)); if (t) used.add(t); return { ...th, t, text: !t ? th.quiet : t === main ? `This is where today’s headline lands, so ${hard(t) ? 'go gently here' : 'make the most of it'}.` : `${readTransit(t)} ${doTransit(t)}` }; }); }

/* A daily practice drawn from one natal placement at a time. */
const EL = ['fire', 'earth', 'air', 'water'] as const; const PRACTICE: Record<string, Record<(typeof EL)[number], string>> = {
  Ascendant: { fire: 'Walk into one room today as if you were expected.', earth: 'Release one thing at “good” and don’t go back to polish it.', air: 'Introduce yourself, or two people to each other.', water: 'Let someone see you before you’ve tidied your feelings.' },
  Mercury: { fire: 'Say the honest first sentence, then wait three seconds before the second.', earth: 'Write the plan in five plain lines. Delete one.', air: 'Explain your idea to somebody in under a minute.', water: 'Keep a running note today of what you sense before you can explain it.' },
  Sun: { fire: 'Start the thing you keep describing.', earth: 'Make one visible inch of progress on something that lasts.', air: 'Trade ideas with someone who thinks differently.', water: 'Give one dream an edge: a date, a price or a first step.' },
  Venus: { fire: 'Say the affection out loud, first.', earth: 'Do one caring thing for someone that takes time, not money.', air: 'Ask someone you love a question you’ve never asked.', water: 'Notice what somebody does today, as well as what they mean.' },
  Moon: { fire: 'Move for ten minutes before you talk about it.', earth: 'Write down what you’re carrying alone, and who could hold one corner of it.', air: 'Name the feeling in one exact word.', water: 'Take twenty minutes alone and give back any moods that aren’t yours.' },
  Mars: { fire: 'One short, fierce work sprint. Then properly stop.', earth: 'Pick the task that will still matter in a year and give it an hour.', air: 'Work beside someone, even in silence.', water: 'Begin gently, at the same time as yesterday.' },
  Midheaven: { fire: 'Volunteer to go first.', earth: 'Show a finished piece of work to one person.', air: 'Publish, post or pitch a small thing in your own words.', water: 'Help somebody in a way only you would think of.' },
};
export function practice(c: Chart, date = dayKey()) { const list = ['Ascendant', 'Mercury', 'Sun', 'Venus', 'Moon', 'Mars', 'Midheaven']; const body = list[(hash('p' + date.slice(0, 7)) + Number(date.slice(8))) % 7]; const p = body === 'Ascendant' ? c.asc : body === 'Midheaven' ? c.mc : c.planets.find((x) => x.body === body)!; return { body, sign: p.sign, text: PRACTICE[body][EL[p.signIndex % 4]] }; }

/** Today against your own chart, calculated on the device for the current hour. */
export function weather(c: Chart, at = new Date()) { const ts = transits(at, c); const main = ts.find((t) => t.a !== 'Moon') ?? ts[0]; return { ts, main, headline: main ? transitTitle(main) : 'Quiet skies', text: main ? readTransit(main) : 'No close contacts to your chart right now.', tip: main ? doTransit(main) : 'A good day for ordinary things.', sky: sky(at) }; }
export const noonOf = (k: string) => (k === dayKey() ? new Date() : fromKey(k));

export function readEvent(e: SkyEvent): { text: string; session: CategoryId } {
  const h = HOUSE[e.house]; const s: Record<number, CategoryId> = { 1: 'confidence', 2: 'money', 3: 'academic', 4: 'family', 5: 'love', 6: 'health', 7: 'love', 8: 'freedom', 9: 'travel', 10: 'career', 11: 'friends', 12: 'spirit' };
  const text = { 'new-moon': `A traditional moment for setting one small intention about ${h}. Write it down and give it a first step.`, 'full-moon': `Things tend to feel louder around a full moon. Look at ${h}: what’s finished, and what can you put down?`, eclipse: `Astrologers treat eclipses as turning points, so keep plans light and sleep well. It falls in your area of ${h}.`, retrograde: `Retrogrades are read as review time. Revisit, repair and double-check things to do with ${h}. You don’t have to put your life on hold.`, direct: `${e.body} moves forward again, so stalled plans around ${h} may feel easier to pick up.`, ingress: `The focus shifts toward ${h}, in a ${STYLE[e.sign]} mood.` }[e.kind];
  return { text, session: s[e.house] };
}
