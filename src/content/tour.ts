/**
 * The tour for first-timers. Each stop opens a real screen and lights up one real thing on it.
 * `at` is the `tip` given to that thing where it's drawn. `maybe` stops are left out when it isn't on the screen today.
 */
import type { PosyMood } from '../lib/engine/companion.ts';

export interface Stop { to: string; at?: string; face: PosyMood; title: string; text: string; maybe?: boolean }
export const TOUR: Stop[] = [
  { to: '/home', at: 'session', face: 'happy', title: 'Start here', text: "This is a short story about your life, read to you. There's a new one every day, and a quieter one for the evening. Tap it to listen." },
  { to: '/home', at: 'mood', maybe: true, face: 'caring', title: 'Tell me how you are', text: 'One tap in the day, and two small questions in the evening. Heavy days count too.' },
  { to: '/home', at: 'priorities', face: 'thinking', title: 'Three small things', text: "Your priorities for today. Tick each one as you do it. Once you've set a goal, its next step shows up here." },
  { to: '/sessions', at: 'make', face: 'curious', title: 'Choose what you hear', text: 'Create lets you pick the theme, length and mood. Surprise me picks for you. The whole library is further down.' },
  { to: '/blueprint', at: 'newgoal', face: 'cheeky', title: 'Set your goals here', text: "Tap the plus and say what you want. Then I'll ask what might stop you, so a hard day already has a plan." },
  { to: '/journal', at: 'prompts', face: 'curious', title: 'Write two honest lines', text: "Pick a card and I'll give you a question. What you write stays on this phone." },
  { to: '/profile', at: 'notebook', face: 'happy', title: 'Let me get to know you', text: "My Notebook is where you tell me about your dream life, your person, and how you like to be complimented. Then everything starts to sound more like you." },
  { to: '/home', at: 'help', face: 'proud', title: 'If you get lost, tap here', text: 'Help explains everything, and it can take you to the right button. It works offline too.' },
];
