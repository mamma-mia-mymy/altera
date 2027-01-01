export interface Ambience { id: string; name: string; about: string; group: string[]; art: string; tuning?: string }
/** Every sound here is synthesised on the device, so all of it is always available offline. */
export const AMBIENCES: Ambience[] = [
  { id: 'pad', name: 'Blush Hour', about: 'Slow, warm chords', group: ['Relaxation', 'Visualization', 'Meditation'], art: 'love' },
  { id: 'romance', name: 'Candlelight', about: 'Soft keys over warm strings', group: ['Romance', 'Visualization'], art: 'glowup' },
  { id: 'musicbox', name: 'Pearl Box', about: 'A music box in a big room', group: ['Relaxation', 'Visualization', 'Background'], art: 'lifestyle' },
  { id: 'dreamrain', name: 'Rain on the Roof Garden', about: 'Dreamy chords under rain', group: ['Sleep', 'Relaxation', 'Study'], art: 'dreamlife' },
  { id: 'moonsea', name: 'Moon Over Water', about: 'Slow chords and a calm sea', group: ['Sleep', 'Meditation'], art: 'freedom' },
  { id: 'bowls', name: 'Still Room', about: 'Singing bowls with long tails', group: ['Meditation', 'Relaxation'], art: 'spirit' },
  { id: 'focus', name: 'Clear Desk', about: 'A steady, gentle pulse', group: ['Deep focus', 'Study', 'Productivity'], art: 'career' },
  { id: 'power', name: 'Walk In Slowly', about: 'Big, sure chords', group: ['Confidence', 'Productivity'], art: 'confidence' },
  { id: 'rain', name: 'Rain', about: 'Steady, close rain', group: ['Sleep', 'Background', 'Study'], art: 'academic' },
  { id: 'ocean', name: 'Ocean', about: 'Long, unhurried waves', group: ['Sleep', 'Background', 'Relaxation'], art: 'travel' },
  { id: 'forest', name: 'Forest', about: 'Leaves, air and small birds', group: ['Background', 'Deep focus', 'Relaxation'], art: 'health' },
  { id: 'night', name: 'Warm Night', about: 'Crickets, far away', group: ['Sleep', 'Background'], art: 'dreamlife' },
  { id: 'brown', name: 'Brown Noise', about: 'Low and velvety', group: ['Deep focus', 'Sleep', 'Study'], art: 'family' },
  { id: 'pink', name: 'Pink Noise', about: 'Balanced, like soft rainfall', group: ['Sleep', 'Deep focus'], art: 'friends' },
  { id: 'white', name: 'White Noise', about: 'Even, and good at hiding sound', group: ['Background', 'Deep focus'], art: 'business' },
  { id: 'pad432', name: 'Blush Hour, 432 Hz', about: 'The same chords, tuned lower', group: ['Tuned', 'Meditation'], art: 'money', tuning: 'Tuned to A4 = 432.0 Hz instead of 440 Hz. ALTERA generates every note, so the tuning is exact.' },
  { id: 'tone528', name: '528 Hz Tone', about: 'A soft tone with two lower octaves', group: ['Tuned', 'Meditation'], art: 'spirit', tuning: 'A pure 528.0 Hz sine wave with 264 and 132 Hz beneath it, generated on your phone.' },
];
export const AMB_GROUPS = ['Sleep', 'Relaxation', 'Meditation', 'Visualization', 'Deep focus', 'Study', 'Productivity', 'Romance', 'Confidence', 'Background', 'Tuned'];
export const ambOf = (id: string) => AMBIENCES.find((a) => a.id === id);
