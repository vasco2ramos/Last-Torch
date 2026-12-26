import { CFG } from './config';
import { SCENES, opening, sceneLen, tallyLen } from './pace';
import type { State, Room, Fact, Mark, Char, Theme, Group, Player, Intent, Lang, Clue, Ev, BossKind, Phase, Path, Item } from './types';
import { botPhase, botOffer } from './bots';
import { MARKS, twin } from '../art/marks';

export const FACTS: Record<Room, Fact[]> = { treasure: ['gold', 'quiet'], trapped: ['gold', 'blood', 'quiet'], trap: ['nogold', 'blood', 'quiet'], monster: ['nogold', 'blood'] };
export const ROOMS = Object.keys(FACTS) as Room[];
export const ALL_FACTS: Fact[] = ['gold', 'nogold', 'blood', 'quiet'];
export const ITEMS: Item[] = ['armor', 'sword', 'elixir', 'lantern', 'sack', 'seal'];
export const CHARS: Char[] = ['knight', 'healer', 'thief', 'scout', 'merchant', 'bard'];
export const SAFE: Room[] = ['treasure'];
export const LANG_IDS: Lang[] = ['en', 'pt', 'es', 'it'];
const BOTS = ['Tomé', 'Inês', 'Lola', 'Rui', 'Nuria', 'Beppo', 'Olga', 'Kit', 'Zé', 'Marta'];

export class Rule extends Error {}
const no = (m: string): never => { throw new Rule(m); };

export function rnd(s: State) {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = <T,>(s: State, a: T[]): T => a[Math.floor(rnd(s) * a.length)];
export function shuffle<T>(s: State, a: T[]) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
const weighted = (s: State, w: [Room, number][]): Room => { let r = rnd(s) * w.reduce((a, x) => a + x[1], 0); for (const [k, n] of w) if ((r -= n) < 0) return k; return w[0][0]; };

export const P = (s: State, id: string | null | undefined) => s.players.find(p => p.id === id) as Player;
export const living = (s: State) => s.players.filter(p => p.alive);
export const groupOf = (s: State, id: string) => s.groups.find(g => g.players.includes(id));
export const liveIn = (s: State, g: Group) => g.players.map(i => P(s, i)).filter(p => p.alive);
export const isBot = (p: Player) => p.bot || p.away;
export const last = (s: State) => s.floor === s.floors - 1;

export function createGame(seed: number, lang: Lang = 'en'): State {
  return {
    v: 1, rng: seed | 0, phase: 'lobby', start: 0, deadline: 0, pausedLeft: null, speed: 1, slow: false, hostLang: lang, floors: 2, floorsSet: false,
    floor: 0, stop: 0, themes: [], leader: null, players: [], groups: [], calm: 'A', route: null, pathVotes: {}, ready: [], act: {}, vanguardPick: null, tiePick: null,
    offers: [], claims: [], heartsLost: 0, boss: null, campPick: null, campDone: null, split: null, bank: {}, buy: {}, dragonDead: null, wiped: false,
    before: {}, seq: 1, hist: [], force: null,
  };
}
const themesFor = (n: number): Theme[] => (n === 1 ? ['road'] : n === 2 ? ['road', 'lair'] : ['road', 'halls', 'lair']);

function cleanName(s: State, raw: unknown, self?: string) {
  const name = String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, 12); if (!name) no('name');
  if (s.players.some(p => p.id !== self && p.name.toLowerCase() === name.toLowerCase())) no('nameTaken'); return name;
}
export function addPlayer(s: State, id: string, name: string, lang: Lang, bot = false) {
  if (s.phase !== 'lobby') no('started');
  if (s.players.length >= CFG.players.max) no('full');
  name = cleanName(s, name);
  s.players.push({
    id, name, char: null, lang, bot, away: false, hearts: 0, gold: 0, glory: 0, hidden: 0, banked: 0, alive: true, loyalty: 'hero', goal: 0,
    servantFloor: 0, uses: 0, power: false, freeHit: false, clue: null, notes: [], items: [], stats: { lost: 0, dmg: 0, robbed: 0, healed: 0, shielded: 0, deaths: 0 },
  });
  if (bot) P(s, id).char = pick(s, CHARS.filter(c => charFree(s, id, c)));
  defaultFloors(s); s.v++;
}
const defaultFloors = (s: State) => { if (!s.floorsSet) s.floors = s.players.length >= 6 ? 3 : 2; };
export function charFree(s: State, id: string, c: Char) {
  const others = s.players.filter(p => p.id !== id).map(p => p.char);
  return !others.includes(c) || CHARS.every(k => others.includes(k));
}

