import { CFG } from './config';
import type { State, Player, Group, Room, Offer, Mark, Fact, Item } from './types';
import { MARKS, twin } from '../art/marks';
import { FACTS, ROOMS, rnd, pick, shuffle, P, living, liveIn, groupOf, isBot, last, canPower, peeks, stock, has, playerIntent, spoilsPot } from './core';

const PRIOR: Record<Room, number> = { treasure: 0.36, trapped: 0.24, trap: 0.2, monster: 0.2 };
const WORTH: Record<Room, number> = { treasure: 2.4, trapped: 1.3, trap: -1.2, monster: -0.6 };

// What a hero bot believes about each door from its own clue, its notes and what others have said.
function belief(s: State, p: Player, g: Group) {
  return g.doors.map((d, i) => {
    if (p.loyalty === 'servant') return Object.fromEntries(ROOMS.map(r => [r, r === d.room ? 1 : 0])) as Record<Room, number>;
    const b = { ...PRIOR };
    const know = (f: Fact, trust: number) => ROOMS.forEach(r => (b[r] *= FACTS[r].includes(f) ? 1 : 1 - trust));
    const heard = s.claims.filter(c => c.who !== p.id && g.players.includes(c.who));
    // Join "door 2 has this mark" to "this mark means that", trusting its own eyes more than other people.
    const marks: [Mark, number][] = [], means: [Mark, Fact, number][] = p.clue ? [[p.clue.about, p.clue.fact, 1]] : [];
    if (p.clue?.door === i) marks.push([p.clue.mark, 1]);
    for (const c of heard) { if (c.kind === 'saw' && c.door === i) marks.push([c.mark, 0.8]); if (c.kind === 'means') means.push([c.mark, c.fact, 0.8]); if (c.kind === 'door' && c.door === i) know(c.fact, 0.6); }
    for (const [m, t] of marks) for (const [n, f, u] of means) if (m === n) know(f, t * u);
    p.notes.forEach(n => {
      if (n.door === i) ROOMS.forEach(r => { if (r !== n.room) b[r] = 0; }); });
    const t = ROOMS.reduce((a, r) => a + b[r], 0) || 1; ROOMS.forEach(r => (b[r] /= t)); return b;
  });
}
const value = (b: Record<Room, number>) => ROOMS.reduce((a, r) => a + b[r] * WORTH[r], 0);
const best = <T,>(a: T[], f: (x: T) => number) => a.reduce((m, x) => (f(x) > f(m) ? x : m));

export function botOffer(s: State, o: Offer) {
  const p = P(s, o.to), g = groupOf(s, p.id)!, v = value(belief(s, p, g)[o.door]);
  return p.loyalty === 'servant' || o.amt >= 2 || v > -0.6;
}

