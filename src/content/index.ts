import { parseScenes, parseShared, parseAffirmations, type CategoryId, type Mood, type Scene, type AffLine, type AffStyle } from './parse.ts';
import affRaw from './affirmations.md?raw';
import guidedRaw from './guided.md?raw';
import sharedRaw from './scenes/_shared.md?raw';
export type { CategoryId, Mood, Scene, AffLine, AffStyle } from './parse.ts';
import { AREAS as AREAS_RAW, QUESTIONS as QUESTIONS_RAW, type Question } from './notebook.ts';
export { clipId } from './parse.ts';
import { TOUR as TOUR_RAW, type Stop } from './tour.ts';
export type { Stop } from './tour.ts';
import { ANYTHING as ANYTHING_RAW, HURDLES as HURDLES_RAW, type Hurdle } from './plans.ts';
export { ANY, FITS, type Hurdle } from './plans.ts';
export { FAKE, LIMITS, ORDER, STARTERS, type Area, type Choice, type Question } from './notebook.ts';

export interface Category { id: CategoryId; name: string; short: string; line: string; ambience: string; near: CategoryId[] }
/** `art/<id>.webp` is the cover for each category. */
export const CATEGORIES: Category[] = [
  { id: 'love', name: 'Love & Relationships', short: 'Love', line: 'Calm, clear, and very much chosen', ambience: 'romance', near: ['confidence', 'dreamlife'] },
  { id: 'money', name: 'Money & Financial Freedom', short: 'Money', line: 'Checking your balance without bracing', ambience: 'pad', near: ['freedom', 'business'] },
  { id: 'career', name: 'Career & Success', short: 'Career', line: 'The person they wait to hear from', ambience: 'focus', near: ['confidence', 'academic'] },
  { id: 'business', name: 'Business', short: 'Business', line: 'Your idea, out in the world', ambience: 'focus', near: ['money', 'freedom'] },
  { id: 'glowup', name: 'Glow-Up & Appearance', short: 'Glow-Up', line: 'At home in your own reflection', ambience: 'musicbox', near: ['confidence', 'lifestyle'] },
  { id: 'health', name: 'Health & Wellness', short: 'Health', line: 'A body that feels like a teammate', ambience: 'forest', near: ['spirit', 'glowup'] },
  { id: 'travel', name: 'Travel & Experiences', short: 'Travel', line: 'Someday, with a date on it', ambience: 'ocean', near: ['freedom', 'lifestyle'] },
  { id: 'friends', name: 'Friendships & Social Life', short: 'Friends', line: 'People who save you a seat', ambience: 'musicbox', near: ['confidence', 'family'] },
  { id: 'family', name: 'Family & Home', short: 'Home', line: 'The lights on, the table full', ambience: 'rain', near: ['love', 'friends'] },
  { id: 'confidence', name: 'Confidence & Self-Concept', short: 'Confidence', line: 'How it looks from the outside', ambience: 'pad', near: ['glowup', 'career'] },
  { id: 'lifestyle', name: 'Lifestyle & Luxury', short: 'Lifestyle', line: 'An expensive-feeling Tuesday', ambience: 'musicbox', near: ['travel', 'dreamlife'] },
  { id: 'academic', name: 'Learning & Intellect', short: 'Learning', line: 'The moment it makes sense', ambience: 'focus', near: ['career', 'confidence'] },
  { id: 'spirit', name: 'Spirituality & Inner Peace', short: 'Peace', line: 'The afternoon nothing was missing', ambience: 'bowls', near: ['health', 'freedom'] },
  { id: 'freedom', name: 'Independence & Freedom', short: 'Freedom', line: 'Your keys, your Monday', ambience: 'ocean', near: ['money', 'travel'] },
  { id: 'dreamlife', name: 'My Dream Life', short: 'Dream Life', line: 'One whole day of it', ambience: 'pad', near: ['love', 'lifestyle'] },
];
export const catOf = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[14];

