// Every tunable number in the game lives here.
import type { Item } from './types';
export const CFG = {
  players: { min: 4, max: 8, twoServantsFrom: 7 },
  hearts: { start: 3, max: 4, revive: 2, price: 3 },
  // The shop opens before the first floor and at every camp.
  items: { armor: 2, sword: 4, elixir: 3, lantern: 2, sack: 3, seal: 2 } as Record<Item, number>,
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
  doors: { many: 4, few: 3 }, // Three once fewer than 4 players are alive.
  relaxed: 2, // The host's relaxed pace multiplies every thinking phase by this.
  // Seconds per phase, and the shortest a phase can last when everyone is done early.
  time: {
    roles: [15, 4], shop: [25, 4], fork: [20, 4], clues: [12, 5], talk: [45, 5], vote: [15, 4], tie: [10, 3],
    act: [20, 3], monster: [15, 4], camp: [15, 4], bossPick: [20, 4],
    spoils: [30, 4], bank: [25, 4], scores: [15, 6], finale: [0, 0], lobby: [0, 0],
  } as Record<string, [number, number]>,
};
