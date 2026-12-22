// Runs the game function locally with an in-memory database, for tests and offline work.
import { createServer } from 'node:http';
import { handle, type Row, type Store } from '../server/handler';
const rows = new Map<string, string>();
const db: Store = { async get(c) { const r = rows.get(c); return r ? (JSON.parse(r) as Row) : null; }, async insert(r) { if (rows.has(r.code)) return false; rows.set(r.code, JSON.stringify(r)); return true; }, async swap(r, old) { if ((JSON.parse(rows.get(r.code)!) as Row).v !== old) return false; rows.set(r.code, JSON.stringify(r)); return true; }, async ping() {} };
createServer((q, s) => { const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'application/json' }; if (q.method === 'OPTIONS') { s.writeHead(200, h).end(); return; } let b = ''; q.on('data', d => (b += d)); q.on('end', async () => { try { const r = await handle(db, JSON.parse(b)); s.writeHead(200, h).end(JSON.stringify(r)); } catch (e) { console.error(e); s.writeHead(500, h).end('{"error":"net"}'); } }); }).listen(8787, () => console.log('game function on :8787'));
