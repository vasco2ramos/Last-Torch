import { Px, hex } from './px';
// Carved marks, in look-alike pairs. They never have a name on screen: players must describe them.
export const MARKS = ['moon', 'horn', 'snake', 'river', 'eye', 'fish', 'key', 'axe', 'sun', 'flower', 'peaks', 'crown'] as const;
export type Mark = (typeof MARKS)[number];
export const twin = (m: Mark): Mark => MARKS[MARKS.indexOf(m) ^ 1];
const G: Record<Mark, string[]> = {
  moon: ['.....XXX.....', '...XXX.......', '..XXX........', '.XXX.........', '.XXX.........', '.XXX.........', '.XXX.........', '.XXXX........', '..XXXX.....X.', '..XXXXXXXXXX.', '...XXXXXXXX..', '.....XXXX....', '.............'],
  horn: ['...........X.', '...........X.', '..........XX.', '..........XX.', '.........XXX.', '.X......XXX..', 'XXXX...XXXX..', 'XXXXXXXXXX...', 'XXXXXXXXX....', 'XXXXXXXX.....', '.XXXXX.......', '..XX.........', '.............'],
  snake: ['..XXX........', '.XXXXX.......', '.XX.XX...XXX.', '......X.XX.XX', '.....XX.XX.XX', '....XX...XXXX', '...XX......XX', '..XX......XX.', '..XX.....XX..', '..XXX..XXX...', '...XXXXXX....', '.....XX......', '.............'],
  river: ['.............', '..XX......XX.', '.XXXX....XXXX', 'XX..XX..XX..X', 'X....XXXX....', '......XX.....', '..XX......XX.', '.XXXX....XXXX', 'XX..XX..XX..X', 'X....XXXX....', '......XX.....', '.............', '.............'],
  eye: ['.............', '.............', '....XXXXX....', '..XXX...XXX..', '.XX..XXX..XX.', 'XX..XXXXX..XX', 'X...XX.XX...X', 'XX..XXXXX..XX', '.XX..XXX..XX.', '..XXX...XXX..', '....XXXXX....', '.............', '.............'],
  fish: ['.............', '.............', '...XXXXX....X', '..XX...XX..XX', '.XX.....XXXXX', 'XX.XX....XX.X', 'X..XX.....X.X', 'XX.......XX.X', '.XX.....XXXXX', '..XX...XX..XX', '...XXXXX....X', '.............', '.............'],
  key: ['....XXXXX....', '...XX...XX...', '...X.....X...', '...XX...XX...', '....XXXXX....', '......X......', '......X......', '......X......', '......XXXX...', '......X......', '......XXX....', '......X......', '......X......'],
  axe: ['......X......', '..XX..X......', '.XXXXXX......', 'XXXXXXX......', 'XXXXXXX......', '.XXXXXX......', '..XX..X......', '......X......', '......X......', '......X......', '......X......', '......X......', '.....XXX.....'],
  sun: ['......X......', '.X....X....X.', '..X.......X..', '....XXXXX....', '...XX...XX...', '...X.....X...', 'XX.X.....X.XX', '...X.....X...', '...XX...XX...', '....XXXXX....', '..X.......X..', '.X....X....X.', '......X......'],
  flower: ['.....XXX.....', '....X...X....', '.XX.X...X.XX.', 'X..XX...XX..X', 'X....XXX....X', '.X..XXXXX..X.', '..X.XXXXX.X..', '.X..XXXXX..X.', 'X....XXX....X', 'X..XX...XX..X', '.XX.X...X.XX.', '....X...X....', '.....XXX.....'],
  peaks: ['.............', '....X........', '...XXX.......', '...X.X...X...', '..XX.XX.XXX..', '..X...X.X.X..', '.XX...XXX.XX.', '.X.....X...X.', 'XX.....X...XX', 'X...........X', 'X...........X', 'X...........X', '.............'],
  crown: ['.............', 'X.....X.....X', 'XX...XXX...XX', 'X.X..X.X..X.X', 'X.XX.X.X.XX.X', 'X..X.X.X.X..X', 'X..XXX.XXX..X', 'X...X...X...X', 'X...........X', 'XXXXXXXXXXXXX', 'X...........X', 'XXXXXXXXXXXXX', '.............'],
};
const cache = new Map<string, Px>();
export function markSprite(m: Mark, light = '#ffd25a', shade = '#8a4a2c'): Px {
  const k = m + light, h = cache.get(k); if (h) return h; const p = new Px(14, 14);
  G[m].forEach((r, y) => [...r].forEach((c, x) => { if (c === 'X') p.set(x + 1, y + 1, hex(shade)); })); G[m].forEach((r, y) => [...r].forEach((c, x) => { if (c === 'X') p.set(x, y, hex(light)); }));
  cache.set(k, p); return p;
}
