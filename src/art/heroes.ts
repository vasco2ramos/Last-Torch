import { Px, sprite, hex } from './px';
import type { Char } from '../engine/types';
const PAL: Record<string, string> = {
  k: '#1b1326', s: '#f0b98a', S: '#c9805f', w: '#fff6e0', W: '#d5dcea', g: '#98a3bd', G: '#5d6684', r: '#e8443f', R: '#9c2440', b: '#4f86e0', B: '#2f4a9e',
  y: '#ffd25a', Y: '#cf8a2c', n: '#9a5f38', N: '#5f3528', e: '#6cbf4b', E: '#36763f', p: '#a864d6', P: '#64368f', t: '#4fd0bd', T: '#23808a', o: '#ff8a3c', O: '#c9502a', c: '#f4e3bf', C: '#c7a679', d: '#3a2c4a', D: '#281d38',
};
// Upper bodies, 18 wide by 17 high, facing right. Legs are added below and animated.
const BODY: Record<Char, string[]> = {
  knight: [
    '.....rrr..........',
    '....rrrrrr........',
    '...rrRkkkkkk......',
    '...rRkWWWWWgk.....',
    '...R.kWwWWWWgk....',
    '.....kWWWWWWgk....',
    '.....kgkkkkkkk....',
    '.....kWkyykyyk....',
    '.....kgWWkWWgk....',
    '......kkkkkkkk....',
    '....kkWgrrrrgWk...',
    '...kWWkgrrrrgkWk..',
    '...kWgkgryyrgkgk..',
    '...kggkgRrrRgkgk..',
    '....kskGRRRRGksk..',
    '.....kkYYYyYYkk...',
    '......kgGkkGgk....'],
  healer: [
    '.....kkkkkk.......',
    '....kwwwwwwk......',
    '...kwwwwwwwwk.....',
    '...kwwcccccwk.....',
    '...kwcnnnnnck.....',
    '...kwcnsssssk.....',
    '...kwcssksskk.....',
    '...kwcsskssks.....',
    '...kccSssssSk.....',
    '....kkkSSSkk......',
    '...kwwwtttwwk.....',
    '..kwwkwwtwwkwk....',
    '..kwckwtttwkck....',
    '..kcckwwtwwkck....',
    '...kskccccckskk...',
    '....kkwwwwwwkk....',
    '.....kwcwwcwk.....'],
  thief: [
    '......kkkkk.......',
    '.....kPPPPPkk.....',
    '....kPpppppPPk....',
    '...kPpppppppPk....',
    '...kPpPPPPPPPk....',
    '...kPPkDDDDDDk....',
    '...kPPkDyDDyDk....',
    '...kPPkdddddDk....',
    '....kPPkddddk.....',
    '.....kkkkkkk......',
    '....kPpPPPPpPk....',
    '...kPpkPpPPkpPk...',
    '...kPPkPPpPkPPk...',
    '...kPPknnnnkPPk...',
    '....kskNyYNksk....',
    '.....kkPPPPkk.....',
    '......kPkkPk......'],
  scout: [
    '..........rr......',
    '.....kkkkrrk......',
    '....keeeeerek.....',
    '...keeeeeeeeek....',
    '..kEEEEEEEEEEEkk..',
    '...kkoooooooEEEk..',
    '....koossssskk....',
    '....kosskssks.....',
    '....kosskssks.....',
    '.....kSsssSk......',
    '....kekkSkkek.....',
    '...keekeceekeek...',
    '...kEekeceeekek...',
    '...kEEkEeeEkEEk...',
    '....kskNNyNksk....',
    '.....kkEeeEkk.....',
    '......kEkkEk......'],
  merchant: [
    '.....kkkkkk.......',
    '....kyyyyyyk......',
    '...kyyrrryyyk.....',
    '...kYyyyyyyYk.....',
    '...kYYYYYYYYk.....',
    '....kNssssssk.....',
    '....kNskssksk.....',
    '....kSskssksSk....',
    '....kNNsNNNsk.....',
    '....kNNNNNNNk.....',
    '...kkoNNNNNokk....',
    '..kookoNNNokook...',
    '..kOokooyookoOk...',
    '..kOOkooyookOOk...',
    '...kskOoyoOksk....',
    '....kknnyynkk.....',
    '.....kOOooOk......'],
  bard: [
    '.........tt.......',
    '....kkkktttk......',
    '...kbbbbttbbk.....',
    '..kbbbbbbbbbbk....',
    '..kBBBBBBBBBBk....',
    '...kkyyyyyykk.....',
    '...kyysssssk......',
    '...kyyskssks......',
    '...kyyskssks......',
    '....kySssrSk......',
    '....kkkSSkkk......',
    '...kbkwbbwkbk.....',
    '..kbbkbwwbkbbk....',
    '..kBbkbyybkbBk....',
    '...kskBbbBksk.....',
    '....kkYYYYkk......',
    '.....kBkkBk.......'],
};
const LEG: Record<Char, [string, string]> = { knight: ['g', 'G'], healer: ['c', 'n'], thief: ['d', 'N'], scout: ['n', 'N'], merchant: ['N', 'k'], bard: ['w', 'N'] };
// Held items, drawn over the front hand.
const ITEM: Record<Char, { r: string[]; x: number; y: number }> = {
  knight: { x: 12, y: 5, r: ['...kk', '..kWk', '..kWk', '..kWk', '..kWk', '..kWk', '..kWk', '..kgk', '.kyyyk', '..kNk', '..kNk', '...k.'] },
  healer: { x: 12, y: 2, r: ['.kkk.', 'kttyk', 'ktyyk', '.kkk.', '..kNk', '..kNk', '..kNk', '..kNk', '..kNk', '..kNk', '..kNk', '..kNk', '..kNk', '..kNk', '..kNk', '..kNk'] },
  thief: { x: 13, y: 9, r: ['....k', '...kW', '..kWk', '.kWk.', 'kyk..', '.k...'] },
  scout: { x: 12, y: 5, r: ['.kk...', '.knnk.', '..kwnk', '..kwkn', '..kwkn', '..kw.n', '..kwkn', '..kwkn', '..kwnk', '.knnk.', '.kk...'] },
  merchant: { x: 12, y: 12, r: ['.kkk.', '.kYk.', 'kyyyk', 'kyYyk', 'kYyYk', '.kkk.'] },
  bard: { x: 8, y: 10, r: ['........kk', '......kkNk', '.....kNNk.', '.kkkkNNk..', 'knnnnNk...', 'knkknnk...', 'knkknnk...', 'knnnnk....', '.kkkk.....'] },
};
const TORCH = ['..o..', '.oyo.', 'oywyo', 'oyyyo', '.kNk.', '.kNk.', '.kNk.', '.kNk.'];
export const HW = 24, HH = 22;
const cache = new Map<string, Px>();
export type Pose = 'idle' | 'walk' | 'cheer' | 'hurt';
export function hero(c: Char, f: number, pose: Pose = 'idle'): Px {
  const fr = pose === 'walk' ? f & 3 : pose === 'cheer' ? f & 1 : pose === 'idle' ? f & 1 : 0, key = c + pose + fr; const hit = cache.get(key); if (hit) return hit;
  const p = new Px(HW, HH), [l1, l2] = LEG[c].map(k => hex(PAL[k])), k = hex(PAL.k), dy = pose === 'idle' ? fr : pose === 'walk' ? (fr & 1 ? 0 : 1) : pose === 'cheer' ? (fr ? 0 : 1) : 1;
  const leg = (x: number, up: number, fwd: number) => { p.rect(x - 1 + fwd, 17, 4, 4 - up, k); p.rect(x + fwd, 17, 2, 3 - up, l1); p.rect(x + fwd, 19 - up, 3, 1, l2); p.rect(x - 1 + fwd, 20 - up, 5, 1, k); };
  const st = pose === 'walk' ? [[1, 1, 0, -1], [0, 0, 0, 0], [0, -1, 1, 1], [0, 0, 0, 0]][fr] : [0, 0, 0, 0];
  leg(9, st[2], st[3]); leg(6, st[0], st[1]);
  p.blit(sprite(BODY[c], PAL), 0, dy); const it = ITEM[c]; p.blit(sprite(it.r, PAL), it.x, it.y + dy - (pose === 'cheer' ? 3 : 0));
  cache.set(key, p); return p;
}
export const torchSprite = sprite(TORCH, PAL);
export const crownSprite = sprite(['y..y..y', 'yy.y.yy', 'yyyyyyy', 'YrYbYrY'], PAL);
export const heartSprite = sprite(['.kk.kk.', 'krrkrrk', 'krwrrrk', 'krrrrRk', '.krrRk.', '..kRk..', '...k...'], PAL);
export const heartEmpty = sprite(['.kk.kk.', 'kddkddk', 'kdddddk', 'kdddddk', '.kdddk.', '..kdk..', '...k...'], PAL);
export const coinSprite = sprite(['.kkk.', 'kywyk', 'kyyYk', 'kyyYk', '.kkk.'], PAL);
export const chestSprite = (open: boolean) => sprite(open
  ? ['..kkkkkkkkkkkkkk..', '.kNNNNNNNNNNNNNNk.', '.kDDDDDDDDDDDDDDk.', '.kDyDyyDyyDyyDyDk.', 'kkyywyyyyywyyyyykk', 'kYYyyyYyyyyyYyyYYk', 'kYkkkkkkkkkkkkkkYk', 'kYnnnnnkyyknnnnnYk', 'kYnnnnnkyYknnnnnYk', 'kYNNNNNNkkNNNNNNYk', 'kYNNNNNNNNNNNNNNYk', 'kkkkkkkkkkkkkkkkkk']
  : ['..................', '..................', '..................', '..kkkkkkkkkkkkkk..', '.kYnnnnnnnnnnnnYk.', 'kYnnnnnnnnnnnnnnYk', 'kYkkkkkkyykkkkkkYk', 'kYnnnnnkyyknnnnnYk', 'kYnnnnnkyYknnnnnYk', 'kYNNNNNNkkNNNNNNYk', 'kYNNNNNNNNNNNNNNYk', 'kkkkkkkkkkkkkkkkkk'], PAL);
export const swordIcon = sprite(['......kkk', '.....kWWk', '....kWwWk', '...kWwWk.', 'kk.kwWk..', 'kykkWk...', '.kyyk....', '.kNyyk...', 'kNkkkk...', 'kkk......'], PAL);
export const shieldIcon = sprite(['kkkkkkkkk', 'kWbbWbbgk', 'kbbbWbbBk', 'kWWWWWWgk', 'kbbbWbBBk', 'kbbbWbBBk', '.kbbWBBk.', '..kbgBk..', '...kkk...'], PAL);
export { PAL };
