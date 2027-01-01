/**
 * Western tropical astrology, calculated on the device.
 * Planet positions come from astronomy-engine (VSOP87/NOVAS-derived, about 1 arcminute),
 * so today's sky is computed rather than looked up and works with no connection.
 */
import {
  Body, GeoVector, Ecliptic, EclipticGeoMoon, SunPosition, SiderealTime, MakeTime,
  SearchMoonQuarter, NextMoonQuarter, SearchLunarEclipse, SearchGlobalSolarEclipse, MoonPhase, Illumination,
} from 'astronomy-engine';

export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'] as const;
export type Sign = (typeof SIGNS)[number];
export const SIGN_GLYPH = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map((g) => g + '\uFE0E');

export const PLANETS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'North Node'] as const;
export type Planet = (typeof PLANETS)[number];
export const PLANET_GLYPH: Record<string, string> = {
  Sun: '☉', Moon: '☽', Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃', Saturn: '♄', Uranus: '♅', Neptune: '♆', Pluto: '♇',
  'North Node': '☊', Ascendant: 'AC', Midheaven: 'MC',
};
for (const k of PLANETS) PLANET_GLYPH[k] += '\uFE0E';

const R = Math.PI / 180;
export const norm = (d: number) => ((d % 360) + 360) % 360;
/** signed shortest arc from b to a, in (-180, 180] */
export const arc = (a: number, b: number) => { const d = norm(a - b); return d > 180 ? d - 360 : d; };
const atan2d = (y: number, x: number) => norm(Math.atan2(y, x) / R);

const centuries = (date: Date) => MakeTime(date).tt / 36525;

/** True lunar node (mean node plus the main periodic terms, Meeus ch. 47). */
function northNode(date: Date) {
  const T = centuries(date);
  const mean = 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T;
  const D = (297.8501921 + 445267.1114034 * T) * R;
  const M = (357.5291092 + 35999.0502909 * T) * R;
  const Mp = (134.9633964 + 477198.8675055 * T) * R;
  const F = (93.272095 + 483202.0175233 * T) * R;
  return norm(mean - 1.4979 * Math.sin(2 * (D - F)) - 0.15 * Math.sin(M) - 0.1226 * Math.sin(2 * D) + 0.1176 * Math.sin(2 * F) - 0.0801 * Math.sin(2 * (Mp - F)));
}

export function longitude(p: Planet, date: Date): number {
  if (p === 'North Node') return northNode(date);
  if (p === 'Sun') return norm(SunPosition(date).elon);
  if (p === 'Moon') return norm(EclipticGeoMoon(date).lon);
  return norm(Ecliptic(GeoVector(Body[p as keyof typeof Body] as Body, date, true)).elon);
}

export interface Placement { body: string; lon: number; sign: Sign; signIndex: number; deg: number; min: number; house?: number; retro?: boolean; speed?: number }

export function place(body: string, lon: number): Placement {
  const signIndex = Math.floor(norm(lon) / 30);
  const inSign = norm(lon) - signIndex * 30;
  return { body, lon: norm(lon), sign: SIGNS[signIndex], signIndex, deg: Math.floor(inSign), min: Math.floor((inSign % 1) * 60) };
}

const HALF_DAY = 43200000;
export function speed(p: Planet, date: Date) {
  return arc(longitude(p, new Date(+date + HALF_DAY)), longitude(p, new Date(+date - HALF_DAY)));
}

export function sky(date: Date): Placement[] {
  return PLANETS.map((p) => {
    const v = speed(p, date);
    return { ...place(p, longitude(p, date)), speed: v, retro: p !== 'North Node' && v < 0 };
  });
}

/* ---------- houses ---------- */

export interface Houses { asc: number; mc: number; cusps: number[] }

export function placidus(date: Date, lat: number, lng: number): Houses {
  const T = centuries(date);
  const omega = (125.04452 - 1934.136261 * T) * R;
  const eps = (23.4392911 - 0.0130042 * T + (9.2 / 3600) * Math.cos(omega)) * R;
  const phi = lat * R;
  const ramc = norm(SiderealTime(date) * 15 + lng);
  const r = ramc * R;
  const mc = atan2d(Math.sin(r), Math.cos(r) * Math.cos(eps));
  const asc = atan2d(Math.cos(r), -(Math.sin(r) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)));
  const cusp = (offset: (semiDiurnal: number) => number) => {
    let ra = ramc + offset(90);
    for (let i = 0; i < 40; i++) {
      const dec = Math.atan(Math.sin(ra * R) * Math.tan(eps));
      const sda = Math.acos(Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(dec)))) / R;
      const next = ramc + offset(sda);
      if (Math.abs(next - ra) < 1e-7) { ra = next; break; }
      ra = next;
    }
    return atan2d(Math.sin(ra * R), Math.cos(ra * R) * Math.cos(eps));
  };
  const c11 = cusp((s) => s / 3);
  const c12 = cusp((s) => (2 * s) / 3);
  const c2 = cusp((s) => 180 - ((180 - s) * 2) / 3);
  const c3 = cusp((s) => 180 - (180 - s) / 3);
  const c = [asc, c2, c3, mc + 180, c11 + 180, c12 + 180, asc + 180, c2 + 180, c3 + 180, mc, c11, c12].map(norm);
  return { asc, mc, cusps: c };
}

