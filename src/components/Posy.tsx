import { useId } from 'react';
import type { PosyMood } from '../lib/engine/companion.ts';
import { cx } from '../lib/util.ts';
export type Face = PosyMood | 'low' | 'flat';
/** The companion: a soft pink hooded little someone with moods, blinking and breathing. */
export function Posy({ mood = 'happy', size = 120, still, hop, className, head }: { mood?: Face; size?: number; still?: boolean; hop?: number; className?: string; head?: boolean }) {
  const u = useId().replace(/[^a-z0-9]/gi, ''); const f = (n: string) => `url(#${n}${u})`; const a = (s: string) => (still ? undefined : { animation: s, transformBox: 'fill-box' as const, transformOrigin: '50% 100%' });
  const shut = mood === 'proud' ? 'up' : mood === 'sleepy' ? 'down' : null; const look = mood === 'thinking' ? [3.5, -5] : mood === 'curious' ? [3, -1] : mood === 'low' ? [0, 4] : [0, 0];
  const brow = { happy: [0, 0, 0], proud: [-3, 0, 0], curious: [-6, 1, -6], sleepy: [3, 4, 4], cheeky: [-5, 2, -4], caring: [0, -11, 11], thinking: [-5, -2, 3], low: [3, -15, 15], flat: [2, 0, 0] }[mood];
  const mouth = { happy: 'M87 110q13 13 26 0', proud: 'M83 107q17 24 34 0z', curious: 'M94 113q6 5 12 0', sleepy: 'M95 113q5 4 10 0', cheeky: 'M86 112q16 11 27-5', caring: 'M90 112q10 8 20 0', thinking: 'M92 114h15', low: 'M90 117q10-8 20 0', flat: 'M90 113h20' }[mood];
  const Eye = ({ x, wink }: { x: number; wink?: boolean }) => wink || shut ? <path d={shut === 'down' ? `M${x - 13} 88q13 11 26 0` : `M${x - 13} 92q13-15 26 0`} fill="none" stroke="#3a2026" strokeWidth="4.6" strokeLinecap="round" /> : <g style={still ? undefined : { animation: 'blink 5.2s infinite', transformBox: 'fill-box', transformOrigin: '50% 50%' }}><circle cx={x} cy="88" r="17.5" fill="#fff" /><circle cx={x + look[0]} cy={88 + look[1]} r="14" fill={f('e')} /><circle cx={x + look[0] + 4} cy={82 + look[1]} r="4.4" fill="#fff" /><circle cx={x + look[0] - 5} cy={94 + look[1]} r="2" fill="#fff" opacity=".55" /></g>;
  return (
    <svg viewBox={head ? '32 16 136 136' : '0 0 200 236'} width={size} height={head ? size : size * 1.18} className={cx('shrink-0', head ? 'overflow-hidden rounded-full bg-[#ffd9df]' : 'overflow-visible', className)} aria-hidden key={hop}>
      <defs>
        <radialGradient id={'b' + u} cx=".36" cy=".2" r=".95"><stop offset="0" stopColor="#ffc3c9" /><stop offset=".45" stopColor="#f99fab" /><stop offset="1" stopColor="#e67a8d" /></radialGradient>
        <radialGradient id={'f' + u} cx=".42" cy=".28" r=".85"><stop offset="0" stopColor="#fffdf9" /><stop offset=".7" stopColor="#fdeee4" /><stop offset="1" stopColor="#f5d8cc" /></radialGradient>
        <radialGradient id={'c' + u}><stop offset="0" stopColor="#ff9aa6" stopOpacity=".78" /><stop offset="1" stopColor="#ff9aa6" stopOpacity="0" /></radialGradient>
        <radialGradient id={'e' + u} cx=".4" cy=".3" r=".8"><stop offset="0" stopColor="#3d262c" /><stop offset="1" stopColor="#120a0d" /></radialGradient>
        <radialGradient id={'s' + u}><stop offset="0" stopColor="#8c3a52" stopOpacity=".3" /><stop offset="1" stopColor="#8c3a52" stopOpacity="0" /></radialGradient>
      </defs>
      {!head && <ellipse cx="100" cy="226" rx="72" ry="9" fill={f('s')} />}
      <g style={hop ? { animation: 'hop .62s var(--ease-ios)', transformOrigin: '50% 100%', transformBox: 'fill-box' } : undefined}>
        {!head && <><path d="M62 190v28q0 8 9 8h14q9 0 9-8v-22z" fill="#ea8294" /><path d="M106 196v22q0 8 9 8h14q9 0 9-8v-28z" fill="#e67a8d" /></>}
        <g style={a(mood === 'sleepy' ? 'nod 5s ease-in-out infinite' : 'breathe 4.2s ease-in-out infinite')}>
          <g style={still ? undefined : { animation: 'sway 4.2s ease-in-out infinite', transformOrigin: '42px 130px' }}><path d="M40 124C20 136 6 156 12 170c5 11 20 11 30 0z" fill={f('b')} /></g>
          <path d="M160 124c20 12 34 32 28 46-5 11-20 11-30 0z" fill={f('b')} />
          <path d="M100 16C57 16 38 47 35 88c-2 26-8 42-3 68 6 31 32 46 68 46s62-15 68-46c5-26-1-42-3-68-3-41-22-72-65-72z" fill={f('b')} />
          <path d="M100 44c-33 0-50 18-50 45 0 30 20 44 50 44s50-14 50-44c0-27-17-45-50-45z" fill="#dc7488" opacity=".34" transform="translate(0 1.6)" />
          <path d="M100 45c-32 0-49 17-49 44 0 29 20 42 49 42s49-13 49-42c0-27-17-44-49-44z" fill={f('f')} />
          <ellipse cx="65" cy="109" rx="13.5" ry="10" fill={f('c')} /><ellipse cx="135" cy="109" rx="13.5" ry="10" fill={f('c')} />
          <g stroke="#c98a77" strokeWidth="4" strokeLinecap="round" fill="none"><path d="M67 64q6-5 13-2" transform={`translate(0 ${brow[0] + (mood === 'curious' ? 6 : 0)}) rotate(${brow[1]} 73 62)`} /><path d="M120 62q7-3 13 2" transform={`translate(0 ${brow[0]}) rotate(${brow[2]} 127 62)`} /></g>
          <Eye x={75} /><Eye x={125} wink={mood === 'cheeky'} />
          <path d={mouth} fill={mood === 'proud' ? '#a8434d' : 'none'} stroke="#a8434d" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        {mood === 'sleepy' && !still && <text x="150" y="40" fontSize="22" fontWeight="700" fill="var(--lav)" style={{ animation: 'zed 3.4s ease-out infinite' }}>z</text>}
      </g>
    </svg>
  );
}
export const MOODS5: { v: number; name: string; face: Face }[] = [{ v: 1, name: 'Heavy', face: 'low' }, { v: 2, name: 'Low', face: 'caring' }, { v: 3, name: 'Okay', face: 'flat' }, { v: 4, name: 'Good', face: 'happy' }, { v: 5, name: 'Glowing', face: 'proud' }];
export const moodOf = (v: number) => MOODS5[Math.min(4, Math.max(0, Math.round(v) - 1))];
export function MoodRow({ value, set, label = 'Mood' }: { value?: number; set: (v: number) => void; label?: string }) { return <div role="radiogroup" aria-label={label} className="grid grid-cols-5 gap-1">{MOODS5.map((m) => <button key={m.v} role="radio" aria-checked={value === m.v} aria-label={m.name} className={cx('press grid justify-items-center gap-1 rounded-2xl py-2', value === m.v && 'bg-tintsoft')} onClick={() => set(m.v)}><Posy head still size={46} mood={m.face} className={cx('transition-opacity', value !== undefined && value !== m.v && 'opacity-45')} /><span className={cx('t-cap', value === m.v ? 'font-semibold text-tint' : 'text-ink2')}>{m.name}</span></button>)}</div>; }
