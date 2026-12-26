// src/engine/config.ts
var CFG = {
  players: { min: 4, max: 8, twoServantsFrom: 7 },
  hearts: { start: 3, max: 4, revive: 2, price: 3 },
  // The shop opens before the first floor and at every camp.
  items: { armor: 2, sword: 4, elixir: 3, lantern: 2, sack: 3, seal: 2 },
  shop: { perVisit: 3, sword: 1, sack: 1 },
  gold: { start: 5, treasure: 2, richBonus: 1, vanguardBonus: 2, campGold: 2, loot: 2, strongStrike: 2 },
  goalCap: 8,
  knight: { perHeart: 6 },
  healer: { uses: 2, perHeart: 3 },
  thief: { uses: 2, max: 2, richer: 0.75, poorer: 0.45, perRob: 1 },
  scout: { uses: 2, perGuess: 2 },
  merchant: { purse: 4, perDeal: 4, maxOffer: 5 },
  bard: { perRoom: 2 },
  // One fight power per character per floor, for a monster room or a boss round.
  power: { glory: 2, scoutHit: 3, thiefGold: 2, bribe: 2, bardGold: 1, healed: 2 },
  ghostBet: 1,
  servant: { perHeart: 1, capPerFloor: 2, dragonAlive: 2 },
  hero: { dragonDead: 4 },
  boss: { rounds: 3, hpPerPlayer: 4, dragonHpPerPlayer: 5.5, fewer: 4, hitShare: 0.6, kill: 3, topDamage: 2, dragonHeartsPerHp: 3 },
  spoils: { perPlayer: 2, maxEach: 4 },
  monster: { needShare: 0.5, allFight: 2, loneSneak: 4, fighter: 1 },
  stops: 4,
  doors: { many: 4, few: 3 },
  // Three once fewer than 4 players are alive.
  relaxed: 2,
  // The host's relaxed pace multiplies every thinking phase by this.
  // Seconds per phase, and the shortest a phase can last when everyone is done early.
  time: {
    roles: [15, 4],
    shop: [25, 4],
    fork: [20, 4],
    clues: [12, 5],
    talk: [45, 5],
    vote: [15, 4],
    tie: [10, 3],
    act: [20, 3],
    monster: [15, 4],
    camp: [15, 4],
    bossPick: [20, 4],
    spoils: [30, 4],
    bank: [25, 4],
    scores: [15, 6],
    finale: [0, 0],
    lobby: [0, 0]
  }
};

// src/engine/pace.ts
var LEN = {
  vanguard: 1,
  shield: 1,
  heal: 1.1,
  rob: 1.7,
  offer: 0.8,
  marks: 2.4,
  approach: 2.4,
  hush: 3,
  open: 2.8,
  sprung: 1.4,
  room: 3,
  power: 1.7,
  bribed: 1.6,
  monster: 1.9,
  fights: 0.8,
  hides: 0.8,
  sneaks: 0.8,
  away: 1.8,
  caught: 1.8,
  block: 1.1,
  armor: 0.9,
  hit: 1.1,
  death: 1.7,
  gold: 0.9,
  heart: 1.5,
  bet: 0.8,
  scramble: 1.4,
  did: 0.8,
  dead: 3.4,
  attack: 1.3,
  bandit: 1.3
};
var NEXT = { gold: 0.25, hit: 0.85 };
function timeline(ev) {
  let t = 0.6;
  return ev.map((e, i) => {
    const len = LEN[e.k] ?? 0.6, r = { ev: e, at: t, len, i };
    t += NEXT[e.k] ?? len;
    return r;
  });
}
var sceneLen = (ev, min = 4.5) => Math.max(min, timeline(ev).reduce((m, x) => Math.max(m, x.at + x.len), 0) + 1.2);
var opening = (pre, door, room) => [...pre, { k: "marks" }, { k: "approach", n: door + 1 }, { k: "hush" }, { k: "open" }, { k: "room", act: room }];
var VOTE_GAP = 0.9;
var tallyLen = (votes) => 1 + votes * VOTE_GAP + 2.2;
var SCENES = ["intro", "tally", "opening", "reveal", "bossIntro", "bossReveal"];

// src/art/px.ts
var W = 320;
var B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
var sum = new Float64Array(W * 4);

// src/art/marks.ts
var MARKS = ["moon", "horn", "snake", "river", "eye", "fish", "key", "axe", "sun", "flower", "peaks", "crown"];
var twin = (m) => MARKS[MARKS.indexOf(m) ^ 1];

