import { handle, type Row, type Store } from './handler';
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;
declare const Deno: { env: { get(k: string): string | undefined }; serve(h: (r: Request) => Promise<Response>): void };
const URL_ = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const H = { apikey: KEY, authorization: `Bearer ${KEY}`, 'content-type': 'application/json' }, T = `${URL_}/rest/v1/games`;
const store: Store = {
  async get(code) { const r = await fetch(`${T}?code=eq.${code}&select=code,v,state,tokens`, { headers: H }); if (!r.ok) throw new Error(await r.text()); return ((await r.json()) as Row[])[0] ?? null; },
  async insert(row) {
    await fetch(`${T}?updated_at=lt.${new Date(Date.now() - 864e5).toISOString()}`, { method: 'DELETE', headers: H });
    const r = await fetch(T, { method: 'POST', headers: H, body: JSON.stringify(row) }); if (r.status !== 409 && !r.ok) throw new Error(await r.text()); return r.ok;
  },
  async swap(row, old) { const r = await fetch(`${T}?code=eq.${row.code}&v=eq.${old}&select=v`, { method: 'PATCH', headers: { ...H, prefer: 'return=representation' }, body: JSON.stringify({ v: row.v, state: row.state, tokens: row.tokens, updated_at: new Date().toISOString() }) }); if (!r.ok) throw new Error(await r.text()); return ((await r.json()) as unknown[]).length === 1; },
  // Only a version number is broadcast. Each device then asks for its own view.
  // It goes out after the answer, so nobody waits for it.
  ping(code, v) { const sent = fetch(`${URL_}/realtime/v1/api/broadcast`, { method: 'POST', headers: H, body: JSON.stringify({ messages: [{ topic: `room:${code}`, event: 'v', payload: { v }, private: false }] }) }).then(() => {}, () => {}); if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(sent); else return sent; },
};
const C = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type,apikey,authorization', 'access-control-allow-methods': 'POST,OPTIONS', 'content-type': 'application/json', 'cache-control': 'no-store' };
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: C });
  try { const t = await req.text(); if (t.length > 4000) return new Response('{"error":"bad"}', { status: 413, headers: C }); return new Response(JSON.stringify(await handle(store, JSON.parse(t))), { headers: C }); }
  catch (e) { console.error(e); return new Response('{"error":"net"}', { status: 500, headers: C }); }
});