export function houseOf(lon: number, cusps: number[]) {
  for (let i = 0; i < 12; i++) {
    const span = norm(cusps[(i + 1) % 12] - cusps[i]);
    if (norm(lon - cusps[i]) < span) return i + 1;
  }
  return 1;
}

/* ---------- aspects ---------- */

export const ASPECTS = [
  { name: 'conjunction', angle: 0, orb: 8, verb: 'meets', tone: 'fusion' },
  { name: 'sextile', angle: 60, orb: 4, verb: 'supports', tone: 'ease' },
  { name: 'square', angle: 90, orb: 7, verb: 'challenges', tone: 'friction' },
  { name: 'trine', angle: 120, orb: 7, verb: 'flows with', tone: 'ease' },
  { name: 'opposition', angle: 180, orb: 8, verb: 'faces', tone: 'tension' },
] as const;
export type AspectName = (typeof ASPECTS)[number]['name'];
export interface Aspect { a: string; b: string; name: AspectName; orb: number; tone: string; verb: string; applying?: boolean }

export function aspectBetween(l1: number, l2: number, orbScale = 1) {
  const sep = Math.abs(arc(l1, l2));
  for (const a of ASPECTS) {
    const orb = Math.abs(sep - a.angle);
    if (orb <= a.orb * orbScale) return { ...a, exactness: orb };
  }
  return null;
}

/* ---------- natal chart ---------- */

/** Birth details live only in the on-device profile. They are never part of the source code. */
export interface BirthData { date: string; time: string; place: string; lat: number; lng: number; tz: string }

/** Converts a local birth time to UTC using the time zone rules that applied on that date. */
export function birthToUtc(b: BirthData): Date {
  const [y, mo, d] = b.date.split('-').map(Number); const [h, mi] = b.time.split(':').map(Number);
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  const offsetAt = (t: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: b.tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(new Date(t)).map((x) => [x.type, +x.value]));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t;
  };
  return new Date(wall - offsetAt(wall - offsetAt(wall)));
}

export interface Chart { planets: Placement[]; houses: Houses; aspects: Aspect[]; asc: Placement; mc: Placement }

export function natalChart(b: BirthData): Chart {
  const date = birthToUtc(b);
  const houses = placidus(date, b.lat, b.lng);
  const planets = sky(date).map((p) => ({ ...p, house: houseOf(p.lon, houses.cusps) }));
  const points = [...planets, place('Ascendant', houses.asc), place('Midheaven', houses.mc)];
  const aspects: Aspect[] = [];
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++) {
      if (points[i].body === 'Ascendant' && points[j].body === 'Midheaven') continue;
      const minor = [points[i].body, points[j].body].some((x) => x === 'North Node' || x === 'Ascendant' || x === 'Midheaven');
      const asp = aspectBetween(points[i].lon, points[j].lon, minor ? 0.5 : 0.85);
      if (asp) aspects.push({ a: points[i].body, b: points[j].body, name: asp.name, orb: asp.exactness, tone: asp.tone, verb: asp.verb });
    }
  aspects.sort((x, y) => x.orb - y.orb);
  return { planets, houses, aspects, asc: place('Ascendant', houses.asc), mc: place('Midheaven', houses.mc) };
}

/* ---------- transits ---------- */

const WEIGHT: Record<string, number> = { Pluto: 6, Neptune: 5.5, Uranus: 5.5, Saturn: 6, Jupiter: 5.5, Mars: 4, Sun: 3.2, Venus: 3.4, Mercury: 3.6, Moon: 1.6, 'North Node': 2.5 };
const NATAL_WEIGHT: Record<string, number> = { Mercury: 1.5, Sun: 1.4, Moon: 1.4, Venus: 1.3, Ascendant: 1.5, Midheaven: 1.3, Mars: 1.2, Jupiter: 1.1 };

export interface Transit extends Aspect { weight: number; natalHouse: number; transitHouse: number }

