// Every tunable number in the game lives here.
export const CFG = {
  players: { min: 4, max: 8, twoServantsFrom: 7 },
  hearts: { start: 3, max: 4, revive: 2, price: 3 },
  gold: { treasure: 2, vanguardBonus: 2, campGold: 2, loot: 2, strongStrike: 2 },
  goalCap: 6,
  knight: { perHeart: 5 },
  healer: { uses: 2, perHeart: 3 },
  thief: { uses: 2, max: 3, richer: 0.75, poorer: 0.45, perRob: 3 },
  scout: { uses: 1, perGuess: 2 },
  merchant: { purse: 2, perDeal: 3, maxOffer: 5 },
  bard: { uses: 1, perRoom: 2 },
  ghostBet: 1,
  servant: { perHeart: 1, capPerFloor: 2, dragonAlive: 3 },
  hero: { dragonDead: 3 },
  boss: { rounds: 3, hpPerPlayer: 2, dragonHpPerPlayer: 2.85, hitShare: 0.5, kill: 3, topDamage: 2, dragonHeartsPerHp: 3 },
  spoils: { perPlayer: 2, maxEach: 4 },
  monster: { zoneWidth: 26, needShare: 0.5 },
  loreShare: 0.35,
  stops: 4,
  // Seconds per phase, and the shortest a phase can last when everyone is done early.
  time: {
    roles: [30, 4], intro: [8, 8], split: [20, 4], clues: [13, 5], talk: [45, 5], vote: [15, 4], tie: [10, 4],
    act: [20, 4], monster: [10, 6], reveal: [13, 13], camp: [15, 5], bossIntro: [6, 6], bossPick: [25, 5],
    bossReveal: [10, 10], spoils: [30, 5], bank: [25, 5], scores: [18, 7], finale: [0, 0], lobby: [0, 0],
  } as Record<string, [number, number]>,
};