export function botPhase(s: State, only?: string) {
  const bots = s.players.filter(p => isBot(p) && (!only || p.id === only)).sort((a, b) => +(b.id === s.leader) - +(a.id === s.leader) + (s.phase === 'vote' ? +(a.char === 'bard') * 9 - +(b.char === 'bard') * 9 : 0));
  const act = (p: Player, i: Parameters<typeof playerIntent>[2]) => { const a = p.away; try { playerIntent(s, p.id, i); } catch { /* bot tried something illegal, ignore */ } p.away = a; };
  for (const p of bots) {
    const g = groupOf(s, p.id), lead = s.leader === p.id, sv = p.loyalty === 'servant';
    const mates = g ? liveIn(s, g).filter(q => q.id !== p.id) : [];
    if (!p.alive) {
      if (s.phase === 'act' || s.phase === 'bossPick') { const l = living(s); if (l.length) act(p, { t: 'bet', to: pick(s, l).id }); }
      continue;
    }
    switch (s.phase) {
      case 'shop': {
        const want = shuffle(s, stock(s)).filter(i => !has(p, i) && !(i === 'elixir' && p.hearts > 2) && !(i === 'sword' && sv)), buy: Item[] = []; let gold = p.gold - (s.campDone ? 0 : rnd(s) < 0.5 ? 1 : 0);
        if (s.campDone && p.hearts < 3) want.sort((a, b) => +(b === 'elixir') - +(a === 'elixir'));
        for (const i of want) if (buy.length < CFG.shop.perVisit && CFG.items[i] <= gold && rnd(s) < 0.75) { buy.push(i); gold -= CFG.items[i]; }
        act(p, { t: 'buy', items: buy }); break;
      }
      case 'fork': {
        const other = s.calm === 'A' ? 'B' : 'A', l = living(s), weak = l.reduce((a, q) => a + q.hearts, 0) / l.length < 2.5 || p.hearts === 1;
        act(p, { t: 'path', to: rnd(s) < (sv ? 0.2 : weak ? 0.8 : 0.4) ? s.calm : other }); break;
      }
      case 'talk': {
        if (!g) break;
        // Bots say what they know in words. A servant bends one of its two pieces.
        const c = p.clue; if (!c) break;
        let saw: Mark = c.mark, fact: Fact = c.fact; const flip: Record<Fact, Fact> = { gold: 'nogold', nogold: 'gold', blood: 'quiet', quiet: 'blood' };
        if (sv) { if (rnd(s) < 0.6) fact = flip[fact]; else saw = rnd(s) < 0.6 ? twin(saw) : pick(s, [...MARKS]); }
        if (sv || rnd(s) < 0.92) s.claims.push({ who: p.id, kind: 'saw', door: c.door, mark: saw });
        if (sv || rnd(s) < 0.92) s.claims.push({ who: p.id, kind: 'means', mark: c.about, fact });
        if (peeks(p) && (s.stop >= 2 || rnd(s) < 0.4)) act(p, { t: 'peek', door: Math.floor(rnd(s) * g.doors.length) });
        if (p.char === 'merchant' && p.gold >= 1 && mates.length && rnd(s) < 0.75) {
          const b = belief(s, p, g).map(value).map(x => (sv ? -x : x)); const to = pick(s, mates);
          const o = { t: 'offer', to: to.id, amt: Math.min(p.gold, 1 + Math.floor(rnd(s) * 2)), door: b.indexOf(Math.max(...b)) } as const; act(p, o);
        }
        break;
      }
      case 'vote': {
        if (!g) break;
        const v = belief(s, p, g).map(b => (sv && rnd(s) < 0.8 ? -value(b) : value(b)) + rnd(s) * 0.5);
        if (has(p, 'seal') && rnd(s) < 0.4) act(p, { t: 'seal', on: true });
        const deal = s.offers.find(o => o.to === p.id && o.status === 'yes'); if (deal) v[deal.door] += 1.2;
        if (p.char === 'bard') Object.entries(g.votes).forEach(([id, d]) => { if (id !== p.id) v[d] += 0.35; });
        act(p, { t: 'vote', door: v.indexOf(Math.max(...v)) }); break;
      }
      case 'tie': if (lead && g) { const b = belief(s, p, g).map(value); act(p, { t: 'tie', door: best(g.tied, i => (sv ? -b[i] : b[i])) }); } break;
      case 'act': {
        if (!g || g.winner === null) break;
        const b = belief(s, p, g)[g.winner], risk = b.trap + b.monster + b.trapped;
        if (lead && mates.length) act(p, { t: 'vanguard', to: pick(s, mates).id });
        if (p.char === 'knight' && p.hearts + (p.freeHit ? 1 : 0) > 1 && mates.length && risk > 0.35 && rnd(s) < (sv ? 0.25 : 0.85)) act(p, { t: 'target', to: (s.vanguardPick && s.vanguardPick !== p.id && mates.some(q => q.id === s.vanguardPick) && rnd(s) < 0.8 ? s.vanguardPick : pick(s, mates).id) });
        if (p.char === 'healer') { const w = [...mates].filter(q => q.hearts < CFG.hearts.max); if (w.length && rnd(s) < (sv ? 0.4 : 0.75)) act(p, { t: 'target', to: best(w, q => -q.hearts).id }); }
        if (p.char === 'thief' && p.hearts > 1) { const w = mates.filter(q => q.gold > 1); if (w.length && rnd(s) < 0.75) act(p, { t: 'target', to: best(w, q => q.gold).id }); }
        if (p.char === 'scout') act(p, { t: 'guess', room: sv && rnd(s) < 0.4 ? pick(s, ROOMS) : best(ROOMS, r => b[r]) });
        break;
      }
      case 'monster': if (g && g.doors[g.winner!].room === 'monster') if (canPower(p) && rnd(s) < (sv && p.char !== 'thief' ? 0.1 : 0.3)) act(p, { t: 'power' }); else act(p, { t: 'fight', yes: rnd(s) >= (sv ? 0.5 : (mates.length < 2 ? 0.5 : 1.1 / (mates.length + 1)) * (p.hearts === 1 ? 0.6 : 1)) }); break;
      case 'camp': if (lead) { const l = living(s); act(p, { t: 'camp', pick: sv || l.reduce((a, q) => a + q.hearts, 0) / l.length > 2.7 ? 'gold' : 'hearts' }); } break;
      case 'bossPick': {
        const b = s.boss!, r = rnd(s), rich = Math.max(...living(s).map(q => q.gold)) === p.gold && p.gold > 0;
        if (canPower(p) && rnd(s) < (sv && p.char !== 'thief' ? 0.12 : 0.5)) { act(p, { t: 'power' }); break; }
        if (sv) { act(p, { t: 'boss', act: r < 0.4 ? 'guard' : r < 0.75 ? 'loot' : 'strike' }); break; }
        const scared = p.hearts === 1 && r < (b.kind === 'dragon' && rich ? 0.6 : 0.4);
        act(p, { t: 'boss', act: scared ? 'guard' : r > 0.9 && p.hearts > 2 ? 'loot' : p.gold >= 2 && rnd(s) < (b.kind === 'dragon' ? 0.65 : 0.35) ? 'strong' : 'strike' }); break;
      }
      case 'spoils': if (lead) {
        const l = living(s), r: Record<string, number> = Object.fromEntries(l.map(q => [q.id, 1])); let left = spoilsPot(s) - l.length;
        while (left > 0) { const c = l.filter(q => r[q.id] < CFG.spoils.maxEach), q = r[p.id] < CFG.spoils.maxEach && rnd(s) < 0.5 ? p : pick(s, c); r[q.id]++; left--; }
        act(p, { t: 'spoils', split: r });
      } break;
      case 'bank': { const h = p.hearts <= 2 && p.gold >= CFG.hearts.price && !last(s) ? 1 : 0; const rest = p.gold - h * CFG.hearts.price; const keep = Math.min(rest, rnd(s) < 0.5 ? 2 : 0); act(p, { t: 'bank', hearts: h, bank: rest - keep }); break; }
    }
  }
}
