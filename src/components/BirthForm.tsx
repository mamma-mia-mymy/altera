import { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import type { BirthData } from '../lib/astro.ts';
import { natalChart } from '../lib/astro.ts';
import { findCity } from '../content/cities.ts';
import { Button, Field, List, Row } from './ui.tsx';

export function BirthForm({ value, onSave, cta = 'Save' }: { value?: BirthData; onSave: (b: BirthData) => void; cta?: string }) {
  const [date, setDate] = useState(value?.date ?? ''), [time, setTime] = useState(value?.time ?? ''), [q, setQ] = useState(value?.place ?? ''), [loc, setLoc] = useState(value ? { lat: String(value.lat), lng: String(value.lng), tz: value.tz } : null), [hand, setHand] = useState(false); const hits = useMemo(() => (loc ? [] : findCity(q)), [q, loc]);
  const b = useMemo((): BirthData | null => { if (!date || !time || !loc) return null; const lat = parseFloat(loc.lat), lng = parseFloat(loc.lng); if (!(Math.abs(lat) < 66 && Math.abs(lng) <= 180)) return null; try { new Intl.DateTimeFormat('en', { timeZone: loc.tz }); } catch { return null; } return { date, time, place: q.trim(), lat, lng, tz: loc.tz }; }, [date, time, q, loc]);
  const c = useMemo(() => { try { return b && natalChart(b); } catch { return null; } }, [b]); const sun = c?.planets.find((p) => p.body === 'Sun'), moon = c?.planets.find((p) => p.body === 'Moon');
  return <><List className="!mt-5"><Field label="Date"><input type="date" aria-label="Birth date" min="1900-01-01" max="2099-12-31" value={date} onChange={(e) => setDate(e.target.value)} /></Field><Field label="Time"><input type="time" aria-label="Birth time" value={time} onChange={(e) => setTime(e.target.value)} /></Field><Field label="Place"><input aria-label="Birth place" placeholder="City" autoComplete="off" value={q} onChange={(e) => { setQ(e.target.value); if (!hand) setLoc(null); }} /></Field>{hits.map((h) => <Row key={h.name} icon={MapPin} title={h.name} chevron={false} onClick={() => { setQ(h.name); setLoc({ lat: String(h.lat), lng: String(h.lng), tz: h.tz }); }} />)}
    {hand && <><Field label="Latitude"><input inputMode="text" aria-label="Latitude" placeholder="51.51" value={loc?.lat ?? ''} onChange={(e) => setLoc({ lat: e.target.value, lng: loc?.lng ?? '', tz: loc?.tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone })} /></Field><Field label="Longitude"><input inputMode="text" aria-label="Longitude" placeholder="-0.13" value={loc?.lng ?? ''} onChange={(e) => setLoc({ lng: e.target.value, lat: loc?.lat ?? '', tz: loc?.tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone })} /></Field><Field label="Time zone"><input aria-label="Time zone" placeholder="Europe/London" value={loc?.tz ?? ''} onChange={(e) => setLoc({ tz: e.target.value, lat: loc?.lat ?? '', lng: loc?.lng ?? '' })} /></Field></>}</List>
    {!hand && !loc && q.trim().length > 2 && !hits.length && <p className="t-sub gutter mt-3 px-9 text-ink2">That place isn’t on the list. <button className="font-semibold text-tint" onClick={() => { setHand(true); setLoc({ lat: '', lng: '', tz: Intl.DateTimeFormat().resolvedOptions().timeZone }); }}>Enter its coordinates</button></p>}
    {c && sun && moon && <p className="t-read gutter rise mt-5 text-center">{sun.sign} Sun, {moon.sign} Moon, {c.asc.sign} rising</p>}
    <div className="gutter mt-5"><Button wide disabled={!b || !c} onClick={() => b && onSave(b)}>{cta}</Button></div></>;
}