// ---- phases ----
const READY_PHASES: Phase[] = ['roles', 'clues', 'talk', 'scores'];
export function waiting(s: State): string[] {
  const hum = s.players.filter(p => !isBot(p)), out = (f: (p: Player) => boolean) => hum.filter(f).map(p => p.id);
  const lead = (done: boolean) => (done || !s.leader || isBot(P(s, s.leader)) ? [] : [s.leader]);
  switch (s.phase) {
    case 'roles': case 'clues': case 'talk': case 'scores': return out(p => !s.ready.includes(p.id));
    case 'shop': return out(p => p.alive && !s.buy[p.id]);
    case 'vote': return out(p => p.alive && groupOf(s, p.id)?.votes[p.id] === undefined);
    case 'act': return out(p => (p.alive ? canAct(s, p) && !s.ready.includes(p.id) : !s.act[p.id]?.bet));
    case 'monster': return out(p => { const g = groupOf(s, p.id); return p.alive && !!g && g.doors[g.winner!].room === 'monster' && g.fights[p.id] === undefined; });
    case 'bossPick': return out(p => (p.alive ? !s.boss!.choice[p.id] : !s.act[p.id]?.bet));
    case 'bank': return out(p => p.alive && !s.bank[p.id]);
    case 'tie': return lead(s.tiePick !== null);
    case 'fork': return out(p => p.alive && !s.pathVotes[p.id]);
    case 'camp': return lead(!!s.campPick);
    case 'spoils': return lead(!!s.split);
    default: return ['-'];
  }
}
// Nobody waits for a player who has nothing to do before the door opens.
export function canAct(s: State, p: Player) {
  const mates = living(s).filter(q => q.id !== p.id); if (!mates.length) return false; if (s.leader === p.id) return true;
  return p.char === 'knight' || p.char === 'scout' || (p.char === 'healer' && p.uses > 0 && living(s).some(q => q.hearts < CFG.hearts.max)) || (p.char === 'thief' && p.uses > 0 && mates.some(q => q.gold > 0));
}
function settle(s: State, now: number) {
  if (s.pausedLeft !== null || s.phase === 'lobby' || s.phase === 'finale') return;
  if (READY_PHASES.includes(s.phase) && !s.players.some(p => !isBot(p))) return;
  if (!SCENES.includes(s.phase) && waiting(s).length === 0) s.deadline = Math.min(s.deadline, Math.max(now, s.start + CFG.time[s.phase][1] * 1000 * s.speed));
}
// Scenes last as long as their story takes. Thinking time comes from the config and the host's pace.
export function phaseLen(s: State, phase: Phase): number {
  const g = s.groups[0];
  switch (phase) {
    case 'intro': return 8; case 'bossIntro': return 7;
    case 'tally': return tallyLen(Object.keys(g.votes).length);
    case 'opening': return sceneLen(opening(g.pre, g.winner!, g.doors[g.winner!].room), 0);
    case 'reveal': return sceneLen(g.ev);
    case 'bossReveal': return sceneLen(s.boss!.ev);
    default: return CFG.time[phase][0] * (s.slow ? CFG.relaxed : 1);
  }
}
function enter(s: State, phase: Phase, now: number) {
  s.phase = phase; s.start = now; s.ready = [];
  s.deadline = now + phaseLen(s, phase) * 1000 * s.speed;
  if (phase === 'finale' || phase === 'lobby') s.deadline = 0;
  botPhase(s); settle(s, now);
}

export const has = (p: Player, i: Item) => p.items.includes(i);
const drop = (p: Player, i: Item) => { p.items = p.items.filter(x => x !== i); };
export const peeks = (p: Player) => (p.char === 'scout' ? p.uses : 0) + (has(p, 'lantern') ? 1 : 0);
// Before the last boss there are no doors left, so door items aren't sold.
export const stock = (s: State): Item[] => (s.campDone && last(s) ? ['armor', 'sword', 'elixir'] : ITEMS);
function shopOver(s: State) {
  for (const p of living(s)) for (const i of s.buy[p.id] ?? []) { p.gold -= CFG.items[i]; if (i === 'elixir') heal(p, 1); else p.items.push(i); }
  s.buy = {};
}
function award(p: Player, n: number) { p.glory += n; }
export function goal(p: Player, n: number) { const g = Math.min(n, CFG.goalCap - p.goal); if (g > 0) { p.goal += g; award(p, g); } }

// All heart loss goes through here.
function hurt(s: State, id: string, n: number, ev: Ev[], shields: Record<string, string>) {
  let p = P(s, id); if (!p.alive || n <= 0) return;
  const k = shields[id] ? P(s, shields[id]) : null;
  if (k && k.alive && k.id !== id) {
    ev.push({ k: 'block', by: k.id, to: id, n }); goal(k, n * CFG.knight.perHeart); k.stats.shielded += n; p = k;
  }
  if (p.char === 'knight' && p.freeHit) { p.freeHit = false; ev.push({ k: 'armor', who: p.id }); n--; }
  if (n > 0 && has(p, 'armor')) { drop(p, 'armor'); ev.push({ k: 'armor', who: p.id }); n--; }
  n = Math.min(n, p.hearts); if (n <= 0) return;
  p.hearts -= n; p.stats.lost += n; s.heartsLost += n; ev.push({ k: 'hit', who: p.id, n });
  if (p.loyalty !== 'servant') for (const v of s.players) if (v.loyalty === 'servant') {
    const g = Math.min(n * CFG.servant.perHeart, CFG.servant.capPerFloor - v.servantFloor); v.servantFloor += g; v.hidden += g;
  }
  if (p.hearts === 0) {
    p.alive = false; p.stats.deaths++; ev.push({ k: 'death', who: p.id, n: p.gold }); p.gold = 0;
    if (s.leader === p.id) crown(s);
  }
}
function crown(s: State) { const l = living(s); if (!l.length) return; const m = Math.min(...l.map(p => p.glory)); s.leader = pick(s, l.filter(p => p.glory === m)).id; }
function heal(p: Player, n: number) { const g = Math.min(n, CFG.hearts.max - p.hearts); if (g > 0) p.hearts += g; return Math.max(0, g); }
function bets(s: State, ev: Ev[]) {
  const hit = new Set(ev.filter(e => e.k === 'hit').map(e => e.who));
  for (const [id, a] of Object.entries(s.act)) if (a.bet && !P(s, id).alive && hit.has(a.bet)) { award(P(s, id), CFG.ghostBet); ev.push({ k: 'bet', who: id }); }
}

