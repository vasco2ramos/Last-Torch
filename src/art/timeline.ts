import type { Ev } from '../engine/types';
import type { View } from '../engine/view';
import { CFG } from '../engine/config';
const LEN: Record<string, number> = { vanguard: 0.9, shield: 0.8, heal: 0.9, rob: 1.3, offer: 0.6, bard: 0.6, open: 2, monster: 1.4, fights: 0.55, hides: 0.55, sneaks: 0.55, away: 1.1, caught: 1.1, block: 0.8, armor: 0.6, hit: 0.75, death: 1.1, gold: 0.35, heart: 0.9, bet: 0.7, scramble: 1.1, did: 0.5, dead: 2.4, attack: 0.9, bandit: 0.9 };
export type Step = { ev: Ev; at: number; len: number; i: number };
export function timeline(ev: Ev[], max: number, skipTo = false): Step[] {
  let t = 0.3; const s = ev.map((e, i) => { const len = LEN[e.k] ?? 0.5, r = { ev: e, at: t, len, i }; t += len; return r; });
  void skipTo; const k = t > max ? max / t : 1; s.forEach(x => { x.at *= k; x.len *= k; }); return s;
}
// Seconds into the phase, stretched so animations keep pace when timers run at another speed.
export function secs(v: View, now: number) {
  const t = v.paused !== null ? v.deadline - v.paused : now, fixed = ['intro', 'reveal', 'bossIntro', 'bossReveal'].includes(v.phase);
  if (!fixed) return Math.max(0, (t - v.start) / 1000);
  return Math.max(0, Math.min(1, (t - v.start) / Math.max(1, v.deadline - v.start))) * CFG.time[v.phase][0];
}
export const left = (v: View, now: number) => Math.max(0, v.paused !== null ? v.paused : v.deadline - now) / 1000;
export function steps(v: View): Step[] {
  if (v.phase === 'reveal') return v.groups.flatMap(g => timeline(g.ev, 11.6));
  if (v.phase === 'bossReveal' && v.boss) return timeline(v.boss.ev, 8.6);
  return [];
}
// The server already knows the outcome. The TV and phones count hearts and gold as the scene plays.
export function shown(v: View, now: number): Record<string, { hearts: number; gold: number; alive: boolean }> {
  const r = Object.fromEntries(v.players.map(p => [p.id, { hearts: p.hearts, gold: p.gold, alive: p.alive }])), t = secs(v, now);
  const list = v.phase === 'monster' ? v.groups.flatMap(g => g.ev).map(ev => ({ ev, at: 1e9, len: 0 })) : steps(v);
  for (const { ev: e, at, len } of [...list].reverse()) if (t < at + len * 0.4) {
    const a = r[e.who ?? ''], n = e.n ?? 1;
    if (e.k === 'hit') a.hearts += n; if (e.k === 'heart') a.hearts--; if (e.k === 'gold') a.gold -= n;
    if (e.k === 'heal') r[e.to!].hearts--; if (e.k === 'rob' && e.ok) { r[e.by!].gold -= n; r[e.to!].gold += n; }
    if (e.k === 'death') { a.alive = true; a.gold += n; } if (e.k === 'did') a.gold += e.act === 'strong' ? 2 : e.act === 'loot' ? -2 : 0;
  }
  return r;
}
