export type Room = 'treasure' | 'trapped' | 'trap' | 'monster';
import type { Mark } from '../art/marks';
export type { Mark };
// What a mark can tell you about the room behind it. Always true, never the whole story.
export type Fact = 'gold' | 'nogold' | 'blood' | 'quiet';
// Bought with gold in the shop. Armour, lantern and seal are used up. Sword and sack last all game. Elixir works at once.
export type Item = 'armor' | 'sword' | 'elixir' | 'lantern' | 'sack' | 'seal';
export type Char = 'knight' | 'healer' | 'thief' | 'scout' | 'merchant' | 'bard';
export type Loyalty = 'hero' | 'servant';
export type Theme = 'road' | 'halls' | 'lair';
export type BossKind = 'gatekeeper' | 'golem' | 'dragon';
export type BossAct = 'strike' | 'strong' | 'guard' | 'loot' | 'power';
export type Lang = 'en' | 'pt' | 'es' | 'it';
export type Path = 'A' | 'B';
export type Phase = 'lobby' | 'roles' | 'shop' | 'intro' | 'fork' | 'clues' | 'talk' | 'vote' | 'tally' | 'tie' | 'act' | 'opening' | 'monster' | 'reveal'
  | 'camp' | 'bossIntro' | 'bossPick' | 'bossReveal' | 'spoils' | 'bank' | 'scores' | 'finale';
// Two pieces that never fit each other: a mark on one door, and what a different mark means.
export type Clue = { door: number; mark: Mark; about: Mark; fact: Fact };
export type Note = { kind: 'peek'; door: number; room: Room };
export type Ev = { k: string; who?: string; by?: string; to?: string; n?: number; ok?: boolean; free?: boolean; act?: string };
export type Door = { room: Room; mark: Mark };
export type Group = {
  id: 'A' | 'B'; loc: string; players: string[]; doors: Door[]; votes: Record<string, number>; winner: number | null; tied: number[];
  vanguard: string | null; pre: Ev[]; seals: string[]; fights: Record<string, boolean>; powers: Record<string, boolean>; ev: Ev[]; beaten?: boolean;
};
export type Offer = { id: number; from: string; to: string; amt: number; door: number; status: 'open' | 'yes' | 'no' };
export type Claim = { who: string } & ({ kind: 'saw'; door: number; mark: Mark } | { kind: 'means'; mark: Mark; fact: Fact } | { kind: 'door'; door: number; fact: Fact });
export type Player = {
  id: string; name: string; char: Char | null; lang: Lang; bot: boolean; away: boolean;
  hearts: number; gold: number; glory: number; hidden: number; banked: number; alive: boolean; loyalty: Loyalty;
  goal: number; servantFloor: number; uses: number; power: boolean; freeHit: boolean; clue: Clue | null; notes: Note[]; items: Item[];
  stats: { lost: number; dmg: number; robbed: number; healed: number; shielded: number; deaths: number };
};
export type Boss = {
  kind: BossKind; hp: number; max: number; extra: number; round: number; dmg: Record<string, number>; choice: Record<string, BossAct>;
  lastGuard: string[]; ev: Ev[]; dead: boolean;
};
export type State = {
  v: number; rng: number; phase: Phase; start: number; deadline: number; pausedLeft: number | null; speed: number; slow: boolean;
  hostLang: Lang; floors: number; floorsSet: boolean; floor: number; stop: number; themes: Theme[]; leader: string | null;
  players: Player[]; groups: Group[]; calm: Path; route: Path | null; pathVotes: Record<string, Path>; ready: string[];
  act: Record<string, { target?: string; guess?: Room; bet?: string }>; vanguardPick: string | null; tiePick: number | null;
  offers: Offer[]; claims: Claim[]; heartsLost: number; boss: Boss | null; campPick: 'hearts' | 'gold' | null; campDone: 'hearts' | 'gold' | null;
  split: Record<string, number> | null; bank: Record<string, { hearts: number; bank: number }>; dragonDead: boolean | null; wiped: boolean;
  buy: Record<string, Item[]>; before: Record<string, number>; seq: number; hist: { floor: number; stop: number; route: Path | null; rooms: Room[] }[]; force: Room | null;
};
export type Intent =
  | { t: 'char'; char: Char } | { t: 'lang'; lang: Lang } | { t: 'ready' } | { t: 'vote'; door: number } | { t: 'tie'; door: number }
  | { t: 'vanguard'; to: string } | { t: 'target'; to: string | null } | { t: 'guess'; room: Room } | { t: 'bet'; to: string }
  | { t: 'peek'; door: number } | { t: 'offer'; to: string; amt: number; door: number }
  | { t: 'answer'; id: number; yes: boolean } | { t: 'say'; door: number; fact: Fact } | { t: 'fight'; yes: boolean } | { t: 'power' }
  | { t: 'camp'; pick: 'hearts' | 'gold' } | { t: 'path'; to: Path } | { t: 'buy'; items: Item[] } | { t: 'seal'; on: boolean } | { t: 'name'; name: string } | { t: 'boss'; act: BossAct }
  | { t: 'spoils'; split: Record<string, number> } | { t: 'bank'; hearts: number; bank: number }
  // host only
  | { t: 'start' } | { t: 'floors'; n: number } | { t: 'pace'; slow: boolean } | { t: 'hostLang'; lang: Lang } | { t: 'addBot' } | { t: 'kick'; id: string }
  | { t: 'pause' } | { t: 'resume' } | { t: 'skip' } | { t: 'toBot'; id: string } | { t: 'again' };