/** Typographic quotes for reading. The recordings are matched by id, so this only changes how lines look. */
const curl = (t: string) => t.replace(/(^|[\s(\u2014])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s(“])'/g, '$1‘').replace(/'/g, '’');

const raws = import.meta.glob('./scenes/[!_]*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
export const SCENES: Scene[] = CATEGORIES.flatMap((c) => parseScenes(c.id, raws[`./scenes/${c.id}.md`])).map((s) => ({ ...s, title: curl(s.title), step: curl(s.step), beats: s.beats.map((b) => ({ ...b, variants: b.variants.map(curl) })) }));
export const GUIDED: Scene[] = parseScenes('spirit', guidedRaw).map((s) => ({ ...s, title: curl(s.title), step: curl(s.step), beats: s.beats.map((b) => ({ ...b, variants: b.variants.map(curl) })) }));
export const sceneOf = (id: string) => SCENES.find((s) => s.id === id);
export const SHARED = Object.fromEntries(Object.entries(parseShared(sharedRaw)).map(([k, v]) => [k, v.map(curl)]));
export const AFFIRMATIONS: AffLine[] = parseAffirmations(affRaw).map((a) => ({ ...a, text: curl(a.text) }));

export const curlAll = <T,>(x: T): T => (typeof x === 'string' ? curl(x) : Array.isArray(x) ? x.map(curlAll) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, curlAll(v)])) : x) as T;
export const AREAS = curlAll(AREAS_RAW);
export const QUESTIONS: Question[] = curlAll(QUESTIONS_RAW);
export const HURDLES: Hurdle[] = curlAll(HURDLES_RAW);
export const ANYTHING = curlAll(ANYTHING_RAW);
export const TOUR: Stop[] = curlAll(TOUR_RAW);
export const questionOf = (id: string) => QUESTIONS.find((q) => q.id === id);

export const MOODS: { id: Mood; name: string }[] = [
  { id: 'relaxing', name: 'Relaxing' }, { id: 'romantic', name: 'Romantic' }, { id: 'exciting', name: 'Exciting' }, { id: 'luxurious', name: 'Luxurious' }, { id: 'confidence', name: 'Confidence' },
];
export const LENGTHS = [
  { id: 'short', name: 'Short', about: 'About 3 minutes' }, { id: 'medium', name: 'Medium', about: 'About 6 minutes' }, { id: 'long', name: 'Long', about: 'About 10 minutes' }, { id: 'sleep', name: 'Sleep', about: 'About 20 minutes' },
];
export const AFF_STYLES: { id: AffStyle | 'evidence' | 'you'; name: string; about: string }[] = [
  { id: 'compliment', name: 'Compliments', about: 'What a close friend would say about you' },
  { id: 'second', name: 'Second person', about: 'Your life, described back to you' },
  { id: 'inner', name: 'Inner conversation', about: 'The doubt, and how you answer it now' },
  { id: 'future', name: 'Future self', about: 'A moment you’re already living' },
  { id: 'evidence', name: 'Evidence', about: 'Built from your real habits, goals and wins' },
  { id: 'you', name: 'From your notes', about: 'What you told Posy, said back to you' },
  { id: 'short', name: 'Short to say aloud', about: 'One breath each, good for the mirror' },
];
export const GOAL_CATS = ['Love', 'Money', 'Career', 'Business', 'Appearance', 'Health', 'Fitness', 'Education', 'Travel', 'Friendships', 'Family', 'Lifestyle', 'Spirituality', 'Personal development'];
/** Which session category speaks to a goal category. */
export const GOAL_TO_CAT: Record<string, CategoryId> = { Love: 'love', Money: 'money', Career: 'career', Business: 'business', Appearance: 'glowup', Health: 'health', Fitness: 'health', Education: 'academic', Travel: 'travel', Friendships: 'friends', Family: 'family', Lifestyle: 'lifestyle', Spirituality: 'spirit', 'Personal development': 'confidence' };
