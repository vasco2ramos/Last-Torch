import type { Ev } from '../engine/types';
import type { View } from '../engine/view';
import { CFG } from '../engine/config';
import { timeline, sceneLen, tallyLen, SCENES, VOTE_GAP, type Step } from '../engine/pace';
export { timeline, type Step };
// Seconds into the phase, stretched so animations keep pace when timers run at another speed.
export function secs(v: View, now: number) {
  const t = v.paused !== null ? v.deadline - v.paused : now;
  if (!SCENES.includes(v.phase)) return Math.max(0, (t - v.start) / 1000);
  const len = v.phase === 'intro' ? 8 : v.phase === 'bossIntro' ? 7 : v.phase === 'tally' ? tallyLen(Object.keys(v.groups[0].votes!).length) : sceneLen(v.phase === 'bossReveal' ? v.boss!.ev : v.groups[0].ev, v.phase === 'opening' ? 0 : undefined);
  return Math.max(0, Math.min(1, (t - v.start) / Math.max(1, v.deadline - v.start))) * len;
}
export const left = (v: View, now: number) => Math.max(0, v.paused !== null ? v.paused : v.deadline - now) / 1000;
export function steps(v: View): Step[] {
  if (v.phase === 'opening' || v.phase === 'reveal') return timeline(v.groups[0].ev);
  if (v.phase === 'bossReveal' && v.boss) return timeline(v.boss.ev);
  return [];
}
// The server already knows the outcome. The TV and phones count hearts and gold as the scene plays.
export function shown(v: View, now: number): Record<string, { hearts: number; gold: number; alive: boolean }> {
  const r = Object.fromEntries(v.players.map(p => [p.id, { hearts: p.hearts, gold: p.gold, alive: p.alive }])), t = secs(v, now);
  for (const { ev: e, at, len } of steps(v).reverse()) if (t < at + len * 0.4) {
    const a = r[e.who ?? ''], n = e.n ?? 1;
    if (e.k === 'hit') a.hearts += n; if (e.k === 'heart') a.hearts--; if (e.k === 'gold') a.gold -= n;
    if (e.k === 'heal') r[e.to!].hearts--; if (e.k === 'rob' && e.ok) { r[e.by!].gold -= n; r[e.to!].gold += n; }
    if (e.k === 'power' && e.act === 'merchant') r[e.by!].gold += CFG.power.bribe;
    if (e.k === 'death') { a.alive = true; a.gold += n; } if (e.k === 'did') a.gold += e.act === 'strong' ? 2 : e.act === 'loot' ? -2 : 0;
  }
  return r;
}
// The vote count, one hero at a time. `end` is when the winner lights up.
export function tally(v: View) {
  const votes = v.groups[0]?.votes ?? {}, list = v.players.filter(p => votes[p.id] !== undefined).map((p, i) => ({ who: p.id, door: votes[p.id], at: 1 + i * VOTE_GAP }));
  return { list, end: 1 + list.length * VOTE_GAP + 0.3 };
}