// src/engine/bots.ts
var PRIOR = { treasure: 0.36, trapped: 0.24, trap: 0.2, monster: 0.2 };
var WORTH = { treasure: 2.4, trapped: 1.3, trap: -1.2, monster: -0.6 };
function belief(s, p, g) {
  return g.doors.map((d, i) => {
    if (p.loyalty === "servant") return Object.fromEntries(ROOMS.map((r) => [r, r === d.room ? 1 : 0]));
    const b = { ...PRIOR };
    const know = (f, trust) => ROOMS.forEach((r) => b[r] *= FACTS[r].includes(f) ? 1 : 1 - trust);
    const heard = s.claims.filter((c) => c.who !== p.id && g.players.includes(c.who));
    const marks = [], means = p.clue ? [[p.clue.about, p.clue.fact, 1]] : [];
    if (p.clue?.door === i) marks.push([p.clue.mark, 1]);
    for (const c of heard) {
      if (c.kind === "saw" && c.door === i) marks.push([c.mark, 0.8]);
      if (c.kind === "means") means.push([c.mark, c.fact, 0.8]);
      if (c.kind === "door" && c.door === i) know(c.fact, 0.6);
    }
    for (const [m, t2] of marks) for (const [n, f, u] of means) if (m === n) know(f, t2 * u);
    p.notes.forEach((n) => {
      if (n.door === i) ROOMS.forEach((r) => {
        if (r !== n.room) b[r] = 0;
      });
    });
    const t = ROOMS.reduce((a, r) => a + b[r], 0) || 1;
    ROOMS.forEach((r) => b[r] /= t);
    return b;
  });
}
var value = (b) => ROOMS.reduce((a, r) => a + b[r] * WORTH[r], 0);
var best = (a, f) => a.reduce((m, x) => f(x) > f(m) ? x : m);
function botOffer(s, o) {
  const p = P(s, o.to), g = groupOf(s, p.id), v = value(belief(s, p, g)[o.door]);
  return p.loyalty === "servant" || o.amt >= 2 || v > -0.6;
}
function botPhase(s, only) {
  const bots = s.players.filter((p) => isBot(p) && (!only || p.id === only)).sort((a, b) => +(b.id === s.leader) - +(a.id === s.leader) + (s.phase === "vote" ? +(a.char === "bard") * 9 - +(b.char === "bard") * 9 : 0));
  const act = (p, i) => {
    const a = p.away;
    try {
      playerIntent(s, p.id, i);
    } catch {
    }
    p.away = a;
  };
  for (const p of bots) {
    const g = groupOf(s, p.id), lead = s.leader === p.id, sv = p.loyalty === "servant";
    const mates = g ? liveIn(s, g).filter((q) => q.id !== p.id) : [];
    if (!p.alive) {
      if (s.phase === "act" || s.phase === "bossPick") {
        const l = living(s);
        if (l.length) act(p, { t: "bet", to: pick(s, l).id });
      }
      continue;
    }
    switch (s.phase) {
      case "shop": {
        const want = shuffle(s, stock(s)).filter((i) => !has(p, i) && !(i === "elixir" && p.hearts > 2) && !(i === "sword" && sv)), buy = [];
        let gold = p.gold - (s.campDone ? 0 : rnd(s) < 0.5 ? 1 : 0);
        if (s.campDone && p.hearts < 3) want.sort((a, b) => +(b === "elixir") - +(a === "elixir"));
        for (const i of want) if (buy.length < CFG.shop.perVisit && CFG.items[i] <= gold && rnd(s) < 0.75) {
          buy.push(i);
          gold -= CFG.items[i];
        }
        act(p, { t: "buy", items: buy });
        break;
      }
      case "fork": {
        const other = s.calm === "A" ? "B" : "A", l = living(s), weak = l.reduce((a, q) => a + q.hearts, 0) / l.length < 2.5 || p.hearts === 1;
        act(p, { t: "path", to: rnd(s) < (sv ? 0.2 : weak ? 0.8 : 0.4) ? s.calm : other });
        break;
      }
      case "talk": {
        if (!g) break;
        const c = p.clue;
        if (!c) break;
        let saw = c.mark, fact = c.fact;
        const flip = { gold: "nogold", nogold: "gold", blood: "quiet", quiet: "blood" };
        if (sv) {
          if (rnd(s) < 0.6) fact = flip[fact];
          else saw = rnd(s) < 0.6 ? twin(saw) : pick(s, [...MARKS]);
        }
        if (sv || rnd(s) < 0.92) s.claims.push({ who: p.id, kind: "saw", door: c.door, mark: saw });
        if (sv || rnd(s) < 0.92) s.claims.push({ who: p.id, kind: "means", mark: c.about, fact });
        if (peeks(p) && (s.stop >= 2 || rnd(s) < 0.4)) act(p, { t: "peek", door: Math.floor(rnd(s) * g.doors.length) });
        if (p.char === "merchant" && p.gold >= 1 && mates.length && rnd(s) < 0.75) {
          const b = belief(s, p, g).map(value).map((x) => sv ? -x : x);
          const to = pick(s, mates);
          const o = { t: "offer", to: to.id, amt: Math.min(p.gold, 1 + Math.floor(rnd(s) * 2)), door: b.indexOf(Math.max(...b)) };
          act(p, o);
        }
        break;
      }
      case "vote": {
        if (!g) break;
        const v = belief(s, p, g).map((b) => (sv && rnd(s) < 0.8 ? -value(b) : value(b)) + rnd(s) * 0.5);
        if (has(p, "seal") && rnd(s) < 0.4) act(p, { t: "seal", on: true });
        const deal = s.offers.find((o) => o.to === p.id && o.status === "yes");
        if (deal) v[deal.door] += 1.2;
        if (p.char === "bard") Object.entries(g.votes).forEach(([id, d]) => {
          if (id !== p.id) v[d] += 0.35;
        });
        act(p, { t: "vote", door: v.indexOf(Math.max(...v)) });
        break;
      }
      case "tie":
        if (lead && g) {
          const b = belief(s, p, g).map(value);
          act(p, { t: "tie", door: best(g.tied, (i) => sv ? -b[i] : b[i]) });
        }
        break;
      case "act": {
        if (!g || g.winner === null) break;
        const b = belief(s, p, g)[g.winner], risk = b.trap + b.monster + b.trapped;
        if (lead && mates.length) act(p, { t: "vanguard", to: pick(s, mates).id });
        if (p.char === "knight" && p.hearts + (p.freeHit ? 1 : 0) > 1 && mates.length && risk > 0.35 && rnd(s) < (sv ? 0.25 : 0.85)) act(p, { t: "target", to: s.vanguardPick && s.vanguardPick !== p.id && mates.some((q) => q.id === s.vanguardPick) && rnd(s) < 0.8 ? s.vanguardPick : pick(s, mates).id });
        if (p.char === "healer") {
          const w = [...mates].filter((q) => q.hearts < CFG.hearts.max);
          if (w.length && rnd(s) < (sv ? 0.4 : 0.75)) act(p, { t: "target", to: best(w, (q) => -q.hearts).id });
        }
        if (p.char === "thief" && p.hearts > 1) {
          const w = mates.filter((q) => q.gold > 1);
          if (w.length && rnd(s) < 0.75) act(p, { t: "target", to: best(w, (q) => q.gold).id });
        }
        if (p.char === "scout") act(p, { t: "guess", room: sv && rnd(s) < 0.4 ? pick(s, ROOMS) : best(ROOMS, (r) => b[r]) });
        break;
      }
      case "monster":
        if (g && g.doors[g.winner].room === "monster") if (canPower(p) && rnd(s) < (sv && p.char !== "thief" ? 0.1 : 0.3)) act(p, { t: "power" });
        else act(p, { t: "fight", yes: rnd(s) >= (sv ? 0.5 : (mates.length < 2 ? 0.5 : 1.1 / (mates.length + 1)) * (p.hearts === 1 ? 0.6 : 1)) });
        break;
      case "camp":
        if (lead) {
          const l = living(s);
          act(p, { t: "camp", pick: sv || l.reduce((a, q) => a + q.hearts, 0) / l.length > 2.7 ? "gold" : "hearts" });
        }
        break;
      case "bossPick": {
        const b = s.boss, r = rnd(s), rich = Math.max(...living(s).map((q) => q.gold)) === p.gold && p.gold > 0;
        if (canPower(p) && rnd(s) < (sv && p.char !== "thief" ? 0.12 : 0.5)) {
          act(p, { t: "power" });
          break;
        }
        if (sv) {
          act(p, { t: "boss", act: r < 0.4 ? "guard" : r < 0.75 ? "loot" : "strike" });
          break;
        }
        const scared = p.hearts === 1 && r < (b.kind === "dragon" && rich ? 0.6 : 0.4);
        act(p, { t: "boss", act: scared ? "guard" : r > 0.9 && p.hearts > 2 ? "loot" : p.gold >= 2 && rnd(s) < (b.kind === "dragon" ? 0.65 : 0.35) ? "strong" : "strike" });
        break;
      }
      case "spoils":
        if (lead) {
          const l = living(s), r = Object.fromEntries(l.map((q) => [q.id, 1]));
          let left = spoilsPot(s) - l.length;
          while (left > 0) {
            const c = l.filter((q2) => r[q2.id] < CFG.spoils.maxEach), q = r[p.id] < CFG.spoils.maxEach && rnd(s) < 0.5 ? p : pick(s, c);
            r[q.id]++;
            left--;
          }
          act(p, { t: "spoils", split: r });
        }
        break;
      case "bank": {
        const h = p.hearts <= 2 && p.gold >= CFG.hearts.price && !last(s) ? 1 : 0;
        const rest = p.gold - h * CFG.hearts.price;
        const keep = Math.min(rest, rnd(s) < 0.5 ? 2 : 0);
        act(p, { t: "bank", hearts: h, bank: rest - keep });
        break;
      }
    }
  }
}