function startFloor(s: State, now: number) {
  s.stop = 0; s.route = null; s.pathVotes = {}; s.calm = rnd(s) < 0.5 ? 'A' : 'B'; s.boss = null; s.wiped = false; s.groups = []; s.campPick = null; s.campDone = null;
  for (const p of s.players) {
    if (!p.alive) { p.alive = true; p.hearts = CFG.hearts.revive; }
    p.goal = 0; p.servantFloor = 0; p.freeHit = p.char === 'knight';
    if (p.char === 'merchant') p.gold += CFG.merchant.purse;
    p.uses = p.char === 'healer' ? CFG.healer.uses : p.char === 'thief' ? CFG.thief.uses : p.char === 'scout' ? CFG.scout.uses : 0;
    p.power = true;
  }
  if (s.floor === 0) s.leader = pick(s, s.players).id; else crown(s);
  enter(s, 'intro', now);
}
const DANGER: Record<Theme, [Room, number][]> = {
  road: [['treasure', 16], ['trapped', 26], ['trap', 24], ['monster', 26]],
  halls: [['treasure', 14], ['trapped', 30], ['trap', 28], ['monster', 22]],
  lair: [['treasure', 12], ['trapped', 32], ['trap', 24], ['monster', 28]],
};
// The quieter path has fewer traps and monsters. The richer one has more, and its treasures hold more gold.
const MOOD: Record<'calm' | 'rich', Partial<Record<Room, number>>> = { calm: { treasure: 4, trapped: 0.8, trap: 0.7, monster: 0.7 }, rich: { treasure: 0.5, trapped: 1.4 } };
export const isRich = (s: State) => (s.stop === 1 || s.stop === 2) && !!s.route && s.route !== s.calm;
function makeDoors(s: State, count: number, mood?: 'calm' | 'rich') {
  const odds = DANGER[s.themes[s.floor]].map(([r, w]) => [r, w * (mood ? MOOD[mood][r] ?? 1 : 1)] as [Room, number]);
  // Every set of doors has a real treasure and something to fear, so there's always a reason to argue.
  let kinds: Room[];
  do { kinds = ['treasure']; while (kinds.length < count) { const k = weighted(s, odds); if (kinds.filter(x => x === k).length < 2) kinds.push(k); } }
  while (!kinds.some(k => FACTS[k].includes('blood')));
  if (s.force) kinds.fill(s.force);
  const marks = shuffle(s, [...MARKS]).slice(0, count);
  return shuffle(s, kinds).map((room, i) => ({ room, mark: marks[i] }));
}
// Everyone gets a mark they saw and the meaning of a mark they didn't see. Marks mean something new at every stop.
function dealClues(s: State, g: Group) {
  const ps = shuffle(s, liveIn(s, g)), D = g.doors, on = D.map(d => d.mark), start = Math.floor(rnd(s) * D.length);
  const told = D.map(d => shuffle(s, FACTS[d.room])), used = D.map(() => 0);
  // With 4 or more people, one of them (two with 6 or more) knows about a mark that isn't here: the look-alike of a real one, with the opposite meaning.
  const fakes = D.filter(d => !on.includes(twin(d.mark))), decoys = shuffle(s, fakes).slice(0, ps.length >= 6 ? 2 : ps.length >= 4 ? 1 : 0);
  ps.forEach((p, i) => {
    const door = (start + i) % D.length;
    const decoy = decoys[i]; if (decoy) { const f = pick(s, FACTS[decoy.room]), flip: Record<Fact, Fact> = { gold: 'nogold', nogold: 'gold', blood: 'quiet', quiet: 'blood' }; p.clue = { door, mark: on[door], about: twin(decoy.mark), fact: flip[f] }; return; }
    const others = D.map((_, k) => k).filter(k => k !== door), low = Math.min(...others.map(k => used[k])), k = pick(s, others.filter(x => used[x] === low));
    p.clue = { door, mark: on[door], about: on[k], fact: told[k][used[k]++ % told[k].length] };
  });
}
function startStop(s: State, now: number) {
  s.act = {}; s.vanguardPick = null; s.tiePick = null; s.offers = []; s.claims = [];
  for (const p of s.players) { p.clue = null; p.notes = []; }
  const mid = s.stop === 1 || s.stop === 2, r = s.route ?? 'A', loc = s.stop === 0 ? 's0' : s.stop === 3 ? 's3' : r.toLowerCase() + s.stop;
  s.groups = [{ id: 'A', loc, players: s.players.map(p => p.id), doors: makeDoors(s, living(s).length >= 4 ? CFG.doors.many : CFG.doors.few, mid ? (r === s.calm ? 'calm' : 'rich') : undefined), votes: {}, winner: null, tied: [], vanguard: null, seals: [], fights: {}, powers: {}, pre: [], ev: [] }];
  s.groups.forEach(g => dealClues(s, g));
  enter(s, 'clues', now);
}
function beginBoss(s: State, now: number) {
  const n = living(s).length, kind: BossKind = last(s) ? 'dragon' : s.themes[s.floor] === 'road' ? 'gatekeeper' : 'golem';
  const extra = kind === 'dragon' ? Math.floor(s.heartsLost / (CFG.boss.dragonHeartsPerHp * s.floors)) : 0;
  const hp = Math.round(n * (kind === 'dragon' ? CFG.boss.dragonHpPerPlayer : CFG.boss.hpPerPlayer)) - CFG.boss.fewer + extra;
  s.act = {};
  s.boss = { kind, hp, max: hp, extra, round: 1, dmg: {}, choice: {}, lastGuard: [], ev: [], dead: false };
  enter(s, 'bossIntro', now);
}
function resolveAct(s: State) {
  const shields: Record<string, string> = {};
  for (const g of s.groups) {
    const L = liveIn(s, g);
    if (s.leader && L.some(p => p.id === s.leader) && L.length > 1) {
      g.vanguard = L.some(p => p.id === s.vanguardPick && p.id !== s.leader) ? s.vanguardPick : pick(s, L.filter(p => p.id !== s.leader)).id;
      g.pre.push({ k: 'vanguard', who: g.vanguard! });
    }
    for (const o of s.offers) if (g.players.includes(o.from)) g.pre.push({ k: 'offer', by: o.from });
    const by = (c: Char) => L.filter(p => p.char === c && s.act[p.id]?.target);
    for (const k of by('knight')) { const to = s.act[k.id].target!; shields[to] = k.id; g.pre.push({ k: 'shield', by: k.id, to }); }
    for (const h of by('healer')) {
      const t = P(s, s.act[h.id].target!); if (h.uses < 1 || !t.alive || t.hearts >= CFG.hearts.max) continue;
      h.uses--; heal(t, 1); if (t.id !== h.id) { goal(h, CFG.healer.perHeart); h.stats.healed++; }
      g.pre.push({ k: 'heal', by: h.id, to: t.id });
    }
    for (const t of by('thief')) {
      const v = P(s, s.act[t.id].target!); if (t.uses < 1 || !v.alive || !t.alive || v.gold < 1) continue;
      t.uses--;
      if (rnd(s) < (v.gold > t.gold ? CFG.thief.richer : CFG.thief.poorer)) {
        const n = Math.min(CFG.thief.max, v.gold); v.gold -= n; t.gold += n; t.stats.robbed += n; goal(t, CFG.thief.perRob);
        g.pre.push({ k: 'rob', by: t.id, to: v.id, ok: true, n });
      } else { g.pre.push({ k: 'rob', by: t.id, to: v.id, ok: false }); hurt(s, t.id, 1, g.pre, shields); }
    }
  }
  return shields;
}
export const needed = (n: number) => Math.ceil(n * CFG.monster.needShare);
function resolveRooms(s: State) {
  const shields: Record<string, string> = {};
  for (const g of s.groups) for (const e of g.pre) if (e.k === 'shield') shields[e.to!] = e.by!;
  const rooms: Room[] = [];
  for (const g of s.groups) {
    const room = g.doors[g.winner!].room, L = liveIn(s, g); rooms.push(room);
    const before = g.ev.length;
    const gold = (p: Player, n: number) => { p.gold += n; g.ev.push({ k: 'gold', who: p.id, n }); };
    const van = L.find(p => p.id === g.vanguard)?.id ?? null;
    if (L.length) {
      if (room === 'treasure' || room === 'trapped') L.forEach(p => gold(p, CFG.gold.treasure + (isRich(s) ? CFG.gold.richBonus : 0) + (has(p, 'sack') ? CFG.shop.sack : 0) + (p.id === van ? CFG.gold.vanguardBonus : 0)));
      if (room === 'trapped') g.ev.push({ k: 'sprung' }), hurt(s, van ?? pick(s, L).id, 1, g.ev, shields);
      if (room === 'trap') {
        const first = van ?? pick(s, L).id, rest = L.filter(p => p.id !== first);
        hurt(s, first, 1, g.ev, shields); if (rest.length) hurt(s, pick(s, rest).id, 1, g.ev, shields);
      }
      if (room === 'monster') {
        // Fight or sneak. A lone sneak gets rich and a fighter pays for the gap. Two or more get caught.
        // With too few fighting, the monster wins and everybody pays. Powers bend all of this.
        for (const p of L) g.fights[p.id] ??= true; // Too slow to choose counts as fighting.
        const U = usePowers(s, L.filter(p => g.powers[p.id])), gone = U('thief'), R = L.filter(p => !gone.includes(p));
        const F = R.filter(p => g.fights[p.id]), S = R.filter(p => !g.fights[p.id]), song = U('bard').length;
        const might = F.reduce((a, p) => a + (U('scout').includes(p) ? CFG.power.scoutHit : 1) + (has(p, 'sword') ? CFG.shop.sword : 0) + song, 0); g.beaten = might >= needed(R.length);
        const fell = () => g.ev.push({ k: 'monster', ok: g.beaten, n: F.length }), harm = guarded(s, U, g.ev, shields);
        L.forEach(p => g.ev.push(g.powers[p.id] ? { k: 'power', by: p.id, act: p.char! } : { k: g.fights[p.id] ? 'fights' : 'sneaks', who: p.id }));
        U('merchant').forEach(p => (p.gold -= CFG.power.bribe)); gone.forEach(p => gold(p, CFG.power.thiefGold)); healPower(s, U, g.ev);
        if (!g.beaten) { fell(); R.forEach(p => harm(p.id, 1)); }
        else if (!S.length) { fell(); F.forEach(p => gold(p, CFG.monster.allFight)); }
        else if (S.length === 1) { g.ev.push({ k: 'away', who: S[0].id }); gold(S[0], CFG.monster.loneSneak); harm(pick(s, F).id, 1); fell(); }
        else { g.ev.push({ k: 'caught' }); S.forEach(p => harm(p.id, 1)); fell(); F.forEach(p => { if (p.alive) gold(p, CFG.monster.fighter); }); }
        if (song) F.forEach(p => { if (p.alive) gold(p, song * CFG.power.bardGold); });
        harm.end();
      }
    }
    const harmed = g.ev.slice(before).some(e => e.k === 'hit');
    for (const p of L) {
      if (p.char === 'bard' && g.votes[p.id] === g.winner && !harmed) goal(p, CFG.bard.perRoom);
      if (p.char === 'scout' && s.act[p.id]?.guess === room) goal(p, CFG.scout.perGuess);
    }
  }
  const all = s.groups.flatMap(g => g.ev); const n = all.length; bets(s, all);
  if (all.length > n) s.groups[0].ev.push(...all.slice(n));
  s.hist.push({ floor: s.floor, stop: s.stop, route: s.route, rooms });
}
// ---- fight powers ----
type Used = (c: Char) => Player[];
function usePowers(s: State, who: Player[]): Used { for (const p of who) { p.power = false; goal(p, CFG.power.glory); } return c => who.filter(p => p.char === c); }
export const canPower = (p: Player) => p.power && (p.char !== 'merchant' || p.gold >= CFG.power.bribe);
function healPower(s: State, U: Used, ev: Ev[]) {
  for (const h of U('healer')) for (const t of shuffle(s, living(s)).filter(p => p.hearts < CFG.hearts.max).sort((a, b) => a.hearts - b.hearts).slice(0, CFG.power.healed)) {
    heal(t, 1); ev.push({ k: 'heal', by: h.id, to: t.id }); if (t !== h) { goal(h, CFG.healer.perHeart); h.stats.healed++; }
  }
}
// Damage in a fight, after a bribe (nobody is hurt) or a shield wall (the knight pays one heart for everyone).
function guarded(s: State, U: Used, ev: Ev[], shields: Record<string, string>) {
  const wall = U('knight')[0], bribe = U('merchant')[0]; let blocked = 0, told = false;
  const f = (id: string, n: number) => {
    if (bribe) { if (!told) ev.push({ k: 'bribed' }); told = true; return; }
    if (wall && wall.id !== id && P(s, id).alive) { blocked++; ev.push({ k: 'block', by: wall.id, to: id, n }); goal(wall, CFG.knight.perHeart); wall.stats.shielded += n; return; }
    if (wall && wall.id === id) { blocked++; return; }
    hurt(s, id, n, ev, shields);
  };
  f.end = () => { if (blocked) hurt(s, wall.id, 1, ev, {}); }; return f;
}
function resolveBoss(s: State) {
  const b = s.boss!, L = living(s); b.ev = [];
  for (const p of L) { const a = b.choice[p.id]; if (!a) b.choice[p.id] = 'guard'; else if ((a === 'strong' && p.gold < CFG.gold.strongStrike) || (a === 'power' && !canPower(p))) b.choice[p.id] = 'strike'; }
  if (b.kind === 'golem') { const p = pick(s, L); b.choice[p.id] = pick(s, ['strike', 'guard', 'loot'] as const); b.ev.push({ k: 'scramble', who: p.id }); }
  const U = usePowers(s, L.filter(p => b.choice[p.id] === 'power')), gone = U('thief'), song = U('bard').length;
  const gold = (p: Player, n: number) => { p.gold += n; b.ev.push({ k: 'gold', who: p.id, n }); };
  for (const c of CHARS) for (const p of U(c)) { b.ev.push({ k: 'power', by: p.id, act: c }); if (c === 'merchant') p.gold -= CFG.power.bribe; if (c === 'thief') gold(p, CFG.power.thiefGold); }
  healPower(s, U, b.ev);
  for (const p of L) {
    const a = b.choice[p.id]; if (gone.includes(p)) continue;
    if (a === 'guard' || a === 'loot') { b.ev.push({ k: 'did', who: p.id, act: a }); if (a === 'loot') p.gold += CFG.gold.loot; continue; }
    const n = (a === 'strong' ? 2 : a === 'power' && p.char === 'scout' ? CFG.power.scoutHit : 1) + (has(p, 'sword') ? CFG.shop.sword : 0) + song; if (a === 'strong') p.gold -= CFG.gold.strongStrike;
    b.ev.push({ k: 'did', who: p.id, act: a === 'power' ? 'strike' : a, n }); b.hp -= n; b.dmg[p.id] = (b.dmg[p.id] ?? 0) + n; p.stats.dmg += n;
    if (song) gold(p, song * CFG.power.bardGold);
  }
  if (b.hp <= 0) { b.hp = 0; b.dead = true; b.ev.push({ k: 'dead' }); }
  else {
    const T = L.filter(p => !gone.includes(p)), n = Math.ceil(T.length * CFG.boss.hitShare); let t = shuffle(s, T.map(p => p.id));
    if (b.kind === 'dragon') { const m = Math.max(...T.map(p => p.gold)); if (m > 0) { const r = pick(s, T.filter(p => p.gold === m)).id; t = [r, ...t.filter(i => i !== r)]; } }
    const harm = guarded(s, U, b.ev, {});
    const strike = (id: string, kind: string) => {
      const a = b.choice[id]; if (!U('merchant').length) b.ev.push({ k: kind, who: id, ok: a !== 'guard' });
      if (a !== 'guard') harm(id, a === 'loot' ? 2 : 1);
    };
    t.slice(0, n).forEach(i => strike(i, 'attack'));
    if (b.kind === 'gatekeeper' && b.round > 1) { const c = T.filter(p => p.alive && !b.lastGuard.includes(p.id)); if (c.length) strike(pick(s, c).id, 'bandit'); }
    harm.end();
  }
  bets(s, b.ev);
  b.lastGuard = L.filter(p => b.choice[p.id] === 'guard').map(p => p.id);
}
function bossOver(s: State) {
  const b = s.boss!; if (last(s)) s.dragonDead = b.dead;
  if (b.dead) {
    const m = Math.max(0, ...Object.values(b.dmg));
    for (const p of living(s)) award(p, CFG.boss.kill + (m && b.dmg[p.id] === m ? CFG.boss.topDamage : 0));
  } else for (const p of living(s)) p.gold -= Math.floor(p.gold / 2);
}
function endFloor(s: State, now: number) {
  for (const p of s.players) if (p.alive) {
    if (last(s)) { award(p, p.gold); p.banked += p.gold; p.gold = 0; }
    else {
      const c = s.bank[p.id] ?? { hearts: 0, bank: p.gold };
      p.hearts += c.hearts; p.gold -= c.hearts * CFG.hearts.price + c.bank; p.banked += c.bank; award(p, c.bank);
    }
    award(p, p.hearts);
  }
  if (last(s)) finale(s, now); else enter(s, 'scores', now);
}
function finale(s: State, now: number) {
  s.dragonDead = !!s.dragonDead;
  for (const p of s.players) {
    if (p.loyalty === 'hero' && s.dragonDead) p.hidden += CFG.hero.dragonDead * s.floors;
    if (p.loyalty === 'servant' && !s.dragonDead) p.hidden += CFG.servant.dragonAlive * s.floors;
  }
  enter(s, 'finale', now);
}
export const ranking = (s: State) => [...s.players].sort((a, b) => b.glory + b.hidden - a.glory - a.hidden || b.banked - a.banked);
export const spoilsPot = (s: State) => living(s).length * CFG.spoils.perPlayer;

