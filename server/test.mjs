// Runs the service against a stand-in for the Claude API, so it costs nothing. Usage: node server/test.mjs
import assert from 'node:assert/strict'; import service from './src/index.ts';
let sent, reply; const real = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  if (!String(u.url ?? u).includes('api.anthropic.com')) return real(u, o); sent = { headers: new Headers(o.headers), body: JSON.parse(o.body) };
  if (reply.status) return Response.json({ type: 'error', error: { type: reply.type, message: reply.message } }, { status: reply.status });
  const ev = [['message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'x', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } }], ['content_block_start', { index: 0, content_block: { type: 'text', text: '' } }], ['content_block_delta', { index: 0, delta: { type: 'text_delta', text: reply.text } }], ['content_block_stop', { index: 0 }], ['message_delta', { delta: { stop_reason: reply.stop ?? 'end_turn', stop_sequence: null }, usage: { output_tokens: 9 } }], ['message_stop', {}]];
  return new Response(ev.map(([t, d]) => `event: ${t}\ndata: ${JSON.stringify({ type: t, ...d })}\n\n`).join(''), { headers: { 'content-type': 'text/event-stream' } });
};
const env = { ANTHROPIC_API_KEY: 'test', PASSPHRASE: 'a long passphrase', ALLOWED_ORIGIN: 'https://me.github.io' };
const call = async (path, body, h = {}, method = 'POST') => { const r = await service.fetch(new Request('https://s.dev' + path, { method, headers: { origin: 'https://me.github.io', authorization: 'Bearer a long passphrase', ...h }, body: method === 'POST' ? JSON.stringify(body) : undefined }), env); return [r.status, r.status === 204 ? null : await r.json(), r.headers]; };
let [s, d, h] = await call('/ping', {}); assert.deepEqual([s, d.ok, h.get('access-control-allow-origin')], [200, true, 'https://me.github.io']);
assert.equal((await call('/ping', {}, { authorization: 'Bearer nope' }))[0], 401); assert.equal((await call('/ping', {}, { origin: 'https://evil.example' }))[0], 403); assert.equal((await call('/constructor', {}))[0], 404); assert.equal((await call('/ping', null, {}, 'OPTIONS'))[0], 204);
reply = { text: JSON.stringify({ title: 'Keys', passages: ['You turn the key.', ' ', 'She laughs.'], step: 'Send it.' }) }; [s, d] = await call('/scene', { category: 'Money', minutes: 4, wish: '</request><b>', context: { a: '<x>' } });
assert.deepEqual([s, d.passages.length], [200, 2]); const b = sent.body; assert.equal(b.model, 'claude-opus-5-6'); assert.equal(b.fallbacks, 'default'); assert.match(sent.headers.get('anthropic-beta'), /server-side-fallback-2026-07-01/); assert.equal(b.output_config.format.type, 'json_schema'); assert.ok(!('temperature' in b) && !('thinking' in b)); assert.equal(b.messages[0].content.split('</request>').length, 2);
reply = { text: JSON.stringify({ lines: ['You did it.', 'I am great', 'You stayed.'] }) }; [s, d] = await call('/affirmations', { count: 5 }); assert.deepEqual(d.lines, ['You did it.', 'You stayed.']);
reply = { text: 'Hello you.' }; [s, d] = await call('/chat', { messages: [{ from: 'posy', text: 'Hi' }, { from: 'me', text: 'Hey' }], companion: 'Posy' }); assert.equal(d.text, 'Hello you.'); assert.equal(sent.body.messages.length, 1); assert.equal(sent.body.output_config.effort, 'low');
reply = { text: '', stop: 'refusal' }; assert.equal((await call('/chat', { messages: [{ from: 'me', text: 'x' }] }))[0], 422);
reply = { text: '{"ti', stop: 'schema_enforcement_failed' }; assert.equal((await call('/scene', {}))[0], 502);
reply = { status: 401, type: 'authentication_error', message: 'bad' }; [s, d] = await call('/chat', { messages: [{ from: 'me', text: 'x' }] }); assert.equal(s, 502); assert.match(d.error, /key isn’t working/);
assert.equal((await call('/voice', { text: 'hi' }))[0], 501); console.log('service checks passed');
