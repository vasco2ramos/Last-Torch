export type Room = 'treasure' | 'trapped' | 'trap' | 'monster' | 'shrine' | 'empty';
export type Sign = 'coins' | 'torch' | 'silence' | 'scratch' | 'drip' | 'growl' | 'smoke' | 'chant';
export type Char = 'knight' | 'healer' | 'thief' | 'scout' | 'merchant' | 'bard';
export type Loyalty = 'hero' | 'servant';
export type Theme = 'road' | 'halls' | 'lair';
export type BossKind = 'gatekeeper' | 'golem' | 'dragon';
export type BossAct = 'strike' | 'strong' | 'guard' | 'loot';
export type Lang = 'en' | 'pt' | 'es';
export type Phase = 'lobby' | 'roles' | 'intro' | 'split' | 'clues' | 'talk' | 'vote' | 'tie' | 'act' | 'monster' | 'reveal'
  | 'camp' | 'bossIntro' | 'bossPick' | 'bossReveal' | 'spoils' | 'bank' | 'scores' | 'finale';
export type Clue = { kind: 'sign'; door: number; sign: Sign } | { kind: 'means'; sign: Sign; rooms: Room[] } | { kind: 'never'; sign: Sign; room: Room };
export type Note = { kind: 'peek'; door: number; word: 'gold' | 'danger' | 'nothing' } | { kind: 'vote'; who: string; door: number };
export type Ev = { k: string; who?: string; by?: string; to?: string; n?: number; ok?: boolean; free?: boolean; act?: string };
export type Door = { room: Room; signs: Sign[] };
export type Group = {
  id: 'A' | 'B'; loc: string; players: string[]; doors: Door[]; votes: Record<string, number>; winner: number | null; tied: number[];
  vanguard: string | null; swings: Record<string, boolean>; zone: number; ev: Ev[]; beaten?: boolean;
};
export type Offer = { id: number; from: string; to: string; amt: number; door: number; status: 'open' | 'yes' | 'no' };
export type Claim = { who: string; door: number; sign: Sign };
export type Player = {
  id: string; name: string; char: Char | null; lang: Lang; bot: boolean; away: boolean;
  hearts: number; gold: number; glory: number; hidden: number; banked: number; alive: boolean; loyalty: Loyalty;
  goal: number; servantFloor: number; uses: number; freeHit: boolean; clue: Clue | null; notes: Note[];
  stats: { lost: number; dmg: number; robbed: number; healed: number; shielded: number; deaths: number };
};
export type Boss = {
  kind: BossKind; hp: number; max: number; extra: number; round: number; dmg: Record<string, number>; choice: Record<string, BossAct>;
  lastGuard: string[]; ev: Ev[]; dead: boolean;
};
export type State = {
  v: number; rng: number; phase: Phase; start: number; deadline: number; pausedLeft: number | null; speed: number;
  hostLang: Lang; floors: number; floorsSet: boolean; floor: number; stop: number; themes: Theme[]; leader: string | null;
  players: Player[]; groups: Group[]; paths: Record<string, 'A' | 'B'> | null; ready: string[];
  act: Record<string, { target?: string; guess?: Room; bet?: string }>; vanguardPick: string | null; tiePick: number | null;
  offers: Offer[]; claims: Claim[]; heartsLost: number; boss: Boss | null; campPick: 'hearts' | 'gold' | null; campDone: 'hearts' | 'gold' | null;
  split: Record<string, number> | null; bank: Record<string, { hearts: number; bank: number }>; dragonDead: boolean | null; wiped: boolean;
  before: Record<string, number>; seq: number; hist: { floor: number; stop: number; rooms: Room[] }[]; force: Room | null;
};
export type Intent =
  | { t: 'char'; char: Char } | { t: 'lang'; lang: Lang } | { t: 'ready' } | { t: 'vote'; door: number } | { t: 'tie'; door: number }
  | { t: 'vanguard'; to: string } | { t: 'target'; to: string | null } | { t: 'guess'; room: Room } | { t: 'bet'; to: string }
  | { t: 'peek'; door: number } | { t: 'bard'; to: string } | { t: 'offer'; to: string; amt: number; door: number }
  | { t: 'answer'; id: number; yes: boolean } | { t: 'say'; door: number; sign: Sign } | { t: 'swing'; pos: number }
  | { t: 'camp'; pick: 'hearts' | 'gold' } | { t: 'paths'; paths: Record<string, 'A' | 'B'> } | { t: 'boss'; act: BossAct }
  | { t: 'spoils'; split: Record<string, number> } | { t: 'bank'; hearts: number; bank: number }
  // host only
  | { t: 'start' } | { t: 'floors'; n: number } | { t: 'hostLang'; lang: Lang } | { t: 'addBot' } | { t: 'kick'; id: string }
  | { t: 'pause' } | { t: 'resume' } | { t: 'skip' } | { t: 'toBot'; id: string } | { t: 'again' };
