import { createGame, addPlayer, play, tick, viewFor, Rule, LANG_IDS, type State, type Intent, type Lang } from '../src/engine';
export type Row = { code: string; v: number; state: State; tokens: Record<string, string> };
export type Store = { get(code: string): Promise<Row | null>; insert(r: Row): Promise<boolean>; swap(r: Row, oldV: number): Promise<boolean>; ping(code: string, v: number): void | Promise<void> };
export type Req = { op: 'create' | 'join' | 'sync' | 'do'; code?: string; token?: string; name?: string; lang?: Lang; intent?: Intent; v?: number };
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
const lang = (l: unknown): Lang => (LANG_IDS.includes(l as Lang) ? (l as Lang) : 'en');
const rand = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;

export async function handle(db: Store, q: Req, clock = Date.now): Promise<Record<string, unknown>> {
  if (q.op === 'create') {
    for (let i = 0; i < 8; i++) {
      const code = Array.from({ length: 4 }, () => LETTERS[rand(LETTERS.length)]).join(''), token = crypto.randomUUID();
      const s = createGame(crypto.getRandomValues(new Int32Array(1))[0], lang(q.lang));
      if (await db.insert({ code, v: s.v, state: s, tokens: { [token]: 'host' } })) return { code, token, view: viewFor(s, 'host', clock()) };
    }
    return { error: 'net' };
  }
  const code = String(q.code ?? '').toUpperCase(); if (!/^[A-Z]{4}$/.test(code)) return { error: 'noRoom' };
  for (let tries = 0; tries < 12; tries++) {
    const row = await db.get(code); if (!row) return { error: 'noRoom' };
    const s = row.state, old = row.v, now = clock(); let who = Object.hasOwn(row.tokens, String(q.token)) ? row.tokens[String(q.token)] : null, token = q.token, changed = tick(s, now), error: string | null = null;
    if (q.op === 'join') {
      if (!who) { const before = structuredClone(s); try { const id = 'p' + s.seq++; addPlayer(s, id, String(q.name ?? ''), lang(q.lang)); token = crypto.randomUUID(); row.tokens[token] = id; who = id; changed = true; } catch (e) { if (!(e instanceof Rule)) throw e; row.state = before; return { error: e.message }; } }
    } else {
      if (!who || (who !== 'host' && !s.players.some(p => p.id === who))) return { error: 'gone' };
      if (q.op === 'do') {
        const before = structuredClone(s); try { if (!q.intent || typeof q.intent !== 'object') throw new Rule('bad'); play(s, who, q.intent, now); changed = true; } catch (e) { if (!(e instanceof Rule) && !(e instanceof TypeError)) throw e; error = e instanceof Rule ? e.message : 'bad'; Object.assign(s, before); }
      }
    }
    if (changed) { s.v = old + 1; row.v = s.v; if (!(await db.swap(row, old))) { await new Promise(r => setTimeout(r, 15 + rand(60))); continue; } void db.ping(code, s.v); }
    else if (q.op === 'sync' && q.v === old) return { same: true, now: clock() }; // Nothing new since this device last asked.
    return { ...(q.op === 'join' ? { token } : {}), ...(error ? { error } : {}), view: viewFor(s, who!, clock()) };
  }
  return { error: 'net' };
}
