import { describe, it, expect } from 'vitest';
import { createGame, addPlayer, play, viewFor, ranking, CFG, SAFE, FACTS, living, type State } from '../src/engine';
import { ALL } from '../src/i18n';
import { runGame } from './sim';
import { handle, type Row, type Store } from '../server/handler';

const inv = (s: State) => {
  for (const p of s.players) { expect(p.hearts).toBeGreaterThanOrEqual(0); expect(p.hearts).toBeLessThanOrEqual(CFG.hearts.max); expect(p.gold).toBeGreaterThanOrEqual(0); expect(p.goal).toBeLessThanOrEqual(CFG.goalCap); if (!p.alive) expect(p.gold).toBe(0); }
  if (living(s).length && s.phase !== 'lobby') expect(s.players.find(p => p.id === s.leader)?.alive ?? ['roles', 'shop'].includes(s.phase)).toBe(true);
};
describe('rules', () => {
  it('finishes 400 bot games of every size with valid state throughout', () => { for (let i = 0; i < 400; i++) { const { s } = runGame(i * 31, 4 + (i % 5), 1 + (i % 3), inv); expect(s.phase).toBe('finale'); expect(ranking(s).length).toBe(4 + (i % 5)); } });
  it('always offers a safe door and a different mark on each', () => { runGame(5, 6, 3, s => s.groups.forEach(g => { expect(g.doors.some(d => SAFE.includes(d.room))).toBe(true); expect(new Set(g.doors.map(d => d.mark)).size).toBe(g.doors.length); })); });
  it('gives true clues that are useless alone and useful together', () => {
    let doors = 0, solved = 0;
    for (let i = 0; i < 120; i++) runGame(i, 4 + (i % 5), 3, s => { if (s.phase === 'clues') for (const g of s.groups) {
      const cs = s.players.filter(p => p.alive && g.players.includes(p.id)).map(p => p.clue!);
      for (const c of cs) { expect(g.doors[c.door].mark).toBe(c.mark); expect(c.about).not.toBe(c.mark); const d = g.doors.find(d => d.mark === c.about); if (d) expect(FACTS[d.room]).toContain(c.fact); }
      g.doors.forEach((d, k) => { doors++; if (cs.some(c => c.door === k) && cs.some(c => c.about === d.mark)) solved++; });
    } });
    expect(solved / doors).toBeGreaterThan(0.75);
  });
  it('never separates the party', () => { for (let i = 0; i < 80; i++) runGame(i, 4 + (i % 5), 3, s => { if (s.phase === 'clues') { expect(s.groups.length).toBe(1); expect(s.groups[0].players.length).toBe(s.players.length); } }); });
  it('takes the path with most votes, and the leader breaks a tie', () => {
    const go = (votes: ('A' | 'B')[]) => { const s = createGame(3); votes.forEach((_, i) => addPlayer(s, 'p' + i, 'P' + i, 'en')); play(s, 'host', { t: 'start' }, 0); while (s.phase !== 'fork') play(s, 'host', { t: 'skip' }, 0); const alive = s.players.filter(p => p.alive); alive.forEach((p, i) => play(s, p.id, { t: 'path', to: votes[i] }, 0)); const lead = s.pathVotes[s.leader!]; play(s, 'host', { t: 'skip' }, 0); return { route: s.route, lead, loc: s.groups[0].loc }; };
    expect(go(['A', 'B', 'B', 'B', 'A'])).toMatchObject({ route: 'B', loc: 'b1' }); expect(go(['A', 'A', 'A', 'B', 'B'])).toMatchObject({ route: 'A', loc: 'a1' }); const t = go(['A', 'B', 'A', 'B']); expect(t.route).toBe(t.lead);
  });
  it('makes the quieter path safer', () => {
    const n = { calm: 0, rich: 0 }, bad = { calm: 0, rich: 0 };
    for (let i = 0; i < 300; i++) runGame(i, 5, 2, s => { if (s.phase === 'clues' && (s.stop === 1 || s.stop === 2)) { const m = s.route === s.calm ? 'calm' : 'rich'; for (const d of s.groups[0].doors) { n[m]++; if (['trap', 'monster', 'trapped'].includes(d.room)) bad[m]++; } } });
    expect(bad.calm / n.calm).toBeLessThan(bad.rich / n.rich - 0.15);
  });
  it('has 1 servant up to 6 players and 2 from 7', () => { for (const [n, k] of [[4, 1], [6, 1], [7, 2], [8, 2]]) expect(runGame(1, n).s.players.filter(p => p.loyalty === 'servant').length).toBe(k); });
  it('only allows repeated characters once all six are taken', () => { const s = createGame(1); addPlayer(s, 'a', 'A', 'en'); addPlayer(s, 'b', 'B', 'en'); play(s, 'a', { t: 'char', char: 'thief' }, 0); expect(() => play(s, 'b', { t: 'char', char: 'thief' }, 0)).toThrow('taken'); });
});
describe('fight or sneak', () => {
  // Sets up one monster room and returns each player's change in gold and hearts.
  const room = (n: number, sneaks: number, slow = false) => {
    const s = createGame(n * 10 + sneaks); s.force = 'monster'; for (let i = 0; i < Math.max(4, n); i++) { addPlayer(s, 'p' + i, 'P' + i, 'en'); s.players[i].char = 'bard'; }
    play(s, 'host', { t: 'start' }, 0); while (s.phase !== 'monster') play(s, 'host', { t: 'skip' }, 0);
    s.players.forEach((p, i) => { if (i >= n) { p.alive = false; p.hearts = 0; p.gold = 0; } });
    const before = s.players.map(p => [p.gold, p.hearts]); for (let i = 0; i < n; i++) if (!slow) play(s, 'p' + i, { t: 'fight', yes: i >= sneaks }, 0); play(s, 'host', { t: 'skip' }, 0);
    expect(s.phase).toBe('reveal'); return s.players.slice(0, n).map((p, i) => ({ gold: p.gold - before[i][0], hearts: p.hearts - before[i][1] }));
  };
  const lost = (r: { hearts: number }[]) => -r.reduce((a, x) => a + x.hearts, 0);
  it('pays everyone when all fight', () => { for (const n of [2, 5, 8]) expect(room(n, 0).every(x => x.gold === 2 && x.hearts === 0)).toBe(true); });
  it('counts a missed choice as fighting', () => { expect(room(5, 0, true).every(x => x.gold === 2 && x.hearts === 0)).toBe(true); });
  it('makes a lone sneak rich and hurts one fighter', () => { for (const n of [2, 5, 8]) { const r = room(n, 1); expect(r[0]).toEqual({ gold: 4, hearts: 0 }); expect(r.slice(1).every(x => x.gold === 0)).toBe(true); expect(lost(r)).toBe(1); } });
  it('catches two or more sneaks', () => { const r = room(5, 2); expect(r.slice(0, 2).every(x => x.gold === 0 && x.hearts === -1)).toBe(true); expect(r.slice(2).every(x => x.gold === 1 && x.hearts === 0)).toBe(true); });
  it('hurts everyone when fewer than half fight', () => { for (const [n, k] of [[2, 2], [5, 3], [5, 5], [8, 5]]) expect(room(n, k).every(x => x.gold === 0 && x.hearts === -1)).toBe(true); });
});
describe('fight powers', () => {
  const kinds = ['knight', 'healer', 'thief', 'scout', 'merchant', 'bard'] as const;
  const set = (use: number[], sneak: number[] = [], hearts = 3) => {
    const s = createGame(77); s.force = 'monster'; kinds.forEach((c, i) => { addPlayer(s, 'p' + i, 'P' + i, 'en'); play(s, 'p' + i, { t: 'char', char: c }, 0); });
    play(s, 'host', { t: 'start' }, 0); while (s.phase !== 'monster') play(s, 'host', { t: 'skip' }, 0); s.players.forEach(p => { p.hearts = hearts; p.gold = 2; p.freeHit = false; p.goal = 0; });
    s.groups[0].pre = []; kinds.forEach((_, i) => play(s, 'p' + i, use.includes(i) ? { t: 'power' } : { t: 'fight', yes: !sneak.includes(i) }, 0)); if (s.phase === 'monster') play(s, 'host', { t: 'skip' }, 0); return s;
  };
  const lost = (s: State, from = 3) => s.players.map(p => from - p.hearts);
  it('lets the knight take one heart for everybody', () => { expect(lost(set([0], [1, 2, 3, 4, 5]))).toEqual([1, 0, 0, 0, 0, 0]); });
  it('heals the two most hurt', () => { const s = set([1], [], 1); expect(lost(s, 1).filter(x => x === -1).length).toBe(2); });
  it('lets the thief leave with gold', () => { const s = set([2], [0, 1, 3, 4, 5]); expect(s.players[2].gold).toBe(4); expect(lost(s)).toEqual([1, 1, 0, 1, 1, 1]); });
  it('lets one scout win a fight that would be lost', () => { const s = set([3], [0, 1, 2, 4, 5]); expect(s.groups[0].beaten).toBe(true); });
  it('lets the merchant pay so nobody is hurt', () => { const s = set([4], [0, 1, 2, 3, 5]); expect(lost(s)).toEqual([0, 0, 0, 0, 0, 0]); expect(s.players[4].gold).toBe(0); });
  it('pays everyone who fights to the war song', () => { const s = set([5]); expect(s.players.every(p => p.gold === 5)).toBe(true); });
  it('works once a floor and is worth glory', () => { const s = set([0]); expect(s.players[0].goal).toBeGreaterThanOrEqual(CFG.power.glory); expect(s.players[0].power).toBe(false); });
});
describe('suspense', () => {
  it('counts the votes, then opens the door, in that order, with 4 doors', () => {
    const s = createGame(9); for (let i = 0; i < 5; i++) play(s, 'host', { t: 'addBot' }, 0); play(s, 'host', { t: 'start' }, 0); while (s.phase !== 'vote') play(s, 'host', { t: 'skip' }, 0); expect(s.groups[0].doors.length).toBe(4);
    const seen: string[] = []; for (let i = 0; i < 9 && seen.at(-1) !== 'reveal'; i++) { play(s, 'host', { t: 'skip' }, 0); seen.push(s.phase as string); if (seen.at(-1) === 'opening') { const v = viewFor(s, 'host', 0); expect(v.groups[0].ev.slice(-5).map(e => e.k)).toEqual(['marks', 'approach', 'hush', 'open', 'room']); expect(v.deadline - v.start).toBeGreaterThan(10000); } }
    expect(seen.filter(x => x !== 'tie' && x !== 'monster')).toEqual(['tally', 'act', 'opening', 'reveal']);
  });
});
describe('shop', () => {
  const start = () => { const s = createGame(4); for (let i = 0; i < 5; i++) { addPlayer(s, 'p' + i, 'P' + i, 'en'); s.players[i].char = 'bard'; } play(s, 'host', { t: 'start' }, 0); play(s, 'host', { t: 'skip' }, 0); return s; };
  const to = (s: State, ph: string) => { for (let i = 0; i < 60 && s.phase !== ph; i++) play(s, 'host', { t: 'skip' }, 0); expect(s.phase).toBe(ph); };
  it('gives everyone gold, then sells what they can afford', () => {
    const s = start(); expect(s.phase).toBe('shop'); expect(s.players.every(p => p.gold === CFG.gold.start)).toBe(true);
    expect(() => play(s, 'p0', { t: 'buy', items: ['sword', 'sack'] }, 0)).toThrow('gold'); expect(() => play(s, 'p0', { t: 'buy', items: ['armor', 'armor'] }, 0)).toThrow('bad');
    play(s, 'p0', { t: 'buy', items: ['armor', 'elixir'] }, 0); play(s, 'p1', { t: 'buy', items: [] }, 0); expect(viewFor(s, 'p1', 0).me!.items).toEqual([]); expect(JSON.stringify(viewFor(s, 'p1', 0))).not.toContain('"bought":["armor"');
    play(s, 'host', { t: 'skip' }, 0); expect(s.phase).toBe('intro'); expect(s.players[0]).toMatchObject({ gold: 0, hearts: 4, items: ['armor'] }); expect(s.players[1].gold).toBe(5);
  });
  it('counts a sealed vote twice, once', () => {
    const s = start(); play(s, 'p0', { t: 'buy', items: ['seal'] }, 0); to(s, 'vote'); play(s, 'p0', { t: 'seal', on: true }, 0); expect(() => play(s, 'p1', { t: 'seal', on: true }, 0)).toThrow('uses');
    [2, 2, 1, 1, 0].forEach((d, i) => play(s, 'p' + i, { t: 'vote', door: d }, 0)); if (s.phase === 'vote') play(s, 'host', { t: 'skip' }, 0); expect(s.groups[0].winner).toBe(2); expect(viewFor(s, 'host', 0).groups[0].seals).toEqual(['p0']); expect(s.players[0].items).toEqual([]);
  });
  it('lets anyone with a lantern look behind one door', () => { const s = start(); play(s, 'p0', { t: 'buy', items: ['lantern'] }, 0); to(s, 'talk'); play(s, 'p0', { t: 'peek', door: 1 }, 0); expect(s.players[0].notes[0].room).toBe(s.groups[0].doors[1].room); expect(() => play(s, 'p0', { t: 'peek', door: 2 }, 0)).toThrow('uses'); });
  it('opens again before each boss, without door items before the last one', () => { const s = start(); play(s, 'host', { t: 'skip' }, 0); to(s, 'camp'); play(s, 'host', { t: 'skip' }, 0); expect(s.phase).toBe('shop'); expect(viewFor(s, 'host', 0).shop.length).toBe(6); play(s, 'host', { t: 'skip' }, 0); expect(s.phase).toBe('bossIntro'); play(s, 'host', { t: 'skip' }, 0); to(s, 'camp'); play(s, 'host', { t: 'skip' }, 0); expect(viewFor(s, 'host', 0).shop).toEqual(['armor', 'sword', 'elixir']); });
  it('lets players rename themselves in the lobby only', () => { const s = createGame(1); addPlayer(s, 'a', 'A', 'en'); addPlayer(s, 'b', 'B', 'en'); play(s, 'a', { t: 'name', name: '  Vasco  ' }, 0); expect(s.players[0].name).toBe('Vasco'); expect(() => play(s, 'b', { t: 'name', name: 'vasco' }, 0)).toThrow('nameTaken'); });
});
describe('secrets', () => {
  it('never puts loyalty, clues, unopened rooms or secret glory in another device’s view', () => {
    let checked = 0;
    for (let i = 0; i < 40; i++) runGame(i * 3, 6, 3, s => {
      if (s.phase === 'finale') return;
      for (const who of ['host', ...s.players.map(p => p.id)]) {
        const v = viewFor(s, who, 0), { me, ...pub } = v, txt = JSON.stringify(pub), mine = s.players.find(p => p.id === who);
        expect(txt).not.toMatch(/loyalty|servant|"clue"|sight|hidden|"notes"|"offers"|"rng"|"items"|"bought"/);
        if (who === 'host') expect(me).toBeNull(); else { expect(me!.id).toBe(who); if (mine!.loyalty === 'hero') { expect(me!.sight).toBeNull(); expect(me!.partners).toEqual([]); expect(me!.hidden).toBe(0); } expect(me!.offers.every(o => o.from === who || o.to === who)).toBe(true); }
        const after = ['tally', 'tie', 'act', 'opening', 'reveal'].includes(s.phase);
        for (const g of pub.groups) { if (!after) expect(g.votes).toBeNull(); if (s.phase === 'opening') { expect(g.room).not.toBe('trapped'); expect(JSON.stringify(g.ev)).not.toContain('trapped'); } else if (g.room && s.phase !== 'reveal') expect([s.phase, g.room]).toEqual(['monster', 'monster']); }
        if (me?.live) expect([s.phase, mine!.char]).toEqual(['vote', 'bard']);
        if (s.phase !== 'reveal' && s.phase !== 'opening') expect(pub.groups.every(g => g.marks === null)).toBe(true); if (s.phase !== 'bossReveal' && pub.boss) expect(pub.boss.choice).toBeNull();
        if (s.phase !== 'scores') expect(txt).not.toContain('glory'); checked++;
      }
    });
    expect(checked).toBeGreaterThan(5000);
  });
});
export function memory(): Store & { rows: Map<string, string> } { const rows = new Map<string, string>(); return { rows, async get(c) { const r = rows.get(c); return r ? JSON.parse(r) as Row : null; }, async insert(r) { if (rows.has(r.code)) return false; rows.set(r.code, JSON.stringify(r)); return true; }, async swap(r, old) { const c = JSON.parse(rows.get(r.code)!) as Row; if (c.v !== old) return false; rows.set(r.code, JSON.stringify(r)); return true; }, async ping() {} }; }
describe('server', () => {
  it('runs a room: create, join together, refresh, start, reject strangers', async () => {
    const db = memory(), h = (await handle(db, { op: 'create' })) as any; const js = (await Promise.all(['Ana', 'Ben', 'Carla', 'Duarte', 'Eva'].map(name => handle(db, { op: 'join', code: h.code, name, lang: 'pt' })))) as any[];
    expect(js.every(j => j.token && j.view.me)).toBe(true); expect(new Set(js.map(j => j.view.me.id)).size).toBe(5);
    expect(await handle(db, { op: 'join', code: h.code, name: 'ana' })).toEqual({ error: 'nameTaken' }); expect(await handle(db, { op: 'sync', code: h.code, token: 'nope' })).toEqual({ error: 'gone' }); expect(await handle(db, { op: 'sync', code: h.code, token: 'constructor' })).toEqual({ error: 'gone' }); expect(await handle(db, { op: 'sync', code: 'ZZZZ', token: h.token })).toEqual({ error: 'noRoom' });
    expect(((await handle(db, { op: 'do', code: h.code, token: js[0].token, intent: { t: 'start' } })) as any).error).toBe('host'); await handle(db, { op: 'do', code: h.code, token: h.token, intent: { t: 'start' } });
    const again = (await handle(db, { op: 'join', code: h.code, token: js[2].token })) as any; expect(again.view.me.id).toBe(js[2].view.me.id); expect(again.view.phase).toBe('roles');
    const bad = (await handle(db, { op: 'do', code: h.code, token: js[1].token, intent: { t: 'path' } as any })) as any; expect(bad.error).toBeTruthy(); expect(bad.view.phase).toBe('roles');
  });
});
describe('texts', () => { it('has every line in four languages with the same blanks', () => { for (const [k, v] of Object.entries(ALL)) { expect(v.length, k).toBe(4); const b = v.map(x => (x.match(/\{\w+\}/g) ?? []).sort().join()); expect(new Set(b).size, k).toBe(1); } }); });