function afterReveal(s: State, now: number) {
  if (!living(s).length) return wipe(s, now);
  s.stop++;
  if (s.stop >= CFG.stops) return enter(s, 'camp', now);
  if (s.stop === 1) return enter(s, 'fork', now);
  startStop(s, now);
}
function wipe(s: State, now: number) { s.wiped = true; s.bank = {}; if (last(s)) { s.dragonDead = false; finale(s, now); } else { s.before = {}; enter(s, 'scores', now); } }

function advance(s: State, now: number) {
  switch (s.phase) {
    case 'roles': s.buy = {}; return enter(s, 'shop', now);
    case 'shop': shopOver(s); return s.campDone ? beginBoss(s, now) : startFloor(s, now);
    case 'intro': return startStop(s, now);
    case 'fork': {
      // The whole party takes one path. Most votes win, and the leader's own vote breaks a tie.
      const n = (x: Path) => Object.values(s.pathVotes).filter(v => v === x).length, a = n('A'), b = n('B');
      s.route = a !== b ? (a > b ? 'A' : 'B') : s.pathVotes[s.leader ?? ''] ?? pick(s, ['A', 'B'] as const);
      return startStop(s, now);
    }
    case 'clues': return enter(s, 'talk', now);
    case 'talk': return enter(s, 'vote', now);
    case 'vote': {
      for (const o of s.offers) if (o.status === 'open') o.status = 'no';
      for (const g of s.groups) {
        g.seals = g.seals.filter(id => g.votes[id] !== undefined); g.seals.forEach(id => drop(P(s, id), 'seal')); // A royal seal counts twice.
        const c = g.doors.map((_, i) => Object.entries(g.votes).reduce((a, [id, v]) => a + (v === i ? (g.seals.includes(id) ? 2 : 1) : 0), 0)), m = Math.max(...c);
        const top = c.flatMap((n, i) => (n === m ? [i] : []));
        if (top.length === 1) g.winner = top[0];
        else { g.tied = top; if (!liveIn(s, g).some(p => p.id === s.leader)) g.winner = pick(s, top); }
      }
      return enter(s, 'tally', now);
    }
    case 'tally': return enter(s, s.groups[0].winner === null ? 'tie' : 'act', now);
    case 'tie': for (const g of s.groups) if (g.winner === null) g.winner = s.tiePick !== null && g.tied.includes(s.tiePick) ? s.tiePick : pick(s, g.tied); return enter(s, 'act', now);
    case 'act': resolveAct(s); return enter(s, 'opening', now);
    case 'opening': {
      const g = s.groups[0]; if (g.doors[g.winner!].room === 'monster' && liveIn(s, g).length) return enter(s, 'monster', now);
      resolveRooms(s); return enter(s, 'reveal', now);
    }
    case 'monster': resolveRooms(s); return enter(s, 'reveal', now);
    case 'reveal': return afterReveal(s, now);
    case 'camp': {
      const c = s.campPick ?? pick(s, ['hearts', 'gold'] as const); s.campDone = c;
      living(s).forEach(p => { if (c === 'hearts') heal(p, 1); else p.gold += CFG.gold.campGold; });
      s.buy = {}; return enter(s, 'shop', now);
    }
    case 'bossIntro': return enter(s, 'bossPick', now);
    case 'bossPick': resolveBoss(s); return enter(s, 'bossReveal', now);
    case 'bossReveal': {
      const b = s.boss!;
      if (!b.dead && living(s).length && b.round < CFG.boss.rounds) { b.round++; b.choice = {}; s.act = {}; return enter(s, 'bossPick', now); }
      s.split = null; s.bank = {}; bossOver(s);
      if (!living(s).length) return wipe(s, now);
      return b.dead ? enter(s, 'spoils', now) : last(s) ? endFloor(s, now) : enter(s, 'bank', now);
    }
    case 'spoils': {
      const sp = s.split ?? randomSpoils(s); s.split = sp;
      for (const [id, n] of Object.entries(sp)) P(s, id).gold += n;
      return last(s) ? endFloor(s, now) : enter(s, 'bank', now);
    }
    case 'bank': return endFloor(s, now);
    case 'scores': s.before = Object.fromEntries(s.players.map(p => [p.id, p.glory])); s.floor++; return startFloor(s, now);
  }
}
export function randomSpoils(s: State) {
  const l = living(s), r: Record<string, number> = Object.fromEntries(l.map(p => [p.id, 0]));
  for (let i = 0; i < spoilsPot(s); i++) r[pick(s, l.filter(p => r[p.id] < CFG.spoils.maxEach)).id]++;
  return r;
}

