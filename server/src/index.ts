import Anthropic from '@anthropic-ai/sdk';
import { chat, LINES, SCENE } from './prompts.ts';

interface Env {
  ANTHROPIC_API_KEY: string; PASSPHRASE: string; ALLOWED_ORIGIN: string;
  LIMIT?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  AI?: { run(model: string, input: object, options?: object): Promise<Response> };
}
class Problem extends Error { status: number; constructor(message: string, status = 400) { super(message); this.status = status; } }

const MODEL = 'claude-opus-5-6';
const SPEAKERS: Record<string, string> = { af_heart: 'luna', bf_emma: 'athena', af_bella: 'asteria', am_michael: 'orion', jack: 'orpheus', luca: 'zeus' };
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
const number = (v: unknown, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number(v) || lo)));
const facts = (v: unknown) => JSON.stringify(v ?? {}).slice(0, 6000).replaceAll('<', '‹');

async function same(a: string, b: string) { // compares hashes, so timing says nothing about the passphrase
  const h = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([h(a), h(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d === 0;
}

interface Ask { system: string; messages: { role: 'user' | 'assistant'; content: string }[]; max: number; effort: 'low' | 'medium'; schema?: Record<string, unknown> }
async function ask(env: Env, o: Ask): Promise<string> {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 80_000 });
  const stream = client.beta.messages.stream({
    model: MODEL, max_tokens: o.max, system: o.system, messages: o.messages,
    output_config: { effort: o.effort, ...(o.schema ? { format: { type: 'json_schema' as const, schema: o.schema } } : {}) },
    // If a safety check declines a request, the API retries it once on another Claude model.
    betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
  });
  const r = await stream.finalMessage(); const stop = r.stop_reason as string;
  if (stop === 'refusal') throw new Problem('That one can’t be written. Try asking in a different way.', 422);
  if (stop === 'schema_enforcement_failed' || stop === 'max_tokens') throw new Problem('The answer came back incomplete. Try again.', 502);
  return r.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
}
const object = (properties: Record<string, unknown>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const words = { type: 'string' }; const list = { type: 'array', items: words };

const routes: Record<string, (b: any, env: Env) => Promise<unknown>> = {
  '/ping': async () => ({ ok: true }),
  '/scene': async (b, env) => {
    const minutes = number(b.minutes, 2, 12); const count = Math.max(4, Math.round(minutes * 1.6));
    const out = JSON.parse(await ask(env, { system: SCENE, max: 16000, effort: 'medium', schema: object({ title: words, passages: list, step: words }), messages: [{ role: 'user', content: `<context>${facts(b.context)}</context>\n<request>\nTheme: ${text(b.category, 60)}\nMood: ${text(b.mood, 30)}\nDetail: ${b.intensity === 'deep' ? 'slow and very sensory' : 'light and easy'}\nThey asked for: ${text(b.wish, 600).replaceAll('<', '‹') || 'a surprise'}\nTitles already used: ${(Array.isArray(b.recent) ? b.recent : []).slice(0, 12).map((t: unknown) => text(t, 80)).join('; ')}\n</request>\nWrite ${count} passages, about ${minutes * 115} words in total. The title is two to five words.` }] }));
    return { title: text(out.title, 80), passages: out.passages.map((p: string) => p.trim()).filter(Boolean).slice(0, 24), step: text(out.step, 240) };
  },
  '/affirmations': async (b, env) => {
    const count = number(b.count, 3, 20);
    const out = JSON.parse(await ask(env, { system: LINES, max: 8000, effort: 'low', schema: object({ lines: list }), messages: [{ role: 'user', content: `<context>${facts(b.context)}</context>\n<request>\nTheme: ${text(b.cat, 60)}\nStyle: ${text(b.style, 30)}\nChallenge: ${text(b.challenge, 400).replaceAll('<', '‹') || 'none given'}\n</request>\nWrite ${count} lines.` }] }));
    return { lines: out.lines.map((l: string) => l.trim()).filter((l: string) => l && !/^i am\b/i.test(l)).slice(0, count) };
  },
  '/chat': async (b, env) => {
    const turns = (Array.isArray(b.messages) ? b.messages : []).slice(-16).map((m: any) => ({ role: m?.from === 'me' ? ('user' as const) : ('assistant' as const), content: text(m?.text, 2000).trim() })).filter((m: { content: string }) => m.content);
    while (turns.length && turns[0].role !== 'user') turns.shift();
    if (!turns.length || turns.at(-1)!.role !== 'user') throw new Problem('There’s no message to answer.');
    const reply = await ask(env, { system: `${chat(text(b.companion, 20) || 'Posy', text(b.name, 40))}\n\n<context>${facts(b.context)}</context>`, max: 4000, effort: 'low', messages: turns });
    if (!reply) throw new Problem('No reply came back. Try again.', 502); return { text: reply };
  },
};

async function voice(b: any, env: Env) {
  if (!env.AI) throw new Problem('The online voice isn’t set up on your service.', 501);
  const say = text(b.text, 1800).trim(); if (!say) throw new Problem('There’s nothing to read.');
  const r = await env.AI.run('@cf/deepgram/aura-1', { text: say, speaker: SPEAKERS[b.voice] ?? 'luna', encoding: 'mp3' }, { returnRawResponse: true });
  if (!r.ok) throw new Problem('The online voice had a problem. Try the voice on your phone.', 502);
  return new Response(r.body, { headers: { 'content-type': 'audio/mpeg' } });
}

function explain(e: unknown): Problem {
  if (e instanceof Problem) return e;
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return new Problem('Your service’s Anthropic key isn’t working. Check the ANTHROPIC_API_KEY secret.', 502);
  if (e instanceof Anthropic.RateLimitError) return new Problem('The AI is busy right now. Try again in a minute.', 429);
  if (e instanceof Anthropic.BadRequestError) { console.error('bad request', e.requestID, e.message); return new Problem(/credit balance/i.test(e.message) ? 'Your Anthropic account is out of credit.' : 'The AI couldn’t use that request.', 502); }
  if (e instanceof Anthropic.APIConnectionError) return new Problem('The AI couldn’t be reached. Try again.', 502);
  if (e instanceof Anthropic.APIError) { console.error('api', e.status, e.requestID); return new Problem('The AI had a problem. Try again shortly.', 502); }
  console.error(e instanceof Error ? e.name : 'unknown'); return new Problem('Something went wrong on your service.', 500);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = req.headers.get('origin') ?? ''; const allowed = origin === env.ALLOWED_ORIGIN;
    const head = { ...(allowed ? { 'access-control-allow-origin': origin } : {}), vary: 'origin', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
    const json = (d: unknown, status = 200) => Response.json(d, { status, headers: head });
    if (req.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers: { ...head, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '86400' } });
    try {
      if (!allowed) throw new Problem('This service only answers its own app.', 403);
      if (req.method !== 'POST') throw new Problem('Not found.', 404);
      if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') ?? 'x' })).success) throw new Problem('That’s a lot of requests. Wait a minute and try again.', 429);
      if (!env.PASSPHRASE || env.PASSPHRASE.length < 12) throw new Problem('Your service needs a PASSPHRASE of at least 12 characters.', 500);
      if (!(await same(req.headers.get('authorization') ?? '', `Bearer ${env.PASSPHRASE}`))) throw new Problem('The passphrase doesn’t match the one on your service.', 401);
      const raw = await req.text(); if (raw.length > 60_000) throw new Problem('That’s too long.', 413);
      let body: unknown; try { body = JSON.parse(raw); } catch { throw new Problem('That request couldn’t be read.'); }
      const path = new URL(req.url).pathname;
      if (path === '/voice') { const r = await voice(body, env); for (const [k, v] of Object.entries(head)) r.headers.set(k, v); return r; }
      const run = Object.hasOwn(routes, path) ? routes[path] : null; if (!run) throw new Problem('Not found.', 404);
      return json(await run(body, env));
    } catch (e) { const p = explain(e); return json({ error: p.message }, p.status); }
  },
};
