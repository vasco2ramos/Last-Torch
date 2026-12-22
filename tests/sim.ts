import { createGame, play, tick, ranking } from '../src/engine';
import type { State } from '../src/engine';
export function runGame(seed: number, n: number, floors?: number, each?: (s: State) => void) {
  const s = createGame(seed); let now = 0;
  for (let i = 0; i < n; i++) play(s, 'host', { t: 'addBot' }, now);
  if (floors) play(s, 'host', { t: 'floors', n: floors }, now);
  play(s, 'host', { t: 'start' }, now);
  let g = 0; while (s.phase !== 'finale') { now = Math.max(now, s.deadline); tick(s, now); each?.(s); if (g++ > 400) throw new Error('stuck ' + s.phase); }
  return { s, now };
}
if (process.argv[1]?.endsWith('sim.ts')) for (const f of [1, 2, 3]) for (const n of [4, 5, 6, 8]) {
  const N = 1500, c: any = {}; let kill = 0, svWin = 0, svN = 0, spread = 0, len = 0, deaths = 0, bossK = 0, bossN = 0, leadWin = 0, wipe = 0;
  for (let i = 0; i < N; i++) {
    let seen = new Set<string>();
    const { s, now } = runGame(i * 7919 + n, n, f, s => { if (s.phase === 'bossReveal' && s.boss!.kind !== 'dragon' && (s.boss!.dead || s.boss!.round === 3)) { const k = s.floor + ''; if (!seen.has(k)) { seen.add(k); bossN++; if (s.boss!.dead) bossK++; } } if (s.wiped) seen.add('w'); });
    if (seen.has('w')) wipe++;
    if (s.dragonDead) kill++; const r = ranking(s); if (r[0].loyalty === 'servant') svWin++; svN += s.players.filter(p => p.loyalty === 'servant').length / n;
    spread += (r[0].glory + r[0].hidden) - (r[1].glory + r[1].hidden); len += now / 60000; deaths += s.players.reduce((a, p) => a + p.stats.deaths, 0);
    for (const p of s.players) { const k = (c[p.char!] ??= { g: 0, n: 0, w: 0 }); k.g += p.glory + p.hidden; k.n++; if (r[0] === p) k.w++; }
  }
  const pc = (x: number) => (100 * x).toFixed(0) + '%';
  console.log(`F${f} N${n} dragon dead ${pc(kill / N)} floorboss ${bossN ? pc(bossK / bossN) : '-'} servant wins ${pc(svWin / N)} (fair ${pc(svN / N)}) gap ${(spread / N).toFixed(1)} deaths ${(deaths / N).toFixed(1)} wipe ${pc(wipe / N)} max ${(len / N).toFixed(0)}min | ` + Object.entries(c).map(([k, v]: any) => `${k} ${(v.g / v.n).toFixed(1)} w${pc(v.w / v.n)}`).join(' '));
}