export function transits(date: Date, chart: Chart): Transit[] {
  const now = sky(date);
  const targets = [...chart.planets, chart.asc, chart.mc];
  const out: Transit[] = [];
  for (const t of now)
    for (const n of targets) {
      const maxOrb = t.body === 'Moon' ? 4 : t.body === 'Sun' || t.body === 'Mercury' || t.body === 'Venus' ? 3 : 2.2;
      const asp = aspectBetween(t.lon, n.lon, 1);
      if (!asp || asp.exactness > maxOrb) continue;
      const later = new Date(+date + 3600000);
      const sepNext = Math.abs(Math.abs(arc(longitude(t.body as Planet, later), n.lon)) - asp.angle);
      out.push({
        a: t.body, b: n.body, name: asp.name, orb: asp.exactness, tone: asp.tone, verb: asp.verb, applying: sepNext < asp.exactness,
        weight: (WEIGHT[t.body] ?? 2) * (NATAL_WEIGHT[n.body] ?? 0.8) * (1.15 - asp.exactness / maxOrb / 1.6),
        natalHouse: (n as Placement).house ?? (n.body === 'Ascendant' ? 1 : 10), transitHouse: houseOf(t.lon, chart.houses.cusps),
      });
    }
  return out.sort((x, y) => y.weight - x.weight);
}

/* ---------- moon and calendar events ---------- */

const PHASES = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
export function moonInfo(date: Date) {
  const angle = MoonPhase(date);
  return { angle, name: PHASES[Math.floor(norm(angle + 22.5) / 45) % 8], illumination: Illumination(Body.Moon, date).phase_fraction, ...place('Moon', longitude('Moon', date)) };
}

export type EventKind = 'new-moon' | 'full-moon' | 'eclipse' | 'retrograde' | 'direct' | 'ingress';
export interface SkyEvent { at: string; kind: EventKind; title: string; body: string; sign: Sign; lon: number; house: number }

const bisect = (lo: number, hi: number, test: (t: number) => boolean) => {
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (test(mid)) hi = mid; else lo = mid; }
  return new Date(hi);
};

/** Every moon, eclipse, station and planetary ingress between two dates. */
export function skyEvents(from: Date, to: Date, chart: Chart): SkyEvent[] {
  const out: SkyEvent[] = [];
  const push = (at: Date, kind: EventKind, title: string, body: string, lon: number) => {
    const p = place(body, lon);
    out.push({ at: at.toISOString(), kind, title, body, sign: p.sign, lon, house: houseOf(lon, chart.houses.cusps) });
  };
  const eclipses: number[] = [];
  let le = SearchLunarEclipse(from);
  while (+le.peak.date < +to) {
    const d = le.peak.date; const lon = longitude('Moon', d);
    if (+d >= +from) { eclipses.push(+d); push(d, 'eclipse', `${le.kind[0].toUpperCase() + le.kind.slice(1)} lunar eclipse in ${place('', lon).sign}`, 'Moon', lon); }
    le = SearchLunarEclipse(new Date(+d + 10 * 86400000));
  }
  let se = SearchGlobalSolarEclipse(from);
  while (+se.peak.date < +to) {
    const d = se.peak.date; const lon = longitude('Sun', d);
    if (+d >= +from) { eclipses.push(+d); push(d, 'eclipse', `${se.kind[0].toUpperCase() + se.kind.slice(1)} solar eclipse in ${place('', lon).sign}`, 'Sun', lon); }
    se = SearchGlobalSolarEclipse(new Date(+d + 10 * 86400000));
  }
  let q = SearchMoonQuarter(from);
  while (+q.time.date < +to) {
    if ((q.quarter === 0 || q.quarter === 2) && !eclipses.some((e) => Math.abs(e - +q.time.date) < 86400000)) {
      const lon = longitude('Moon', q.time.date);
      push(q.time.date, q.quarter === 0 ? 'new-moon' : 'full-moon', `${q.quarter === 0 ? 'New' : 'Full'} Moon in ${place('', lon).sign}`, 'Moon', lon);
    }
    q = NextMoonQuarter(q);
  }
  const movers: Planet[] = ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
  const DAY = 86400000;
  for (const p of movers) {
    const step = p === 'Sun' || p === 'Mercury' || p === 'Venus' ? DAY * 2 : DAY * 5;
    let t = +from; let lon = longitude(p, from);
    let retro = p !== 'Sun' && speed(p, from) < 0;
    while (t < +to) {
      const t2 = Math.min(t + step, +to);
      const d2 = new Date(t2); const lon2 = longitude(p, d2);
      if (Math.floor(lon / 30) !== Math.floor(lon2 / 30)) {
        const s1 = Math.floor(lon / 30);
        const at = bisect(t, t2, (x) => Math.floor(longitude(p, new Date(x)) / 30) !== s1);
        const l = longitude(p, at);
        push(at, 'ingress', `${p} enters ${place('', l).sign}`, p, l);
      }
      if (p !== 'Sun') {
        const r2 = speed(p, d2) < 0;
        if (r2 !== retro) {
          const at = bisect(t, t2, (x) => speed(p, new Date(x)) < 0 === r2);
          const l = longitude(p, at);
          push(at, r2 ? 'retrograde' : 'direct', `${p} ${r2 ? 'turns retrograde' : 'turns direct'} in ${place('', l).sign}`, p, l);
          retro = r2;
        }
      }
      t = t2; lon = lon2;
    }
  }
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

export const fmtDeg = (p: Placement) => `${p.deg}°${String(p.min).padStart(2, '0')}′`;
