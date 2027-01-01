/**
 * "What might stop you?" and "If that happens, what will you do?"
 * Naming the obstacle and deciding on an if-then answer are two of the better-studied ways to follow through (see Methods).
 * Each pair reads as one sentence: "If {block}, I'll {then}."
 */
import type { CategoryId } from './parse.ts';

export interface Hurdle { id: string; block: string; then: string[]; /** Only makes sense for something that takes weeks. */ long?: boolean }
export const HURDLES: Hurdle[] = [
  { id: 'tired', block: "I'm too tired", then: ['do five minutes and stop there', 'do the easiest part, sitting down', 'go to bed and do it first thing tomorrow'] },
  { id: 'mood', block: "I don't feel like it", then: ['do two minutes, then decide', 'put on one song and start before it ends', 'read why I wanted this, then do one small bit'] },
  { id: 'phone', block: 'I end up on my phone', then: ['put it in another room for twenty minutes', 'put it down mid-scroll and do the first minute', 'set a ten-minute timer, then come back'] },
  { id: 'busy', block: 'I run out of time', then: ['do a ten-minute version tonight', 'pick a new time before I go to bed', 'do this before I say yes to anything else'] },
  { id: 'forget', block: 'I forget', then: ['do a small version the moment I remember', 'set an alarm for the same time tomorrow', "leave a note where I can't miss it"] },
  { id: 'nervous', block: 'I get nervous', then: ['take five slow breaths and do the first step', 'do it badly, just to have done it', 'message a friend and do it while they wait'] },
  { id: 'perfect', block: 'I want it to be perfect', then: ['make a messy version first', 'stop at good enough', 'give it twenty minutes and no more'] },
  { id: 'overthink', block: 'I start overthinking', then: ['write it down and leave it there till morning', 'ask instead of guessing', 'walk for ten minutes, then decide'] },
  { id: 'spend', block: 'I want to buy something', then: ['put it in the basket and sleep on it', 'check my balance before I pay', 'move a little into savings first'] },
  { id: 'cost', block: 'it costs too much', then: ['find the free version and start there', 'save a little each week until I can', "do the part that's free today"] },
  { id: 'missed', long: true, block: 'I miss a day', then: ['do the next one and skip the guilt', 'do half of it tomorrow', 'move the date, not the goal'] },
  { id: 'doubt', long: true, block: "it feels like it isn't working", then: ["look at what I've already done", 'give it one more week, then change one thing', "ask someone who's done it what they'd change"] },
];
/** The likeliest obstacles for each part of life, first. */
export const FITS: Record<CategoryId, string[]> = {
  love: ['overthink', 'nervous', 'busy', 'tired', 'phone'], money: ['spend', 'mood', 'forget', 'busy', 'doubt'], career: ['nervous', 'perfect', 'phone', 'tired', 'busy'], business: ['perfect', 'doubt', 'nervous', 'cost', 'busy'],
  glowup: ['mood', 'tired', 'doubt', 'spend', 'missed'], health: ['tired', 'mood', 'missed', 'busy', 'cost'], travel: ['cost', 'nervous', 'busy', 'spend', 'forget'], friends: ['nervous', 'tired', 'busy', 'overthink', 'forget'],
  family: ['tired', 'busy', 'phone', 'overthink', 'forget'], confidence: ['nervous', 'overthink', 'perfect', 'phone', 'mood'], lifestyle: ['cost', 'tired', 'mood', 'phone', 'busy'], academic: ['phone', 'tired', 'perfect', 'mood', 'missed'],
  spirit: ['phone', 'forget', 'busy', 'mood', 'tired'], freedom: ['nervous', 'spend', 'doubt', 'tired', 'busy'], dreamlife: ['tired', 'phone', 'doubt', 'busy', 'perfect'],
};
/** Fits any kind of day, for when the list above runs short. */
export const ANY = ['tired', 'mood', 'busy', 'forget', 'phone'];
/** Answers that work for an obstacle in your own words. */
export const ANYTHING = ['do five minutes and stop there', 'do a smaller version the same day', 'pick a new time before I go to bed'];