export function tick(s: State, now: number): boolean {
  if (s.phase === 'lobby' || s.phase === 'finale' || s.pausedLeft !== null || now < s.deadline) return false;
  advance(s, now); s.v++; return true;
}

// ---- intents ----
export function play(s: State, who: string, i: Intent, now: number) {
  const host = who === 'host';
  if (host) hostIntent(s, i, now); else playerIntent(s, who, i);
  settle(s, now); s.v++;
}
function hostIntent(s: State, i: Intent, now: number) {
  switch (i.t) {
    case 'start':
      if (s.phase !== 'lobby') no('phase'); if (s.players.length < CFG.players.min) no('needPlayers');
      s.themes = themesFor(s.floors);
      for (const p of shuffle(s, s.players)) if (!p.char) p.char = pick(s, CHARS.filter(c => charFree(s, p.id, c)));
      shuffle(s, s.players).slice(0, s.players.length >= CFG.players.twoServantsFrom ? 2 : 1).forEach(p => (p.loyalty = 'servant'));
      s.players.forEach(p => { p.hearts = CFG.hearts.start; p.gold = CFG.gold.start; });
      return enter(s, 'roles', now);
    case 'floors': if (s.phase !== 'lobby' || ![1, 2, 3].includes(i.n)) no('phase'); s.floors = i.n; s.floorsSet = true; return;
    case 'pace': if (s.phase !== 'lobby') no('phase'); s.slow = i.slow === true; return;
    case 'hostLang': if (!LANG_IDS.includes(i.lang)) no('bad'); s.hostLang = i.lang; return;
    case 'addBot': {
      const used = s.players.map(p => p.name); const id = 'b' + s.seq++;
      return addPlayer(s, id, pick(s, BOTS.filter(b => !used.includes(b))), s.hostLang, true);
    }
    case 'kick': if (s.phase !== 'lobby') no('phase'); s.players = s.players.filter(p => p.id !== i.id); defaultFloors(s); return;
    case 'toBot': { const p = P(s, i.id); if (!p || s.phase === 'lobby') no('bad'); p.away = !p.away; if (p.away && s.phase !== 'finale') botPhase(s, p.id); return; }
    case 'pause': if (s.pausedLeft === null && s.deadline) s.pausedLeft = Math.max(0, s.deadline - now); return;
    case 'resume': if (s.pausedLeft !== null) { s.deadline = now + s.pausedLeft; s.start = Math.min(s.start, now); s.pausedLeft = null; } return;
    case 'skip': if (s.phase === 'lobby' || s.phase === 'finale') no('phase'); if (s.pausedLeft !== null) s.pausedLeft = null; advance(s, now); return;
    case 'again': {
      if (s.phase !== 'finale') no('phase');
      const f = createGame(s.rng, s.hostLang); const old = s.players, v = s.v, sp = s.speed, fl = s.floors, fs = s.floorsSet, seq = s.seq, slow = s.slow;
      Object.assign(s, f, { v, speed: sp, floors: fl, floorsSet: fs, seq, slow });
      old.forEach(p => { addPlayer(s, p.id, p.name, p.lang, p.bot); P(s, p.id).char = p.char; });
      return;
    }
    default: no('host');
  }
}
export function playerIntent(s: State, id: string, i: Intent) {
  const p = P(s, id); if (!p) no('gone');
  if (p.away) p.away = false;
  const g = groupOf(s, id), need = (...ph: Phase[]) => { if (!ph.includes(s.phase)) no('phase'); if (s.pausedLeft !== null) no('paused'); };
  const alive = () => { if (!p.alive) no('dead'); }, lead = () => { alive(); if (s.leader !== id) no('leader'); };
  const mate = (to: string, self = false) => { const t = P(s, to); if (!t || !t.alive || !g?.players.includes(to) || (!self && to === id)) no('target'); return t; };
  const door = (d: number) => { if (!g || !Number.isInteger(d) || !g.doors[d]) no('door'); };
  switch (i.t) {
    case 'char': need('lobby'); if (!CHARS.includes(i.char) || !charFree(s, id, i.char)) no('taken'); p.char = i.char; return;
    case 'name': need('lobby'); p.name = cleanName(s, i.name, id); return;
    case 'buy': {
      need('shop'); alive(); const L = i.items, ok = stock(s); if (!Array.isArray(L) || L.length > CFG.shop.perVisit || new Set(L).size !== L.length || L.some(x => !ok.includes(x) || has(p, x)) || (L.includes('elixir') && p.hearts >= CFG.hearts.max)) no('bad');
      if (L.reduce((a, x) => a + CFG.items[x], 0) > p.gold) no('gold'); s.buy[id] = [...L]; return;
    }
    case 'seal': need('vote'); alive(); if (!g || !has(p, 'seal')) no('uses'); g!.seals = g!.seals.filter(x => x !== id); if (i.on === true) g!.seals.push(id); return;
    case 'lang': if (!LANG_IDS.includes(i.lang)) no('bad'); p.lang = i.lang; return;
    case 'ready': need('roles', 'clues', 'talk', 'act', 'scores'); if (!s.ready.includes(id)) s.ready.push(id); return;
    case 'vote': need('vote'); alive(); door(i.door); g!.votes[id] = i.door; return;
    case 'tie': need('tie'); lead(); if (!g?.tied.includes(i.door)) no('door'); s.tiePick = i.door; return;
    case 'vanguard': need('act'); lead(); mate(i.to); s.vanguardPick = i.to; return;
    case 'target': {
      need('act'); alive(); if (i.to === null) { delete (s.act[id] ??= {}).target; return; }
      const t = mate(i.to, p.char === 'healer');
      if (p.char === 'healer') { if (p.uses < 1) no('uses'); if (t.hearts >= CFG.hearts.max) no('target'); }
      else if (p.char === 'thief') { if (p.uses < 1) no('uses'); if (t.gold < 1) no('target'); }
      else if (p.char !== 'knight') no('char');
      (s.act[id] ??= {}).target = i.to; return;
    }
    case 'guess': need('act'); alive(); if (p.char !== 'scout' || !ROOMS.includes(i.room)) no('char'); (s.act[id] ??= {}).guess = i.room; return;
    case 'bet': need('act', 'bossPick'); if (p.alive) no('alive'); if (!P(s, i.to)?.alive) no('target'); (s.act[id] ??= {}).bet = i.to; return;
    case 'peek': {
      need('talk'); alive(); door(i.door); if (peeks(p) < 1) no('uses');
      const r = g!.doors[i.door].room; if (p.char === 'scout' && p.uses > 0) p.uses--; else drop(p, 'lantern');
      p.notes.push({ kind: 'peek', door: i.door, room: r });
      return;
    }
    case 'offer': {
      need('talk'); alive(); const t = mate(i.to); door(i.door); if (p.char !== 'merchant') no('char');
      if (s.offers.some(o => o.from === id)) no('uses');
      if (!Number.isInteger(i.amt) || i.amt < 1 || i.amt > Math.min(p.gold, CFG.merchant.maxOffer)) no('gold');
      const o = { id: s.seq++, from: id, to: t.id, amt: i.amt, door: i.door, status: 'open' as const }; s.offers.push(o);
      if (isBot(t)) answer(s, o.id, botOffer(s, o)); return;
    }
    case 'answer': { need('talk', 'vote'); alive(); const o = s.offers.find(o => o.id === i.id); if (!o || o.to !== id || o.status !== 'open') no('bad'); answer(s, i.id, i.yes); return; }
    case 'say': need('talk'); alive(); door(i.door); if (!ALL_FACTS.includes(i.fact)) no('bad'); if (s.claims.filter(c => c.who === id).length >= 3) no('uses'); s.claims.push({ who: id, kind: 'door', door: i.door, fact: i.fact }); return;
    case 'fight': need('monster'); alive(); if (!g || g.doors[g.winner!].room !== 'monster') no('phase'); g!.fights[id] = i.yes === true; delete g!.powers[id]; return;
    case 'power': need('monster', 'bossPick'); alive(); if (!canPower(p)) no('uses');
      if (s.phase === 'bossPick') s.boss!.choice[id] = 'power'; else { if (!g || g.doors[g.winner!].room !== 'monster') no('phase'); g!.fights[id] = true; g!.powers[id] = true; } return;
    case 'camp': need('camp'); lead(); if (i.pick !== 'hearts' && i.pick !== 'gold') no('bad'); s.campPick = i.pick; return;
    case 'path': need('fork'); alive(); if (i.to !== 'A' && i.to !== 'B') no('bad'); s.pathVotes[id] = i.to; return;
    case 'boss': need('bossPick'); alive(); if (!['strike', 'strong', 'guard', 'loot'].includes(i.act)) no('bad'); if (i.act === 'strong' && p.gold < CFG.gold.strongStrike) no('gold'); s.boss!.choice[id] = i.act; return;
    case 'spoils': {
      need('spoils'); lead(); let sum = 0; const r: Record<string, number> = {};
      for (const q of living(s)) { const n = i.split[q.id] ?? 0; if (!Number.isInteger(n) || n < 0 || n > CFG.spoils.maxEach) no('bad'); r[q.id] = n; sum += n; }
      if (sum !== spoilsPot(s)) no('bad'); s.split = r; return;
    }
    case 'bank': {
      need('bank'); alive(); const { hearts: h, bank: b } = i;
      if (![h, b].every(n => Number.isInteger(n) && n >= 0) || p.hearts + h > CFG.hearts.max || h * CFG.hearts.price + b > p.gold) no('gold');
      s.bank[id] = { hearts: h, bank: b }; return;
    }
    default: no('host');
  }
}
function answer(s: State, id: number, yes: boolean) {
  const o = s.offers.find(o => o.id === id)!, m = P(s, o.from), t = P(s, o.to);
  if (yes && m.gold >= o.amt) { m.gold -= o.amt; t.gold += o.amt; o.status = 'yes'; goal(m, CFG.merchant.perDeal); } else o.status = 'no';
}
export { answer };