// src/engine/core.ts
var FACTS = { treasure: ["gold", "quiet"], trapped: ["gold", "blood", "quiet"], trap: ["nogold", "blood", "quiet"], monster: ["nogold", "blood"] };
var ROOMS = Object.keys(FACTS);
var ALL_FACTS = ["gold", "nogold", "blood", "quiet"];
var ITEMS = ["armor", "sword", "elixir", "lantern", "sack", "seal"];
var CHARS = ["knight", "healer", "thief", "scout", "merchant", "bard"];
var LANG_IDS = ["en", "pt", "es", "it"];
var BOTS = ["Tom\xE9", "In\xEAs", "Lola", "Rui", "Nuria", "Beppo", "Olga", "Kit", "Z\xE9", "Marta"];
var Rule = class extends Error {
};
var no = (m) => {
  throw new Rule(m);
};
function rnd(s) {
  s.rng = s.rng + 1831565813 | 0;
  let t = Math.imul(s.rng ^ s.rng >>> 15, 1 | s.rng);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
var pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
function shuffle(s, a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rnd(s) * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
var weighted = (s, w) => {
  let r = rnd(s) * w.reduce((a, x) => a + x[1], 0);
  for (const [k, n] of w) if ((r -= n) < 0) return k;
  return w[0][0];
};
var P = (s, id) => s.players.find((p) => p.id === id);
var living = (s) => s.players.filter((p) => p.alive);
var groupOf = (s, id) => s.groups.find((g) => g.players.includes(id));
var liveIn = (s, g) => g.players.map((i) => P(s, i)).filter((p) => p.alive);
var isBot = (p) => p.bot || p.away;
var last = (s) => s.floor === s.floors - 1;
function createGame(seed, lang2 = "en") {
  return {
    v: 1,
    rng: seed | 0,
    phase: "lobby",
    start: 0,
    deadline: 0,
    pausedLeft: null,
    speed: 1,
    slow: false,
    hostLang: lang2,
    floors: 2,
    floorsSet: false,
    floor: 0,
    stop: 0,
    themes: [],
    leader: null,
    players: [],
    groups: [],
    calm: "A",
    route: null,
    pathVotes: {},
    ready: [],
    act: {},
    vanguardPick: null,
    tiePick: null,
    offers: [],
    claims: [],
    heartsLost: 0,
    boss: null,
    campPick: null,
    campDone: null,
    split: null,
    bank: {},
    buy: {},
    dragonDead: null,
    wiped: false,
    before: {},
    seq: 1,
    hist: [],
    force: null
  };
}
var themesFor = (n) => n === 1 ? ["road"] : n === 2 ? ["road", "lair"] : ["road", "halls", "lair"];
function cleanName(s, raw, self) {
  const name = String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, 12);
  if (!name) no("name");
  if (s.players.some((p) => p.id !== self && p.name.toLowerCase() === name.toLowerCase())) no("nameTaken");
  return name;
}
function addPlayer(s, id, name, lang2, bot = false) {
  if (s.phase !== "lobby") no("started");
  if (s.players.length >= CFG.players.max) no("full");
  name = cleanName(s, name);
  s.players.push({
    id,
    name,
    char: null,
    lang: lang2,
    bot,
    away: false,
    hearts: 0,
    gold: 0,
    glory: 0,
    hidden: 0,
    banked: 0,
    alive: true,
    loyalty: "hero",
    goal: 0,
    servantFloor: 0,
    uses: 0,
    power: false,
    freeHit: false,
    clue: null,
    notes: [],
    items: [],
    stats: { lost: 0, dmg: 0, robbed: 0, healed: 0, shielded: 0, deaths: 0 }
  });
  if (bot) P(s, id).char = pick(s, CHARS.filter((c) => charFree(s, id, c)));
  defaultFloors(s);
  s.v++;
}
var defaultFloors = (s) => {
  if (!s.floorsSet) s.floors = s.players.length >= 6 ? 3 : 2;
};
function charFree(s, id, c) {
  const others = s.players.filter((p) => p.id !== id).map((p) => p.char);
  return !others.includes(c) || CHARS.every((k) => others.includes(k));
}
var READY_PHASES = ["roles", "clues", "talk", "scores"];
function waiting(s) {
  const hum = s.players.filter((p) => !isBot(p)), out = (f) => hum.filter(f).map((p) => p.id);
  const lead = (done) => done || !s.leader || isBot(P(s, s.leader)) ? [] : [s.leader];
  switch (s.phase) {
    case "roles":
    case "clues":
    case "talk":
    case "scores":
      return out((p) => !s.ready.includes(p.id));
    case "shop":
      return out((p) => p.alive && !s.buy[p.id]);
    case "vote":
      return out((p) => p.alive && groupOf(s, p.id)?.votes[p.id] === void 0);
    case "act":
      return out((p) => p.alive ? canAct(s, p) && !s.ready.includes(p.id) : !s.act[p.id]?.bet);
    case "monster":
      return out((p) => {
        const g = groupOf(s, p.id);
        return p.alive && !!g && g.doors[g.winner].room === "monster" && g.fights[p.id] === void 0;
      });
    case "bossPick":
      return out((p) => p.alive ? !s.boss.choice[p.id] : !s.act[p.id]?.bet);
    case "bank":
      return out((p) => p.alive && !s.bank[p.id]);
    case "tie":
      return lead(s.tiePick !== null);
    case "fork":
      return out((p) => p.alive && !s.pathVotes[p.id]);
    case "camp":
      return lead(!!s.campPick);
    case "spoils":
      return lead(!!s.split);
    default:
      return ["-"];
  }
}
function canAct(s, p) {
  const mates = living(s).filter((q) => q.id !== p.id);
  if (!mates.length) return false;
  if (s.leader === p.id) return true;
  return p.char === "knight" || p.char === "scout" || p.char === "healer" && p.uses > 0 && living(s).some((q) => q.hearts < CFG.hearts.max) || p.char === "thief" && p.uses > 0 && mates.some((q) => q.gold > 0);
}
function settle(s, now) {
  if (s.pausedLeft !== null || s.phase === "lobby" || s.phase === "finale") return;
  if (READY_PHASES.includes(s.phase) && !s.players.some((p) => !isBot(p))) return;
  if (!SCENES.includes(s.phase) && waiting(s).length === 0) s.deadline = Math.min(s.deadline, Math.max(now, s.start + CFG.time[s.phase][1] * 1e3 * s.speed));
}
function phaseLen(s, phase) {
  const g = s.groups[0];
  switch (phase) {
    case "intro":
      return 8;
    case "bossIntro":
      return 7;
    case "tally":
      return tallyLen(Object.keys(g.votes).length);
    case "opening":
      return sceneLen(opening(g.pre, g.winner, g.doors[g.winner].room), 0);
    case "reveal":
      return sceneLen(g.ev);
    case "bossReveal":
      return sceneLen(s.boss.ev);
    default:
      return CFG.time[phase][0] * (s.slow ? CFG.relaxed : 1);
  }
}
function enter(s, phase, now) {
  s.phase = phase;
  s.start = now;
  s.ready = [];
  s.deadline = now + phaseLen(s, phase) * 1e3 * s.speed;
  if (phase === "finale" || phase === "lobby") s.deadline = 0;
  botPhase(s);
  settle(s, now);
}
var has = (p, i) => p.items.includes(i);
var drop = (p, i) => {
  p.items = p.items.filter((x) => x !== i);
};
var peeks = (p) => (p.char === "scout" ? p.uses : 0) + (has(p, "lantern") ? 1 : 0);
var stock = (s) => s.campDone && last(s) ? ["armor", "sword", "elixir"] : ITEMS;
function shopOver(s) {
  for (const p of living(s)) for (const i of s.buy[p.id] ?? []) {
    p.gold -= CFG.items[i];
    if (i === "elixir") heal(p, 1);
    else p.items.push(i);
  }
  s.buy = {};
}
function award(p, n) {
  p.glory += n;
}
function goal(p, n) {
  const g = Math.min(n, CFG.goalCap - p.goal);
  if (g > 0) {
    p.goal += g;
    award(p, g);
  }
}
function hurt(s, id, n, ev, shields) {
  let p = P(s, id);
  if (!p.alive || n <= 0) return;
  const k = shields[id] ? P(s, shields[id]) : null;
  if (k && k.alive && k.id !== id) {
    ev.push({ k: "block", by: k.id, to: id, n });
    goal(k, n * CFG.knight.perHeart);
    k.stats.shielded += n;
    p = k;
  }
  if (p.char === "knight" && p.freeHit) {
    p.freeHit = false;
    ev.push({ k: "armor", who: p.id });
    n--;
  }
  if (n > 0 && has(p, "armor")) {
    drop(p, "armor");
    ev.push({ k: "armor", who: p.id });
    n--;
  }
  n = Math.min(n, p.hearts);
  if (n <= 0) return;
  p.hearts -= n;
  p.stats.lost += n;
  s.heartsLost += n;
  ev.push({ k: "hit", who: p.id, n });
  if (p.loyalty !== "servant") {
    for (const v of s.players) if (v.loyalty === "servant") {
      const g = Math.min(n * CFG.servant.perHeart, CFG.servant.capPerFloor - v.servantFloor);
      v.servantFloor += g;
      v.hidden += g;
    }
  }
  if (p.hearts === 0) {
    p.alive = false;
    p.stats.deaths++;
    ev.push({ k: "death", who: p.id, n: p.gold });
    p.gold = 0;
    if (s.leader === p.id) crown(s);
  }
}
function crown(s) {
  const l = living(s);
  if (!l.length) return;
  const m = Math.min(...l.map((p) => p.glory));
  s.leader = pick(s, l.filter((p) => p.glory === m)).id;
}
function heal(p, n) {
  const g = Math.min(n, CFG.hearts.max - p.hearts);
  if (g > 0) p.hearts += g;
  return Math.max(0, g);
}
function bets(s, ev) {
  const hit = new Set(ev.filter((e) => e.k === "hit").map((e) => e.who));
  for (const [id, a] of Object.entries(s.act)) if (a.bet && !P(s, id).alive && hit.has(a.bet)) {
    award(P(s, id), CFG.ghostBet);
    ev.push({ k: "bet", who: id });
  }
}
function startFloor(s, now) {
  s.stop = 0;
  s.route = null;
  s.pathVotes = {};
  s.calm = rnd(s) < 0.5 ? "A" : "B";
  s.boss = null;
  s.wiped = false;
  s.groups = [];
  s.campPick = null;
  s.campDone = null;
  for (const p of s.players) {
    if (!p.alive) {
      p.alive = true;
      p.hearts = CFG.hearts.revive;
    }
    p.goal = 0;
    p.servantFloor = 0;
    p.freeHit = p.char === "knight";
    if (p.char === "merchant") p.gold += CFG.merchant.purse;
    p.uses = p.char === "healer" ? CFG.healer.uses : p.char === "thief" ? CFG.thief.uses : p.char === "scout" ? CFG.scout.uses : 0;
    p.power = true;
  }
  if (s.floor === 0) s.leader = pick(s, s.players).id;
  else crown(s);
  enter(s, "intro", now);
}
var DANGER = {
  road: [["treasure", 16], ["trapped", 26], ["trap", 24], ["monster", 26]],
  halls: [["treasure", 14], ["trapped", 30], ["trap", 28], ["monster", 22]],
  lair: [["treasure", 12], ["trapped", 32], ["trap", 24], ["monster", 28]]
};
var MOOD = { calm: { treasure: 4, trapped: 0.8, trap: 0.7, monster: 0.7 }, rich: { treasure: 0.5, trapped: 1.4 } };
var isRich = (s) => (s.stop === 1 || s.stop === 2) && !!s.route && s.route !== s.calm;
function makeDoors(s, count, mood) {
  const odds = DANGER[s.themes[s.floor]].map(([r, w]) => [r, w * (mood ? MOOD[mood][r] ?? 1 : 1)]);
  let kinds;
  do {
    kinds = ["treasure"];
    while (kinds.length < count) {
      const k = weighted(s, odds);
      if (kinds.filter((x) => x === k).length < 2) kinds.push(k);
    }
  } while (!kinds.some((k) => FACTS[k].includes("blood")));
  if (s.force) kinds.fill(s.force);
  const marks = shuffle(s, [...MARKS]).slice(0, count);
  return shuffle(s, kinds).map((room, i) => ({ room, mark: marks[i] }));
}
function dealClues(s, g) {
  const ps = shuffle(s, liveIn(s, g)), D = g.doors, on = D.map((d) => d.mark), start = Math.floor(rnd(s) * D.length);
  const told = D.map((d) => shuffle(s, FACTS[d.room])), used = D.map(() => 0);
  const fakes = D.filter((d) => !on.includes(twin(d.mark))), decoys = shuffle(s, fakes).slice(0, ps.length >= 6 ? 2 : ps.length >= 4 ? 1 : 0);
  ps.forEach((p, i) => {
    const door = (start + i) % D.length;
    const decoy = decoys[i];
    if (decoy) {
      const f = pick(s, FACTS[decoy.room]), flip = { gold: "nogold", nogold: "gold", blood: "quiet", quiet: "blood" };
      p.clue = { door, mark: on[door], about: twin(decoy.mark), fact: flip[f] };
      return;
    }
    const others = D.map((_, k2) => k2).filter((k2) => k2 !== door), low = Math.min(...others.map((k2) => used[k2])), k = pick(s, others.filter((x) => used[x] === low));
    p.clue = { door, mark: on[door], about: on[k], fact: told[k][used[k]++ % told[k].length] };
  });
}
function startStop(s, now) {
  s.act = {};
  s.vanguardPick = null;
  s.tiePick = null;
  s.offers = [];
  s.claims = [];
  for (const p of s.players) {
    p.clue = null;
    p.notes = [];
  }
  const mid = s.stop === 1 || s.stop === 2, r = s.route ?? "A", loc = s.stop === 0 ? "s0" : s.stop === 3 ? "s3" : r.toLowerCase() + s.stop;
  s.groups = [{ id: "A", loc, players: s.players.map((p) => p.id), doors: makeDoors(s, living(s).length >= 4 ? CFG.doors.many : CFG.doors.few, mid ? r === s.calm ? "calm" : "rich" : void 0), votes: {}, winner: null, tied: [], vanguard: null, seals: [], fights: {}, powers: {}, pre: [], ev: [] }];
  s.groups.forEach((g) => dealClues(s, g));
  enter(s, "clues", now);
}
function beginBoss(s, now) {
  const n = living(s).length, kind = last(s) ? "dragon" : s.themes[s.floor] === "road" ? "gatekeeper" : "golem";
  const extra = kind === "dragon" ? Math.floor(s.heartsLost / (CFG.boss.dragonHeartsPerHp * s.floors)) : 0;
  const hp = Math.round(n * (kind === "dragon" ? CFG.boss.dragonHpPerPlayer : CFG.boss.hpPerPlayer)) - CFG.boss.fewer + extra;
  s.act = {};
  s.boss = { kind, hp, max: hp, extra, round: 1, dmg: {}, choice: {}, lastGuard: [], ev: [], dead: false };
  enter(s, "bossIntro", now);
}
function resolveAct(s) {
  const shields = {};
  for (const g of s.groups) {
    const L = liveIn(s, g);
    if (s.leader && L.some((p) => p.id === s.leader) && L.length > 1) {
      g.vanguard = L.some((p) => p.id === s.vanguardPick && p.id !== s.leader) ? s.vanguardPick : pick(s, L.filter((p) => p.id !== s.leader)).id;
      g.pre.push({ k: "vanguard", who: g.vanguard });
    }
    for (const o of s.offers) if (g.players.includes(o.from)) g.pre.push({ k: "offer", by: o.from });
    const by = (c) => L.filter((p) => p.char === c && s.act[p.id]?.target);
    for (const k of by("knight")) {
      const to = s.act[k.id].target;
      shields[to] = k.id;
      g.pre.push({ k: "shield", by: k.id, to });
    }
    for (const h of by("healer")) {
      const t = P(s, s.act[h.id].target);
      if (h.uses < 1 || !t.alive || t.hearts >= CFG.hearts.max) continue;
      h.uses--;
      heal(t, 1);
      if (t.id !== h.id) {
        goal(h, CFG.healer.perHeart);
        h.stats.healed++;
      }
      g.pre.push({ k: "heal", by: h.id, to: t.id });
    }
    for (const t of by("thief")) {
      const v = P(s, s.act[t.id].target);
      if (t.uses < 1 || !v.alive || !t.alive || v.gold < 1) continue;
      t.uses--;
      if (rnd(s) < (v.gold > t.gold ? CFG.thief.richer : CFG.thief.poorer)) {
        const n = Math.min(CFG.thief.max, v.gold);
        v.gold -= n;
        t.gold += n;
        t.stats.robbed += n;
        goal(t, CFG.thief.perRob);
        g.pre.push({ k: "rob", by: t.id, to: v.id, ok: true, n });
      } else {
        g.pre.push({ k: "rob", by: t.id, to: v.id, ok: false });
        hurt(s, t.id, 1, g.pre, shields);
      }
    }
  }
  return shields;
}
var needed = (n) => Math.ceil(n * CFG.monster.needShare);
function resolveRooms(s) {
  const shields = {};
  for (const g of s.groups) for (const e of g.pre) if (e.k === "shield") shields[e.to] = e.by;
  const rooms = [];
  for (const g of s.groups) {
    const room = g.doors[g.winner].room, L = liveIn(s, g);
    rooms.push(room);
    const before = g.ev.length;
    const gold = (p, n2) => {
      p.gold += n2;
      g.ev.push({ k: "gold", who: p.id, n: n2 });
    };
    const van = L.find((p) => p.id === g.vanguard)?.id ?? null;
    if (L.length) {
      if (room === "treasure" || room === "trapped") L.forEach((p) => gold(p, CFG.gold.treasure + (isRich(s) ? CFG.gold.richBonus : 0) + (has(p, "sack") ? CFG.shop.sack : 0) + (p.id === van ? CFG.gold.vanguardBonus : 0)));
      if (room === "trapped") g.ev.push({ k: "sprung" }), hurt(s, van ?? pick(s, L).id, 1, g.ev, shields);
      if (room === "trap") {
        const first = van ?? pick(s, L).id, rest = L.filter((p) => p.id !== first);
        hurt(s, first, 1, g.ev, shields);
        if (rest.length) hurt(s, pick(s, rest).id, 1, g.ev, shields);
      }
      if (room === "monster") {
        for (const p of L) g.fights[p.id] ??= true;
        const U = usePowers(s, L.filter((p) => g.powers[p.id])), gone = U("thief"), R = L.filter((p) => !gone.includes(p));
        const F = R.filter((p) => g.fights[p.id]), S = R.filter((p) => !g.fights[p.id]), song = U("bard").length;
        const might = F.reduce((a, p) => a + (U("scout").includes(p) ? CFG.power.scoutHit : 1) + (has(p, "sword") ? CFG.shop.sword : 0) + song, 0);
        g.beaten = might >= needed(R.length);
        const fell = () => g.ev.push({ k: "monster", ok: g.beaten, n: F.length }), harm = guarded(s, U, g.ev, shields);
        L.forEach((p) => g.ev.push(g.powers[p.id] ? { k: "power", by: p.id, act: p.char } : { k: g.fights[p.id] ? "fights" : "sneaks", who: p.id }));
        U("merchant").forEach((p) => p.gold -= CFG.power.bribe);
        gone.forEach((p) => gold(p, CFG.power.thiefGold));
        healPower(s, U, g.ev);
        if (!g.beaten) {
          fell();
          R.forEach((p) => harm(p.id, 1));
        } else if (!S.length) {
          fell();
          F.forEach((p) => gold(p, CFG.monster.allFight));
        } else if (S.length === 1) {
          g.ev.push({ k: "away", who: S[0].id });
          gold(S[0], CFG.monster.loneSneak);
          harm(pick(s, F).id, 1);
          fell();
        } else {
          g.ev.push({ k: "caught" });
          S.forEach((p) => harm(p.id, 1));
          fell();
          F.forEach((p) => {
            if (p.alive) gold(p, CFG.monster.fighter);
          });
        }
        if (song) F.forEach((p) => {
          if (p.alive) gold(p, song * CFG.power.bardGold);
        });
        harm.end();
      }
    }
    const harmed = g.ev.slice(before).some((e) => e.k === "hit");
    for (const p of L) {
      if (p.char === "bard" && g.votes[p.id] === g.winner && !harmed) goal(p, CFG.bard.perRoom);
      if (p.char === "scout" && s.act[p.id]?.guess === room) goal(p, CFG.scout.perGuess);
    }
  }
  const all = s.groups.flatMap((g) => g.ev);
  const n = all.length;
  bets(s, all);
  if (all.length > n) s.groups[0].ev.push(...all.slice(n));
  s.hist.push({ floor: s.floor, stop: s.stop, route: s.route, rooms });
}
function usePowers(s, who) {
  for (const p of who) {
    p.power = false;
    goal(p, CFG.power.glory);
  }
  return (c) => who.filter((p) => p.char === c);
}
var canPower = (p) => p.power && (p.char !== "merchant" || p.gold >= CFG.power.bribe);
function healPower(s, U, ev) {
  for (const h of U("healer")) for (const t of shuffle(s, living(s)).filter((p) => p.hearts < CFG.hearts.max).sort((a, b) => a.hearts - b.hearts).slice(0, CFG.power.healed)) {
    heal(t, 1);
    ev.push({ k: "heal", by: h.id, to: t.id });
    if (t !== h) {
      goal(h, CFG.healer.perHeart);
      h.stats.healed++;
    }
  }
}
function guarded(s, U, ev, shields) {
  const wall = U("knight")[0], bribe = U("merchant")[0];
  let blocked = 0, told = false;
  const f = (id, n) => {
    if (bribe) {
      if (!told) ev.push({ k: "bribed" });
      told = true;
      return;
    }
    if (wall && wall.id !== id && P(s, id).alive) {
      blocked++;
      ev.push({ k: "block", by: wall.id, to: id, n });
      goal(wall, CFG.knight.perHeart);
      wall.stats.shielded += n;
      return;
    }
    if (wall && wall.id === id) {
      blocked++;
      return;
    }
    hurt(s, id, n, ev, shields);
  };
  f.end = () => {
    if (blocked) hurt(s, wall.id, 1, ev, {});
  };
  return f;
}
function resolveBoss(s) {
  const b = s.boss, L = living(s);
  b.ev = [];
  for (const p of L) {
    const a = b.choice[p.id];
    if (!a) b.choice[p.id] = "guard";
    else if (a === "strong" && p.gold < CFG.gold.strongStrike || a === "power" && !canPower(p)) b.choice[p.id] = "strike";
  }
  if (b.kind === "golem") {
    const p = pick(s, L);
    b.choice[p.id] = pick(s, ["strike", "guard", "loot"]);
    b.ev.push({ k: "scramble", who: p.id });
  }
  const U = usePowers(s, L.filter((p) => b.choice[p.id] === "power")), gone = U("thief"), song = U("bard").length;
  const gold = (p, n) => {
    p.gold += n;
    b.ev.push({ k: "gold", who: p.id, n });
  };
  for (const c of CHARS) for (const p of U(c)) {
    b.ev.push({ k: "power", by: p.id, act: c });
    if (c === "merchant") p.gold -= CFG.power.bribe;
    if (c === "thief") gold(p, CFG.power.thiefGold);
  }
  healPower(s, U, b.ev);
  for (const p of L) {
    const a = b.choice[p.id];
    if (gone.includes(p)) continue;
    if (a === "guard" || a === "loot") {
      b.ev.push({ k: "did", who: p.id, act: a });
      if (a === "loot") p.gold += CFG.gold.loot;
      continue;
    }
    const n = (a === "strong" ? 2 : a === "power" && p.char === "scout" ? CFG.power.scoutHit : 1) + (has(p, "sword") ? CFG.shop.sword : 0) + song;
    if (a === "strong") p.gold -= CFG.gold.strongStrike;
    b.ev.push({ k: "did", who: p.id, act: a === "power" ? "strike" : a, n });
    b.hp -= n;
    b.dmg[p.id] = (b.dmg[p.id] ?? 0) + n;
    p.stats.dmg += n;
    if (song) gold(p, song * CFG.power.bardGold);
  }
  if (b.hp <= 0) {
    b.hp = 0;
    b.dead = true;
    b.ev.push({ k: "dead" });
  } else {
    const T2 = L.filter((p) => !gone.includes(p)), n = Math.ceil(T2.length * CFG.boss.hitShare);
    let t = shuffle(s, T2.map((p) => p.id));
    if (b.kind === "dragon") {
      const m = Math.max(...T2.map((p) => p.gold));
      if (m > 0) {
        const r = pick(s, T2.filter((p) => p.gold === m)).id;
        t = [r, ...t.filter((i) => i !== r)];
      }
    }
    const harm = guarded(s, U, b.ev, {});
    const strike = (id, kind) => {
      const a = b.choice[id];
      if (!U("merchant").length) b.ev.push({ k: kind, who: id, ok: a !== "guard" });
      if (a !== "guard") harm(id, a === "loot" ? 2 : 1);
    };
    t.slice(0, n).forEach((i) => strike(i, "attack"));
    if (b.kind === "gatekeeper" && b.round > 1) {
      const c = T2.filter((p) => p.alive && !b.lastGuard.includes(p.id));
      if (c.length) strike(pick(s, c).id, "bandit");
    }
    harm.end();
  }
  bets(s, b.ev);
  b.lastGuard = L.filter((p) => b.choice[p.id] === "guard").map((p) => p.id);
}
function bossOver(s) {
  const b = s.boss;
  if (last(s)) s.dragonDead = b.dead;
  if (b.dead) {
    const m = Math.max(0, ...Object.values(b.dmg));
    for (const p of living(s)) award(p, CFG.boss.kill + (m && b.dmg[p.id] === m ? CFG.boss.topDamage : 0));
  } else for (const p of living(s)) p.gold -= Math.floor(p.gold / 2);
}
function endFloor(s, now) {
  for (const p of s.players) if (p.alive) {
    if (last(s)) {
      award(p, p.gold);
      p.banked += p.gold;
      p.gold = 0;
    } else {
      const c = s.bank[p.id] ?? { hearts: 0, bank: p.gold };
      p.hearts += c.hearts;
      p.gold -= c.hearts * CFG.hearts.price + c.bank;
      p.banked += c.bank;
      award(p, c.bank);
    }
    award(p, p.hearts);
  }
  if (last(s)) finale(s, now);
  else enter(s, "scores", now);
}
function finale(s, now) {
  s.dragonDead = !!s.dragonDead;
  for (const p of s.players) {
    if (p.loyalty === "hero" && s.dragonDead) p.hidden += CFG.hero.dragonDead * s.floors;
    if (p.loyalty === "servant" && !s.dragonDead) p.hidden += CFG.servant.dragonAlive * s.floors;
  }
  enter(s, "finale", now);
}
var ranking = (s) => [...s.players].sort((a, b) => b.glory + b.hidden - a.glory - a.hidden || b.banked - a.banked);
var spoilsPot = (s) => living(s).length * CFG.spoils.perPlayer;
function afterReveal(s, now) {
  if (!living(s).length) return wipe(s, now);
  s.stop++;
  if (s.stop >= CFG.stops) return enter(s, "camp", now);
  if (s.stop === 1) return enter(s, "fork", now);
  startStop(s, now);
}
function wipe(s, now) {
  s.wiped = true;
  s.bank = {};
  if (last(s)) {
    s.dragonDead = false;
    finale(s, now);
  } else {
    s.before = {};
    enter(s, "scores", now);
  }
}
function advance(s, now) {
  switch (s.phase) {
    case "roles":
      s.buy = {};
      return enter(s, "shop", now);
    case "shop":
      shopOver(s);
      return s.campDone ? beginBoss(s, now) : startFloor(s, now);
    case "intro":
      return startStop(s, now);
    case "fork": {
      const n = (x) => Object.values(s.pathVotes).filter((v) => v === x).length, a = n("A"), b = n("B");
      s.route = a !== b ? a > b ? "A" : "B" : s.pathVotes[s.leader ?? ""] ?? pick(s, ["A", "B"]);
      return startStop(s, now);
    }
    case "clues":
      return enter(s, "talk", now);
    case "talk":
      return enter(s, "vote", now);
    case "vote": {
      for (const o of s.offers) if (o.status === "open") o.status = "no";
      for (const g of s.groups) {
        g.seals = g.seals.filter((id) => g.votes[id] !== void 0);
        g.seals.forEach((id) => drop(P(s, id), "seal"));
        const c = g.doors.map((_, i) => Object.entries(g.votes).reduce((a, [id, v]) => a + (v === i ? g.seals.includes(id) ? 2 : 1 : 0), 0)), m = Math.max(...c);
        const top = c.flatMap((n, i) => n === m ? [i] : []);
        if (top.length === 1) g.winner = top[0];
        else {
          g.tied = top;
          if (!liveIn(s, g).some((p) => p.id === s.leader)) g.winner = pick(s, top);
        }
      }
      return enter(s, "tally", now);
    }
    case "tally":
      return enter(s, s.groups[0].winner === null ? "tie" : "act", now);
    case "tie":
      for (const g of s.groups) if (g.winner === null) g.winner = s.tiePick !== null && g.tied.includes(s.tiePick) ? s.tiePick : pick(s, g.tied);
      return enter(s, "act", now);
    case "act":
      resolveAct(s);
      return enter(s, "opening", now);
    case "opening": {
      const g = s.groups[0];
      if (g.doors[g.winner].room === "monster" && liveIn(s, g).length) return enter(s, "monster", now);
      resolveRooms(s);
      return enter(s, "reveal", now);
    }
    case "monster":
      resolveRooms(s);
      return enter(s, "reveal", now);
    case "reveal":
      return afterReveal(s, now);
    case "camp": {
      const c = s.campPick ?? pick(s, ["hearts", "gold"]);
      s.campDone = c;
      living(s).forEach((p) => {
        if (c === "hearts") heal(p, 1);
        else p.gold += CFG.gold.campGold;
      });
      s.buy = {};
      return enter(s, "shop", now);
    }
    case "bossIntro":
      return enter(s, "bossPick", now);
    case "bossPick":
      resolveBoss(s);
      return enter(s, "bossReveal", now);
    case "bossReveal": {
      const b = s.boss;
      if (!b.dead && living(s).length && b.round < CFG.boss.rounds) {
        b.round++;
        b.choice = {};
        s.act = {};
        return enter(s, "bossPick", now);
      }
      s.split = null;
      s.bank = {};
      bossOver(s);
      if (!living(s).length) return wipe(s, now);
      return b.dead ? enter(s, "spoils", now) : last(s) ? endFloor(s, now) : enter(s, "bank", now);
    }
    case "spoils": {
      const sp = s.split ?? randomSpoils(s);
      s.split = sp;
      for (const [id, n] of Object.entries(sp)) P(s, id).gold += n;
      return last(s) ? endFloor(s, now) : enter(s, "bank", now);
    }
    case "bank":
      return endFloor(s, now);
    case "scores":
      s.before = Object.fromEntries(s.players.map((p) => [p.id, p.glory]));
      s.floor++;
      return startFloor(s, now);
  }
}
function randomSpoils(s) {
  const l = living(s), r = Object.fromEntries(l.map((p) => [p.id, 0]));
  for (let i = 0; i < spoilsPot(s); i++) r[pick(s, l.filter((p) => r[p.id] < CFG.spoils.maxEach)).id]++;
  return r;
}
function tick(s, now) {
  if (s.phase === "lobby" || s.phase === "finale" || s.pausedLeft !== null || now < s.deadline) return false;
  advance(s, now);
  s.v++;
  return true;
}
function play(s, who, i, now) {
  const host = who === "host";
  if (host) hostIntent(s, i, now);
  else playerIntent(s, who, i);
  settle(s, now);
  s.v++;
}
function hostIntent(s, i, now) {
  switch (i.t) {
    case "start":
      if (s.phase !== "lobby") no("phase");
      if (s.players.length < CFG.players.min) no("needPlayers");
      s.themes = themesFor(s.floors);
      for (const p of shuffle(s, s.players)) if (!p.char) p.char = pick(s, CHARS.filter((c) => charFree(s, p.id, c)));
      shuffle(s, s.players).slice(0, s.players.length >= CFG.players.twoServantsFrom ? 2 : 1).forEach((p) => p.loyalty = "servant");
      s.players.forEach((p) => {
        p.hearts = CFG.hearts.start;
        p.gold = CFG.gold.start;
      });
      return enter(s, "roles", now);
    case "floors":
      if (s.phase !== "lobby" || ![1, 2, 3].includes(i.n)) no("phase");
      s.floors = i.n;
      s.floorsSet = true;
      return;
    case "pace":
      if (s.phase !== "lobby") no("phase");
      s.slow = i.slow === true;
      return;
    case "hostLang":
      if (!LANG_IDS.includes(i.lang)) no("bad");
      s.hostLang = i.lang;
      return;
    case "addBot": {
      const used = s.players.map((p) => p.name);
      const id = "b" + s.seq++;
      return addPlayer(s, id, pick(s, BOTS.filter((b) => !used.includes(b))), s.hostLang, true);
    }
    case "kick":
      if (s.phase !== "lobby") no("phase");
      s.players = s.players.filter((p) => p.id !== i.id);
      defaultFloors(s);
      return;
    case "toBot": {
      const p = P(s, i.id);
      if (!p || s.phase === "lobby") no("bad");
      p.away = !p.away;
      if (p.away && s.phase !== "finale") botPhase(s, p.id);
      return;
    }
    case "pause":
      if (s.pausedLeft === null && s.deadline) s.pausedLeft = Math.max(0, s.deadline - now);
      return;
    case "resume":
      if (s.pausedLeft !== null) {
        s.deadline = now + s.pausedLeft;
        s.start = Math.min(s.start, now);
        s.pausedLeft = null;
      }
      return;
    case "skip":
      if (s.phase === "lobby" || s.phase === "finale") no("phase");
      if (s.pausedLeft !== null) s.pausedLeft = null;
      advance(s, now);
      return;
    case "again": {
      if (s.phase !== "finale") no("phase");
      const f = createGame(s.rng, s.hostLang);
      const old = s.players, v = s.v, sp = s.speed, fl = s.floors, fs = s.floorsSet, seq = s.seq, slow = s.slow;
      Object.assign(s, f, { v, speed: sp, floors: fl, floorsSet: fs, seq, slow });
      old.forEach((p) => {
        addPlayer(s, p.id, p.name, p.lang, p.bot);
        P(s, p.id).char = p.char;
      });
      return;
    }
    default:
      no("host");
  }
}
function playerIntent(s, id, i) {
  const p = P(s, id);
  if (!p) no("gone");
  if (p.away) p.away = false;
  const g = groupOf(s, id), need = (...ph) => {
    if (!ph.includes(s.phase)) no("phase");
    if (s.pausedLeft !== null) no("paused");
  };
  const alive = () => {
    if (!p.alive) no("dead");
  }, lead = () => {
    alive();
    if (s.leader !== id) no("leader");
  };
  const mate = (to, self = false) => {
    const t = P(s, to);
    if (!t || !t.alive || !g?.players.includes(to) || !self && to === id) no("target");
    return t;
  };
  const door = (d) => {
    if (!g || !Number.isInteger(d) || !g.doors[d]) no("door");
  };
  switch (i.t) {
    case "char":
      need("lobby");
      if (!CHARS.includes(i.char) || !charFree(s, id, i.char)) no("taken");
      p.char = i.char;
      return;
    case "name":
      need("lobby");
      p.name = cleanName(s, i.name, id);
      return;
    case "buy": {
      need("shop");
      alive();
      const L = i.items, ok = stock(s);
      if (!Array.isArray(L) || L.length > CFG.shop.perVisit || new Set(L).size !== L.length || L.some((x) => !ok.includes(x) || has(p, x)) || L.includes("elixir") && p.hearts >= CFG.hearts.max) no("bad");
      if (L.reduce((a, x) => a + CFG.items[x], 0) > p.gold) no("gold");
      s.buy[id] = [...L];
      return;
    }
    case "seal":
      need("vote");
      alive();
      if (!g || !has(p, "seal")) no("uses");
      g.seals = g.seals.filter((x) => x !== id);
      if (i.on === true) g.seals.push(id);
      return;
    case "lang":
      if (!LANG_IDS.includes(i.lang)) no("bad");
      p.lang = i.lang;
      return;
    case "ready":
      need("roles", "clues", "talk", "act", "scores");
      if (!s.ready.includes(id)) s.ready.push(id);
      return;
    case "vote":
      need("vote");
      alive();
      door(i.door);
      g.votes[id] = i.door;
      return;
    case "tie":
      need("tie");
      lead();
      if (!g?.tied.includes(i.door)) no("door");
      s.tiePick = i.door;
      return;
    case "vanguard":
      need("act");
      lead();
      mate(i.to);
      s.vanguardPick = i.to;
      return;
    case "target": {
      need("act");
      alive();
      if (i.to === null) {
        delete (s.act[id] ??= {}).target;
        return;
      }
      const t = mate(i.to, p.char === "healer");
      if (p.char === "healer") {
        if (p.uses < 1) no("uses");
        if (t.hearts >= CFG.hearts.max) no("target");
      } else if (p.char === "thief") {
        if (p.uses < 1) no("uses");
        if (t.gold < 1) no("target");
      } else if (p.char !== "knight") no("char");
      (s.act[id] ??= {}).target = i.to;
      return;
    }
    case "guess":
      need("act");
      alive();
      if (p.char !== "scout" || !ROOMS.includes(i.room)) no("char");
      (s.act[id] ??= {}).guess = i.room;
      return;
    case "bet":
      need("act", "bossPick");
      if (p.alive) no("alive");
      if (!P(s, i.to)?.alive) no("target");
      (s.act[id] ??= {}).bet = i.to;
      return;
    case "peek": {
      need("talk");
      alive();
      door(i.door);
      if (peeks(p) < 1) no("uses");
      const r = g.doors[i.door].room;
      if (p.char === "scout" && p.uses > 0) p.uses--;
      else drop(p, "lantern");
      p.notes.push({ kind: "peek", door: i.door, room: r });
      return;
    }
    case "offer": {
      need("talk");
      alive();
      const t = mate(i.to);
      door(i.door);
      if (p.char !== "merchant") no("char");
      if (s.offers.some((o2) => o2.from === id)) no("uses");
      if (!Number.isInteger(i.amt) || i.amt < 1 || i.amt > Math.min(p.gold, CFG.merchant.maxOffer)) no("gold");
      const o = { id: s.seq++, from: id, to: t.id, amt: i.amt, door: i.door, status: "open" };
      s.offers.push(o);
      if (isBot(t)) answer(s, o.id, botOffer(s, o));
      return;
    }
    case "answer": {
      need("talk", "vote");
      alive();
      const o = s.offers.find((o2) => o2.id === i.id);
      if (!o || o.to !== id || o.status !== "open") no("bad");
      answer(s, i.id, i.yes);
      return;
    }
    case "say":
      need("talk");
      alive();
      door(i.door);
      if (!ALL_FACTS.includes(i.fact)) no("bad");
      if (s.claims.filter((c) => c.who === id).length >= 3) no("uses");
      s.claims.push({ who: id, kind: "door", door: i.door, fact: i.fact });
      return;
    case "fight":
      need("monster");
      alive();
      if (!g || g.doors[g.winner].room !== "monster") no("phase");
      g.fights[id] = i.yes === true;
      delete g.powers[id];
      return;
    case "power":
      need("monster", "bossPick");
      alive();
      if (!canPower(p)) no("uses");
      if (s.phase === "bossPick") s.boss.choice[id] = "power";
      else {
        if (!g || g.doors[g.winner].room !== "monster") no("phase");
        g.fights[id] = true;
        g.powers[id] = true;
      }
      return;
    case "camp":
      need("camp");
      lead();
      if (i.pick !== "hearts" && i.pick !== "gold") no("bad");
      s.campPick = i.pick;
      return;
    case "path":
      need("fork");
      alive();
      if (i.to !== "A" && i.to !== "B") no("bad");
      s.pathVotes[id] = i.to;
      return;
    case "boss":
      need("bossPick");
      alive();
      if (!["strike", "strong", "guard", "loot"].includes(i.act)) no("bad");
      if (i.act === "strong" && p.gold < CFG.gold.strongStrike) no("gold");
      s.boss.choice[id] = i.act;
      return;
    case "spoils": {
      need("spoils");
      lead();
      let sum2 = 0;
      const r = {};
      for (const q of living(s)) {
        const n = i.split[q.id] ?? 0;
        if (!Number.isInteger(n) || n < 0 || n > CFG.spoils.maxEach) no("bad");
        r[q.id] = n;
        sum2 += n;
      }
      if (sum2 !== spoilsPot(s)) no("bad");
      s.split = r;
      return;
    }
    case "bank": {
      need("bank");
      alive();
      const { hearts: h, bank: b } = i;
      if (![h, b].every((n) => Number.isInteger(n) && n >= 0) || p.hearts + h > CFG.hearts.max || h * CFG.hearts.price + b > p.gold) no("gold");
      s.bank[id] = { hearts: h, bank: b };
      return;
    }
    default:
      no("host");
  }
}
function answer(s, id, yes) {
  const o = s.offers.find((o2) => o2.id === id), m = P(s, o.from), t = P(s, o.to);
  if (yes && m.gold >= o.amt) {
    m.gold -= o.amt;
    t.gold += o.amt;
    o.status = "yes";
    goal(m, CFG.merchant.perDeal);
  } else o.status = "no";
}

// src/engine/view.ts
function viewFor(s, viewer, now) {
  const wait = waiting(s), fin = s.phase === "finale", scores = s.phase === "scores" || fin, me = viewer === "host" ? void 0 : P(s, viewer);
  const grp = (g) => {
    const at = s.phase, shown = at === "reveal", entering = at === "opening", room = g.winner === null ? null : g.doors[g.winner].room, seen = entering && room === "trapped" ? "treasure" : room, monster = s.phase === "monster" && g.winner !== null && g.doors[g.winner].room === "monster";
    return {
      id: g.id,
      loc: g.loc,
      players: g.players,
      doors: g.doors.length,
      winner: g.winner,
      tied: at === "tie" || at === "tally" ? g.tied : [],
      vanguard: g.vanguard ?? (s.phase === "act" && s.vanguardPick && g.players.includes(s.vanguardPick) ? s.vanguardPick : null),
      seals: ["tally", "tie", "act", "opening", "reveal"].includes(at) ? g.seals : [],
      votes: ["tally", "tie", "act", "opening", "reveal"].includes(at) ? g.votes : null,
      room: shown || entering ? seen : monster ? "monster" : null,
      marks: shown || entering ? g.doors.map((d) => d.mark) : null,
      chose: Object.keys(g.fights).length,
      need: needed(g.players.filter((id) => P(s, id).alive).length),
      ev: entering ? opening(g.pre, g.winner, seen) : shown ? g.ev : [],
      beaten: shown ? g.beaten : void 0
    };
  };
  const mg = me && groupOf(s, me.id), doorsUp = ["clues", "talk", "vote", "tie", "act"].includes(s.phase);
  return {
    v: s.v,
    now,
    phase: s.phase,
    start: s.start,
    deadline: s.deadline,
    paused: s.pausedLeft,
    lang: me ? me.lang : s.hostLang,
    slow: s.slow,
    floors: s.floors,
    floor: s.floor,
    stop: s.stop,
    themes: s.themes,
    leader: s.leader,
    players: s.players.map((p) => ({
      id: p.id,
      name: p.name,
      char: p.char,
      bot: p.bot,
      away: p.away,
      hearts: p.hearts,
      gold: p.gold,
      alive: p.alive,
      done: isBot(p) || !wait.includes(p.id),
      ...scores ? { glory: p.glory, gain: p.glory - (s.before[p.id] ?? 0) } : {},
      ...fin ? { hidden: p.hidden, loyalty: p.loyalty, stats: p.stats, banked: p.banked } : {}
    })),
    groups: s.groups.map(grp),
    fork: s.phase === "fork" || s.phase === "clues" && s.stop === 1 ? { calm: s.calm, route: s.phase === "fork" ? null : s.route, tally: s.phase === "fork" ? null : [Object.values(s.pathVotes).filter((x) => x === "A").length, Object.values(s.pathVotes).filter((x) => x === "B").length], mine: me ? s.pathVotes[me.id] ?? null : null } : null,
    claims: s.claims,
    hist: s.hist,
    heartsLost: s.heartsLost,
    boss: s.boss && { kind: s.boss.kind, hp: s.boss.hp, max: s.boss.max, extra: s.boss.extra, round: s.boss.round, dead: s.boss.dead, ev: s.phase === "bossReveal" ? s.boss.ev : [], choice: s.phase === "bossReveal" ? s.boss.choice : null, reward: s.boss.dead },
    shop: s.phase === "shop" ? stock(s) : [],
    camp: s.campDone,
    pot: s.phase === "spoils" ? spoilsPot(s) : 0,
    spoils: s.phase === "bank" || s.phase === "scores" ? s.split : null,
    dragonDead: fin ? s.dragonDead : null,
    wiped: s.wiped,
    order: fin ? ranking(s).map((p) => p.id) : null,
    hasBots: s.players.some(isBot),
    me: me ? {
      id: me.id,
      loyalty: s.phase === "lobby" ? null : me.loyalty,
      partners: me.loyalty === "servant" && s.phase !== "lobby" ? s.players.filter((p) => p.loyalty === "servant" && p.id !== me.id).map((p) => p.id) : [],
      glory: me.glory,
      hidden: me.hidden,
      uses: me.uses,
      goal: me.goal,
      freeHit: me.freeHit,
      clue: doorsUp ? me.clue : null,
      sight: me.loyalty === "servant" && doorsUp ? s.groups.map((g) => ({ group: g.id, doors: g.doors.map((d) => d.room) })) : null,
      notes: doorsUp ? me.notes : [],
      offers: s.offers.filter((o) => o.from === me.id || o.to === me.id),
      vote: mg?.votes[me.id] ?? null,
      target: s.act[me.id]?.target ?? null,
      guess: s.act[me.id]?.guess ?? null,
      bet: s.act[me.id]?.bet ?? null,
      vanguard: s.leader === me.id ? s.vanguardPick : null,
      fight: mg?.fights[me.id] ?? null,
      power: canPower(me),
      powerOn: !!mg?.powers[me.id],
      idle: s.phase === "act" && !canAct(s, me),
      live: s.phase === "vote" && me.char === "bard" && me.alive ? mg?.votes ?? null : null,
      // The bard watches the vote as it happens.
      items: me.items,
      bought: s.buy[me.id] ?? null,
      seal: s.phase === "vote" && !!mg?.seals.includes(me.id),
      peeks: peeks(me),
      boss: s.boss?.choice[me.id] ?? null,
      bank: s.bank[me.id] ?? null,
      ready: s.ready.includes(me.id),
      said: s.claims.filter((c) => c.who === me.id).length,
      lang: me.lang
    } : null
  };
}

// server/handler.ts
var LETTERS = "BCDFGHJKLMNPQRSTVWXZ";
var lang = (l) => LANG_IDS.includes(l) ? l : "en";
var rand = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
async function handle(db, q, clock = Date.now) {
  if (q.op === "create") {
    for (let i = 0; i < 8; i++) {
      const code2 = Array.from({ length: 4 }, () => LETTERS[rand(LETTERS.length)]).join(""), token = crypto.randomUUID();
      const s = createGame(crypto.getRandomValues(new Int32Array(1))[0], lang(q.lang));
      if (await db.insert({ code: code2, v: s.v, state: s, tokens: { [token]: "host" } })) return { code: code2, token, view: viewFor(s, "host", clock()) };
    }
    return { error: "net" };
  }
  const code = String(q.code ?? "").toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) return { error: "noRoom" };
  for (let tries = 0; tries < 12; tries++) {
    const row = await db.get(code);
    if (!row) return { error: "noRoom" };
    const s = row.state, old = row.v, now = clock();
    let who = Object.hasOwn(row.tokens, String(q.token)) ? row.tokens[String(q.token)] : null, token = q.token, changed = tick(s, now), error = null;
    if (q.op === "join") {
      if (!who) {
        const before = structuredClone(s);
        try {
          const id = "p" + s.seq++;
          addPlayer(s, id, String(q.name ?? ""), lang(q.lang));
          token = crypto.randomUUID();
          row.tokens[token] = id;
          who = id;
          changed = true;
        } catch (e) {
          if (!(e instanceof Rule)) throw e;
          row.state = before;
          return { error: e.message };
        }
      }
    } else {
      if (!who || who !== "host" && !s.players.some((p) => p.id === who)) return { error: "gone" };
      if (q.op === "do") {
        const before = structuredClone(s);
        try {
          if (!q.intent || typeof q.intent !== "object") throw new Rule("bad");
          play(s, who, q.intent, now);
          changed = true;
        } catch (e) {
          if (!(e instanceof Rule) && !(e instanceof TypeError)) throw e;
          error = e instanceof Rule ? e.message : "bad";
          Object.assign(s, before);
        }
      }
    }
    if (changed) {
      s.v = old + 1;
      row.v = s.v;
      if (!await db.swap(row, old)) {
        await new Promise((r) => setTimeout(r, 15 + rand(60)));
        continue;
      }
      void db.ping(code, s.v);
    } else if (q.op === "sync" && q.v === old) return { same: true, now: clock() };
    return { ...q.op === "join" ? { token } : {}, ...error ? { error } : {}, view: viewFor(s, who, clock()) };
  }
  return { error: "net" };
}

