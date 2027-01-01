// Cross-checks ALTERA's own chart maths against Swiss Ephemeris (an independent implementation).
// Runs entirely offline: birth details never leave this computer.
import SwissEph from 'swisseph-wasm';
import { readFileSync } from 'node:fs';
import { natalChart, birthToUtc, fmtDeg, place, sky, arc, SIGNS, skyEvents } from '../src/lib/astro.ts';

const swe = new SwissEph(); await swe.initSwissEph();
const BIRTH = JSON.parse(readFileSync('personal/birth.json', 'utf8'));
const d = birthToUtc(BIRTH); console.log('Birth moment in UTC:', d.toISOString());
const jd = swe.julday(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours() + d.getUTCMinutes() / 60);
const ids = { Sun: 0, Moon: 1, Mercury: 2, Venus: 3, Mars: 4, Jupiter: 5, Saturn: 6, Uranus: 7, Neptune: 8, Pluto: 9, 'North Node': 11 };
const chart = natalChart(BIRTH);
let worst = 0;
console.log('Body          ALTERA                 Swiss Ephemeris   diff(′)  house  supplied');
const supplied = { Sun: ['Pisces', 6], Moon: ['Capricorn', 4], Mercury: ['Aries', 7], Venus: ['Pisces', 6], Mars: ['Capricorn', 4], Jupiter: ['Libra', 1], 'North Node': ['Aries', 7], Neptune: ['Aquarius', 5], Uranus: ['Pisces'], Pluto: ['Sagittarius'] };
for (const p of chart.planets) {
  const r = swe.calc_ut(jd, ids[p.body], 4); // 4 = Moshier, needs no data files
  const diff = Math.abs(arc(p.lon, r[0])) * 60; worst = Math.max(worst, diff);
  const s = supplied[p.body]; const ok = !s || (s[0] === p.sign && (!s[1] || s[1] === p.house));
  console.log(p.body.padEnd(12), `${fmtDeg(p)} ${p.sign}${p.retro ? ' R' : ''}`.padEnd(24), `${fmtDeg(place('', r[0]))} ${SIGNS[Math.floor(r[0] / 30)]}`.padEnd(18), diff.toFixed(2).padStart(5), String(p.house).padStart(6), '  ', s ? (ok ? 'matches' : `DIFFERS (${s.join(' H')})`) : 'not supplied');
}
console.log('Ascendant  ', fmtDeg(chart.asc), chart.asc.sign, '(supplied Virgo)'); console.log('Midheaven  ', fmtDeg(chart.mc), chart.mc.sign, '(supplied Gemini)');
console.log('Cusps', chart.houses.cusps.map((c) => `${fmtDeg(place('', c))} ${place('', c).sign.slice(0, 3)}`).join(' | '));
try { const h = swe.houses(jd, BIRTH.lat, BIRTH.lng, 'P'); console.log('Swiss houses', JSON.stringify(h, (k, v) => (v && v.buffer ? Array.from(v) : v)).slice(0, 700)); } catch (e) { console.log('Swiss houses unavailable in this build:', e.message); }
console.log('Worst planetary difference (arcminutes):', worst.toFixed(2));
// a second date, to be sure today's transits are right too
const n = new Date('2027-01-01T04:00:00Z'); const jn = swe.julday(2027, 1, 1, 4); let w2 = 0;
for (const p of sky(n)) w2 = Math.max(w2, Math.abs(arc(p.lon, swe.calc_ut(jn, ids[p.body], 4)[0])) * 60);
console.log('Worst difference for 2027-01-01 (arcminutes):', w2.toFixed(2));
const t0 = performance.now(); const ev = skyEvents(new Date('2027-01-01'), new Date('2028-01-01'), chart); console.log('2027 events:', ev.length, `${Math.round(performance.now() - t0)}ms`);
if (process.argv.includes('--events')) for (const e of ev) console.log(e.at.slice(0, 16), e.title, `H${e.house}`);
process.exitCode = worst < 5 && w2 < 5 ? 0 : 1;
