import type { State, Room, Mark, Char, Group, Ev, Lang, Theme, Phase, Path, Clue, Note, Offer, Claim, BossAct, BossKind, Loyalty } from './types';
import { P, waiting, groupOf, spoilsPot, needed, ranking, isBot } from './core';

export type PubPlayer = { id: string; name: string; char: Char | null; bot: boolean; away: boolean; hearts: number; gold: number; alive: boolean; done: boolean; glory?: number; gain?: number; hidden?: number; loyalty?: Loyalty; stats?: State['players'][0]['stats']; banked?: number };
export type PubGroup = { id: 'A' | 'B'; loc: string; players: string[]; doors: number; winner: number | null; tied: number[]; vanguard: string | null; votes: Record<string, number> | null; room: Room | null; marks: Mark[] | null; chose: number; need: number; ev: Ev[]; beaten?: boolean };
export type Me = {
  id: string; loyalty: Loyalty | null; partners: string[]; glory: number; hidden: number; uses: number; goal: number; freeHit: boolean; clue: Clue | null; sight: { group: 'A' | 'B'; doors: Room[] }[] | null;
  notes: Note[]; offers: Offer[]; vote: number | null; target: string | null; guess: Room | null; bet: string | null; vanguard: string | null; fight: boolean | null;
  boss: BossAct | null; bank: { hearts: number; bank: number } | null; ready: boolean; said: number; lang: Lang;
};
export type View = {
  v: number; now: number; phase: Phase; start: number; deadline: number; paused: number | null; lang: Lang; floors: number; floor: number; stop: number; themes: Theme[]; leader: string | null;
  players: PubPlayer[]; groups: PubGroup[]; fork: { calm: Path; route: Path | null; tally: [number, number] | null; mine: Path | null } | null; claims: Claim[]; hist: { floor: number; stop: number; route: Path | null; rooms: Room[] }[]; heartsLost: number;
  boss: { kind: BossKind; hp: number; max: number; extra: number; round: number; ev: Ev[]; dead: boolean; choice: Record<string, BossAct> | null; reward: boolean } | null;
  camp: 'hearts' | 'gold' | null; pot: number; spoils: Record<string, number> | null; dragonDead: boolean | null; wiped: boolean; order: string[] | null; me: Me | null; hasBots: boolean;
};

// The only way state leaves the server. `viewer` is 'host' or a player id.
export function viewFor(s: State, viewer: string, now: number): View {
  const wait = waiting(s), fin = s.phase === 'finale', scores = s.phase === 'scores' || fin, me = viewer === 'host' ? undefined : P(s, viewer);
  const grp = (g: Group): PubGroup => {
    const shown = s.phase === 'reveal', monster = s.phase === 'monster' && g.winner !== null && g.doors[g.winner].room === 'monster';
    return {
      id: g.id, loc: g.loc, players: g.players, doors: g.doors.length, winner: g.winner, tied: s.phase === 'tie' ? g.tied : [], vanguard: g.vanguard ?? (s.phase === 'act' && s.vanguardPick && g.players.includes(s.vanguardPick) ? s.vanguardPick : null),
      votes: shown ? g.votes : null, room: shown ? g.doors[g.winner!].room : monster ? 'monster' : null,
      marks: shown ? g.doors.map(d => d.mark) : null,
      chose: Object.keys(g.fights).length, need: needed(g.players.filter(id => P(s, id).alive).length),
      ev: shown ? g.ev : s.phase === 'monster' ? g.ev.filter(e => e.k !== 'bard') : [], beaten: shown ? g.beaten : undefined,
    };
  };
  const mg = me && groupOf(s, me.id), doorsUp = ['clues', 'talk', 'vote', 'tie', 'act'].includes(s.phase);
  return {
    v: s.v, now, phase: s.phase, start: s.start, deadline: s.deadline, paused: s.pausedLeft, lang: me ? me.lang : s.hostLang, floors: s.floors, floor: s.floor, stop: s.stop, themes: s.themes, leader: s.leader,
    players: s.players.map(p => ({
      id: p.id, name: p.name, char: p.char, bot: p.bot, away: p.away, hearts: p.hearts, gold: p.gold, alive: p.alive, done: isBot(p) || !wait.includes(p.id),
      ...(scores ? { glory: p.glory, gain: p.glory - (s.before[p.id] ?? 0) } : {}),
      ...(fin ? { hidden: p.hidden, loyalty: p.loyalty, stats: p.stats, banked: p.banked } : {}),
    })),
    groups: s.groups.map(grp), fork: s.phase === 'fork' || (s.phase === 'clues' && s.stop === 1) ? { calm: s.calm, route: s.phase === 'fork' ? null : s.route, tally: s.phase === 'fork' ? null : [Object.values(s.pathVotes).filter(x => x === 'A').length, Object.values(s.pathVotes).filter(x => x === 'B').length], mine: me ? s.pathVotes[me.id] ?? null : null } : null, claims: s.claims, hist: s.hist, heartsLost: s.heartsLost,
    boss: s.boss && { kind: s.boss.kind, hp: s.boss.hp, max: s.boss.max, extra: s.boss.extra, round: s.boss.round, dead: s.boss.dead, ev: s.phase === 'bossReveal' ? s.boss.ev : [], choice: s.phase === 'bossReveal' ? s.boss.choice : null, reward: s.boss.dead },
    camp: s.campDone, pot: s.phase === 'spoils' ? spoilsPot(s) : 0, spoils: s.phase === 'bank' || s.phase === 'scores' ? s.split : null,
    dragonDead: fin ? s.dragonDead : null, wiped: s.wiped, order: fin ? ranking(s).map(p => p.id) : null, hasBots: s.players.some(isBot),
    me: me ? {
      id: me.id, loyalty: s.phase === 'lobby' ? null : me.loyalty, partners: me.loyalty === 'servant' && s.phase !== 'lobby' ? s.players.filter(p => p.loyalty === 'servant' && p.id !== me.id).map(p => p.id) : [],
      glory: me.glory, hidden: me.hidden, uses: me.uses, goal: me.goal, freeHit: me.freeHit, clue: doorsUp ? me.clue : null,
      sight: me.loyalty === 'servant' && doorsUp ? s.groups.map(g => ({ group: g.id, doors: g.doors.map(d => d.room) })) : null,
      notes: doorsUp ? me.notes : [], offers: s.offers.filter(o => o.from === me.id || o.to === me.id), vote: mg?.votes[me.id] ?? null,
      target: s.act[me.id]?.target ?? null, guess: s.act[me.id]?.guess ?? null, bet: s.act[me.id]?.bet ?? null, vanguard: s.leader === me.id ? s.vanguardPick : null,
      fight: mg?.fights[me.id] ?? null, boss: s.boss?.choice[me.id] ?? null, bank: s.bank[me.id] ?? null,
      ready: s.ready.includes(me.id), said: s.claims.filter(c => c.who === me.id).length, lang: me.lang,
    } : null,
  };
}
