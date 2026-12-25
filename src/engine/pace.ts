import type { Ev, Room, Phase } from './types';
// How long each moment of a scene stays on screen, in seconds. The server times its phases from these,
// so the TV never has to rush.
const LEN: Record<string, number> = {
  vanguard: 1, shield: 1, heal: 1.1, rob: 1.7, offer: 0.8, marks: 2.4, approach: 2.4, hush: 3, open: 2.8, sprung: 1.4, room: 3,
  power: 1.7, bribed: 1.6, monster: 1.9, fights: 0.8, hides: 0.8, sneaks: 0.8, away: 1.8, caught: 1.8, block: 1.1, armor: 0.9, hit: 1.1, death: 1.7,
  gold: 0.9, heart: 1.5, bet: 0.8, scramble: 1.4, did: 0.8, dead: 3.4, attack: 1.3, bandit: 1.3,
};
const NEXT: Record<string, number> = { gold: 0.25, hit: 0.85 }; // These may overlap the moment after them.
export type Step = { ev: Ev; at: number; len: number; i: number };
export function timeline(ev: Ev[]): Step[] { let t = 0.6; return ev.map((e, i) => { const len = LEN[e.k] ?? 0.6, r = { ev: e, at: t, len, i }; t += NEXT[e.k] ?? len; return r; }); }
export const sceneLen = (ev: Ev[], min = 4.5) => Math.max(min, timeline(ev).reduce((m, x) => Math.max(m, x.at + x.len), 0) + 1.2);
// The walk to a door: abilities first, then the real marks, the approach, the dark, the door, the room.
export const opening = (pre: Ev[], door: number, room: Room): Ev[] => [...pre, { k: 'marks' }, { k: 'approach', n: door + 1 }, { k: 'hush' }, { k: 'open' }, { k: 'room', act: room }];
export const VOTE_GAP = 0.9, tallyLen = (votes: number) => 1 + votes * VOTE_GAP + 2.2;
export const SCENES: Phase[] = ['intro', 'tally', 'opening', 'reveal', 'bossIntro', 'bossReveal'];