// server/index.ts
var URL_ = Deno.env.get("SUPABASE_URL");
var KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
var H = { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json" };
var T = `${URL_}/rest/v1/games`;
var store = {
  async get(code) {
    const r = await fetch(`${T}?code=eq.${code}&select=code,v,state,tokens`, { headers: H });
    if (!r.ok) throw new Error(await r.text());
    return (await r.json())[0] ?? null;
  },
  async insert(row) {
    await fetch(`${T}?updated_at=lt.${new Date(Date.now() - 864e5).toISOString()}`, { method: "DELETE", headers: H });
    const r = await fetch(T, { method: "POST", headers: H, body: JSON.stringify(row) });
    if (r.status !== 409 && !r.ok) throw new Error(await r.text());
    return r.ok;
  },
  async swap(row, old) {
    const r = await fetch(`${T}?code=eq.${row.code}&v=eq.${old}&select=v`, { method: "PATCH", headers: { ...H, prefer: "return=representation" }, body: JSON.stringify({ v: row.v, state: row.state, tokens: row.tokens, updated_at: (/* @__PURE__ */ new Date()).toISOString() }) });
    if (!r.ok) throw new Error(await r.text());
    return (await r.json()).length === 1;
  },
  // Only a version number is broadcast. Each device then asks for its own view.
  // It goes out after the answer, so nobody waits for it.
  ping(code, v) {
    const sent = fetch(`${URL_}/realtime/v1/api/broadcast`, { method: "POST", headers: H, body: JSON.stringify({ messages: [{ topic: `room:${code}`, event: "v", payload: { v }, private: false }] }) }).then(() => {
    }, () => {
    });
    if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(sent);
    else return sent;
  }
};
var C = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type,apikey,authorization", "access-control-allow-methods": "POST,OPTIONS", "content-type": "application/json", "cache-control": "no-store" };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: C });
  try {
    const t = await req.text();
    if (t.length > 4e3) return new Response('{"error":"bad"}', { status: 413, headers: C });
    return new Response(JSON.stringify(await handle(store, JSON.parse(t))), { headers: C });
  } catch (e) {
    console.error(e);
    return new Response('{"error":"net"}', { status: 500, headers: C });
  }
});
