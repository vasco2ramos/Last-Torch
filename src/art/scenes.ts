import { Px, W, H, hex, ramp, bayer, noise, type Light } from './px';
import { hero, HW, HH, chestSprite, crownSprite, heartSprite, coinSprite, torchSprite, type Pose } from './heroes';
import { boss, monster } from './beasts';
import { markSprite } from './marks';
import { itemSprite, keeperSprite } from './items';
import { secs, left, timeline, shown, tally, type Step } from './timeline';
import type { View, PubGroup, PubPlayer } from '../engine/view';
import type { Theme, Ev } from '../engine/types';

export type Txt = { s: string; x: number; y: number; size?: number; c?: string; align?: CanvasTextAlign; box?: string };
export type Labels = { door: (theme: Theme, loc: string, i: number) => string; path: (id: 'A' | 'B') => string };
const GROUND = 128, K = hex('#140d20');
const T: Record<Theme, { sky: number[]; far: number; wall: number[]; mort: number; floor: number[]; night: [number, number, number]; glow: [number, number, number]; door: number[]; trim: number[] }> = {
  road: { sky: ramp('#2a1b45', '#5a2c5c', '#a8434f', '#ef7d45', '#ffc070'), far: hex('#2b1838'), wall: ramp('#8d6a72', '#6d4c5e', '#51364d'), mort: hex('#3a2440'), floor: ramp('#6b5162', '#4b3650', '#2f2039'), night: [44, 20, 60], glow: [40, 18, -6], door: ramp('#a5673f', '#7c4632', '#552e2c'), trim: ramp('#c9a184', '#8f6a63') },
  halls: { sky: ramp('#10212f', '#173544'), far: hex('#0f1c2a'), wall: ramp('#4f7f86', '#38606c', '#274656'), mort: hex('#18303f'), floor: ramp('#4a6a72', '#2f4c58', '#1b303e'), night: [10, 26, 46], glow: [46, 20, -4], door: ramp('#9aa7b5', '#66758a', '#434f66'), trim: ramp('#e0b25a', '#99692f') },
  lair: { sky: ramp('#1c0a1f', '#34102b'), far: hex('#1a0a1e'), wall: ramp('#7c4552', '#5a2d44', '#3d1c35'), mort: hex('#260f27'), floor: ramp('#7a4a4c', '#502b3c', '#2d152b'), night: [40, 8, 34], glow: [50, 14, -8], door: ramp('#6b2f45', '#481d38', '#2e112a'), trim: ramp('#fff0d2', '#c8a98c') },
};
const cache = new Map<string, Px>();
const bg = (key: string, make: (p: Px) => void) => { let p = cache.get(key); if (!p) { p = new Px(); make(p); cache.set(key, p); } return p; };
const flick = (t: number, i = 0) => Math.sin(t * 9 + i * 2.1) * 0.5 + Math.sin(t * 23 + i) * 0.5;

function bricks(p: Px, y0: number, y1: number, th: Theme, seed: number) {
  const c = T[th];
  if (th === 'lair') {
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const n = Math.sin(x * 0.09 + Math.sin(y * 0.13) * 2) + Math.sin(y * 0.17 + x * 0.03) + Math.sin((x + y) * 0.05 + seed); const q = Math.max(0, Math.min(1.99, (n + 2.4) / 2.4)); p.set(x, y, c.wall[Math.floor(q) + (q % 1 > bayer(x, y) ? 1 : 0)]); }
    for (let i = 0; i < 9; i++) { const x = 18 + i * 36 + noise(i) * 10; p.poly([x - 7, y0, x + 7, y0, x + 1, y0 + 14 + noise(i + 4) * 16], 0, c.wall); }
    return;
  }
  const bw = th === 'halls' ? 26 : 15, bh = th === 'halls' ? 13 : 8;
  p.rect(0, y0, W, y1 - y0, c.mort);
  for (let r = 0; r * bh < y1 - y0; r++) for (let x = -(r % 2) * (bw / 2); x < W; x += bw) {
    const n = noise(seed + r * 71 + x), y = y0 + r * bh, h = Math.min(bh - 1, y1 - y), col = c.wall[n > 0.75 ? 0 : n > 0.3 ? 1 : 2];
    p.rect(x + 1, y + 1, bw - 1, h - 1, col); p.rect(x + 1, y + 1, bw - 2, 1, c.wall[Math.max(0, (n > 0.3 ? 1 : 2) - 1)]);
    if (n > 0.9) { p.set(x + 5, y + 3, c.mort); p.set(x + 6, y + 4, c.mort); p.set(x + 6, y + 5, c.mort); }
  }
}
function ground(p: Px, th: Theme, seed: number) {
  const c = T[th]; p.grad(0, GROUND, W, H - GROUND, c.floor); p.rect(0, GROUND, W, 1, c.floor[0]);
  for (let i = 0; i < 130; i++) { const x = noise(seed + i) * W, y = GROUND + 3 + noise(seed + i * 3) * 48, w = 3 + noise(i * 7) * 9; p.rect(x, y, w, 1, c.floor[noise(i) > 0.5 ? 0 : 2]); }
  if (th === 'halls') for (let x = 0; x < W; x++) { p.set(x, 150 + Math.round(Math.sin(x * 0.07) * 1.5), hex('#ff7a2c')); p.set(x, 151 + Math.round(Math.sin(x * 0.07) * 1.5), hex('#ffc23c')); p.set(x, 152 + Math.round(Math.sin(x * 0.07) * 1.5), hex('#d63a2c')); }
  if (th === 'lair') for (let i = 0; i < 10; i++) { const x = noise(i + 40) * W, y = 140 + noise(i + 60) * 34; p.line(x, y, x + 9, y + 2, T.lair.trim[1], 2); p.rect(x - 1, y - 1, 3, 3, T.lair.trim[0]); p.rect(x + 8, y + 1, 3, 3, T.lair.trim[0]); }
}
const outside = (th: Theme) => bg('wall' + th, p => {
  if (th === 'road') {
    p.grad(0, 0, W, 76, T.road.sky);
    for (let i = 0; i < 26; i++) p.set(noise(i) * W, noise(i + 90) * 26, hex('#ffe9c0'));
    p.poly([90, 76, 170, 26, 196, 34, 236, 14, 320, 76], T.road.far); p.poly([-10, 76, 20, 48, 60, 58, 90, 76], T.road.far);
    for (let i = 0; i < 6; i++) { const x = i * 58 - 8, h = 14 + noise(i) * 12, k = hex('#1d1129'); p.rect(x + 6, 66 - h + 8, 34, 30, k); p.poly([x, 66 - h + 9, x + 23, 66 - h - 8, x + 46, 66 - h + 9], k); if (i % 2) p.poly([x + 20, 66 - h - 10, x + 34, 66 - h - 10, x + 28, 66 - h + 6], T.road.sky[3]); p.rect(x + 14, 66 - h + 14, 4, 5, hex('#ff8a3c')); }
    bricks(p, 72, GROUND, th, 5); for (let x = 0; x < W; x += 16) p.rect(x, 68, 10, 5, T.road.wall[1]);
  } else {
    bricks(p, 0, GROUND, th, 11);
    if (th === 'halls') { for (let i = 0; i < 6; i++) { const x = i * 62 - 4; p.grad(x, 0, 14, GROUND, ramp('#38606c', '#5b8f94', '#38606c', '#1f3a48'), true); p.rect(x - 3, GROUND - 8, 20, 8, T.halls.wall[2]); p.rect(x - 3, 20, 20, 5, T.halls.trim[1]); p.rect(x - 3, 20, 20, 1, T.halls.trim[0]); for (let k = 0; k < 3; k++) { p.rect(x + 5, 40 + k * 14, 4, 1, hex('#7ff0e0')); p.rect(x + 6 - (k % 2), 40 + k * 14, 1, 6, hex('#7ff0e0')); } } p.grad(0, 0, W, 16, ramp('#0b1622', '#173544')); }
    else for (let i = 0; i < 7; i++) { const x = i * 54 - 8; for (let y = 10; y < GROUND; y += 1) { const w = 5 - Math.abs(y - 70) / 30; p.rect(x + Math.sin(y / 34) * 18, y, w, 1, T.lair.trim[(y >> 2) % 5 === 0 ? 1 : 0]); } }
  }
  ground(p, th, 3);
});
const inside = (th: Theme) => bg('in' + th, p => { bricks(p, 0, GROUND, th, 29); p.grad(0, 0, W, 34, [K, K, T[th].wall[2]]); ground(p, th, 17); for (const x of [0, 156, 316]) p.rect(x, 0, 4, GROUND, T[th].mort); });

function flame(p: Px, x: number, y: number, t: number, s = 1, i = 0) {
  const f = flick(t, i), h = 9 * s + f * 2 * s;
  p.poly([x - 3.5 * s, y, x - 4 * s, y - h * 0.45, x - 1 * s + f, y - h, x + 1.5 * s, y - h * 0.6, x + 3 * s + f * 0.6, y - h * 0.8, x + 4 * s, y - h * 0.3, x + 3 * s, y], hex('#ff6a2c'));
  p.poly([x - 2 * s, y, x - 2.4 * s, y - h * 0.35, x + f * 0.5, y - h * 0.68, x + 2.4 * s, y - h * 0.3, x + 2 * s, y], hex('#ffc23c')); p.rect(x - s, y - h * 0.25, 2 * s, h * 0.25, hex('#fff6d0'));
}
const sconce = (p: Px, x: number, y: number, t: number, i: number) => { p.rect(x - 1, y, 3, 8, hex('#5f3528')); p.rect(x - 2, y, 5, 2, hex('#98a3bd')); flame(p, x, y, t, 0.8, i); };
function burst(p: Px, x: number, y: number, t: number, n: number, cs: number[], sp = 34, g = 60, seed = 0) {
  for (let i = 0; i < n; i++) { const a = noise(seed + i) * 6.28, v = sp * (0.4 + noise(seed + i * 5)), px = x + Math.cos(a) * v * t, py = y + Math.sin(a) * v * t * 0.8 + g * t * t - sp * 0.6 * t; if (t < 0.4 + noise(i + seed * 3) * 0.8) p.rect(px, py, noise(i) > 0.5 ? 2 : 1, noise(i) > 0.5 ? 2 : 1, cs[i % cs.length]); }
}
// A shut door never changes, so it's drawn once and stamped from then on.
const shut = (th: Theme) => { const k = 'door' + th; let s = cache.get(k); if (!s) { s = new Px(64, H); drawDoor(s, 32, th, 0, false, 0); cache.set(k, s); } return s; };
function door(p: Px, x: number, th: Theme, open: number, lit: boolean, t: number, dark = false) { if (!open && !lit) p.blit(shut(th), x - 32, 0); else drawDoor(p, x, th, open, lit, t, dark); }
function drawDoor(p: Px, x: number, th: Theme, open: number, lit: boolean, t: number, dark = false) {
  const c = T[th], y = GROUND - 1, w = 30, h = 45;
  const arch = (g: number, col: number) => { p.disc(x, y - h + 15 + 0, w / 2 + g, 15 + g, col); p.rect(x - w / 2 - g, y - h + 15, w + g * 2, h - 15, col); };
  arch(6, K); arch(5, c.trim[1]); arch(4, c.trim[0]); arch(2, c.trim[1]); arch(0, K);
  if (th === 'halls') for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; p.rect(x + Math.cos(a) * 18 - 1, y - h + 15 + Math.sin(a) * 18 - 1, 2, 2, hex('#fff0b0')); }
  if (th === 'lair') for (let i = 0; i < 5; i++) { const q = x - 12 + i * 6; p.poly([q - 2.5, y - h + 3 + Math.abs(i - 2) * 3, q + 2.5, y - h + 3 + Math.abs(i - 2) * 3, q, y - h + 13 + Math.abs(i - 2) * 2], c.trim[0]); }
  if (open > 0 && dark) { for (let j = 0; j < h - 1; j++) for (let i = -14; i <= 14; i++) if (j > 13 || (i * i) / 200 + ((14 - j) * (14 - j)) / 196 <= 1) p.set(x + i, y - h + 1 + j, K); if (open > 0.35 && Math.sin(t * 1.7) > -0.8) { p.rect(x - 4, y - 24, 2, 2, hex('#ffd25a')); p.rect(x + 2, y - 24, 2, 2, hex('#ffd25a')); } }
  else if (open > 0) { const g = open * (0.8 + 0.2 * Math.sin(t * 8)); for (let j = 0; j < h - 4; j++) for (let i = -13; i <= 13; i++) if (bayer(x + i, j) < g * (1 - j / h / 1.6) && (j > 12 || (i * i) / 169 + ((12 - j) * (12 - j)) / 169 <= 1)) p.set(x + i, y - h + 3 + j, hex(j % 3 ? '#ffb35a' : '#ffe2a0')); }
  const slab = (dx: number, sx: number) => {
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < 14; i++) {
      const u = dx < 0 ? -14 + i : 1 + i, dy = 14 - j; if (j < 14 && (u * u) / 200 + (dy * dy) / 196 > 1) continue;
      const base = dx < 0 ? -14 : 15, q = base + (u - base) * sx; const plank = Math.floor((i + (dx < 0 ? 0 : 14)) / 4);
      p.set(x + q, y - h + 1 + j, (i + 1) % 4 === 0 ? c.door[2] : j > 8 && (j % 15 === 0 || j % 15 === 1) ? c.trim[1] : c.door[noise(plank + 3) > 0.5 ? 0 : 1]);
    }
  };
  slab(-1, 1 - open * 0.82); slab(1, 1 - open * 0.82); if (open < 0.2) { p.rect(x - 4, y - 20, 2, 4, c.trim[0]); p.rect(x + 3, y - 20, 2, 4, c.trim[0]); }
  if (lit) { arch(7, 0); }
  p.rect(x - w / 2 - 5, y, w + 11, 2, c.trim[1]);
}
type Ctx = { cam?: { x: number; y: number; k: number }; dark?: number; fade?: number; p: Px; v: View; now: number; t: number; s: number; tx: Txt[]; L: Light[]; lab: Labels; st: ReturnType<typeof shown> };
type Pos = Record<string, { x: number; y: number; pose?: Pose; flip?: boolean; hide?: boolean }>;

function party(c: Ctx, pos: Pos, o: { names?: boolean; hurt?: Record<string, number>; run?: boolean } = {}) {
  const { p, v, t, tx, L, st } = c;
  v.players.forEach((q, i) => {
    const a = pos[q.id]; if (!a || a.hide || !q.char) return; const live = st[q.id].alive, hurt = o.hurt?.[q.id];
    const f = Math.floor(t * (a.pose === 'walk' ? 8 : 2.2) + i * 0.7), s = hero(q.char, f, hurt !== undefined ? 'hurt' : a.pose ?? 'idle'); let y = a.y - HH + 1, x = a.x - HW / 2 + 2;
    if (!live) { y -= 6 + Math.sin(t * 2 + i) * 2; p.blit(s, x, y, { flip: a.flip, tint: hex('#9fe8ff'), dither: 0.45 }); L.push({ x: a.x, y: y + 10, r: 22, c: [10, 40, 60] }); }
    else { p.rect(a.x - 6, a.y, 13, 1, K); if (hurt !== undefined) { x += Math.round(Math.sin(hurt * 40) * 2); p.blit(s, x, y, { flip: a.flip, tint: Math.floor(hurt * 12) % 2 ? hex('#ffffff') : undefined }); } else p.blit(s, x, y, { flip: a.flip }); }
    if (q.id === v.leader && live) { p.blit(crownSprite, a.x - 2, y - 5 + Math.round(Math.sin(t * 2.5))); p.blit(torchSprite, a.x - 10, y + 5); flame(p, a.x - 8, y + 7, t, 0.55, 3); L.push({ x: a.x - 6, y: y + 6, r: 66 + flick(t) * 3, c: [40, 16, -4] }); }
    if (o.names !== false) tx.push({ s: q.name, x: a.x + 1, y: y - (q.id === v.leader && live ? 7 : 3), size: 6, c: live ? '#fff1d6' : '#9fe8ff', align: 'center' });
  });
}
const row = (ids: string[], x0: number, w: number, y = GROUND): Pos => { const g = Math.min(30, w / Math.max(1, ids.length)), s = x0 + (w - g * (ids.length - 1)) / 2; return Object.fromEntries(ids.map((id, i) => [id, { x: Math.round(s + i * g), y: y + (i % 2) * 4 }])); };
export const doorX = (n: number, x0: number, w: number) => Array.from({ length: n }, (_, i) => Math.round(x0 + (w / n) * (i + 0.5)));

const RC: Record<string, string> = { treasure: '#ffd25a', trapped: '#ff9a3c', trap: '#ff5f57', monster: '#ff5f57' };
export const ROOM_COLOR = RC;
export const claimsAt = (v: View, s: number) => v.claims.filter((_, i) => s > 1 + i * 2.6);

const ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
function groupScene(c: Ctx, g: PubGroup) {
  const x0 = 0, w = W;
  const { p, v, t, s, tx, L, lab } = c, th = v.themes[v.floor], reveal = v.phase === 'reveal', entering = v.phase === 'opening', tl: Step[] = reveal || entering ? timeline(g.ev) : [];
  const step = (k: string) => tl.find(x => x.ev.k === k), rm = step('room'), fight = v.phase === 'monster', inn = fight || reveal || (!!rm && s >= rm.at);
  const cur = tl.filter(x => s >= x.at && s < x.at + x.len), at = (k: string) => cur.find(x => x.ev.k === k);
  p.copy(inn ? inside(th) : outside(th));
  const hurt: Record<string, number> = {}; cur.forEach(x => { if (x.ev.k === 'hit') hurt[x.ev.who!] = s - x.at; });
  if (!inn) {
    // How far along the walk to the door is: marks light up, the party walks over, the lights drop, the door creaks open.
    const part = (k: string) => { const x = step(k); return x ? Math.max(0, Math.min(1, (s - x.at) / x.len)) : 0; };
    const mk = part('marks'), walk = ease(part('approach')), hush = part('hush'), open = Math.pow(part('open'), 1.6), vt = v.phase === 'tally' ? tally(v) : null, done = !vt || s >= vt.end;
    const dx = doorX(g.doors, 24, w - 48), beat = hush > 0 && !open ? Math.pow(Math.max(0, Math.sin((s - step('hush')!.at) * 8.7)), 6) : 0, picked = done && g.winner !== null && !['clues', 'talk', 'vote'].includes(v.phase);
    dx.forEach((x, i) => {
      const win = picked && g.winner === i, on = win || (done && g.tied.includes(i)), dim = vt && done && !on;
      door(p, x + (win && beat > 0.5 ? Math.round(Math.sin(s * 70)) : 0), th, win ? open : 0, false, t, true); if (!hush) sconce(p, x - 26, 92, t, i); L.push({ x: x - 26, y: 88, r: 50 * (1 - walk * 0.7), c: [26, 10, -4] });
      if (on) L.push({ x, y: 100, r: 46 - hush * 14, c: hush ? [16, 6, 0] : [70, 44, 6] });
      if (walk < 0.4) {
        const n = vt ? vt.list.filter(q => q.door === i && s >= q.at + 0.5).reduce((a, q) => a + (g.seals.includes(q.who) ? 2 : 1), 0) : 0, gap = Math.min(8, 60 / Math.max(1, n));
        if (g.marks?.[i] && mk > 0) { const f = Math.min(1, mk * 2.4 - i * 0.25); if (f > 0) { p.disc(x, 97, 11, 11, K); p.blit(markSprite(g.marks[i]), x - 7, 90, { dither: f < 1 ? f : undefined }); L.push({ x, y: 97, r: 26 + Math.sin(t * 5) * 3, c: [80, 56, 10] }); } }
        else tx.push({ s: String(i + 1), x, y: 97, size: 12, c: on ? '#ffd25a' : dim ? '#8a7a92' : '#fff1d6', align: 'center' });
        tx.push({ s: lab.door(th, g.loc, i), x, y: 71, size: g.doors > 3 ? 6.2 : 7, c: on ? '#ffd25a' : '#fff1d6', align: 'center', box: '#140d20cc' });
        for (let k = 0; k < n; k++) p.blit(torchSprite, x - (n * gap) / 2 + k * gap, 50); if (n) L.push({ x, y: 54, r: 20 + n * 6, c: [40 + n * 10, 20 + n * 6, 0] });
        if (on && !n && Math.floor(t * 4) % 2) for (const q of [-1, 1]) p.poly([x + q * 5, 46, x, 52, x + q, 46], hex('#ffd25a'));
      }
    });
    L.push({ x: w / 2, y: 140, r: 130 - hush * 80, c: hush ? [-10, -10, -10] : undefined }); const base = row(g.players, 40, w - 80, GROUND + 22), pos: Pos = {}, van = g.vanguard; const enter = v.phase === 'clues' ? Math.max(0, 1 - (s - 4) / 1.6) : 0;
    // Everyone stands at the door they voted for, from the count until the party moves off together.
    const spot: Pos = {}; if (g.votes) dx.forEach((x, i) => { const ids = v.players.filter(q => g.votes![q.id] === i).map(q => q.id); ids.forEach((id, k) => { const r = Math.floor(k / 3), m = Math.min(3, ids.length - r * 3); spot[id] = { x: x + ((k % 3) - (m - 1) / 2) * 21, y: GROUND + 10 + r * 15 + (k % 2) * 3 }; }); });
    g.players.forEach((id, i) => {
      const a = { ...base[id] }, q = spot[id], u = !q ? 0 : vt ? ease((s - (vt.list.find(z => z.who === id)?.at ?? 99)) / 0.75) : 1; if (q) { a.x += (q.x - a.x) * u; a.y += (q.y - a.y) * u; }
      if (u > 0 && u < 1) a.pose = 'walk'; if (enter > 0) { a.x -= enter * 120; a.pose = 'walk'; } if (id === van && !walk) a.y -= 7;
      if (walk > 0 && g.winner !== null) { const front = id === (van ?? v.leader), k = front ? 0 : 1 + (i % 6), ty = front ? GROUND + 4 : GROUND + 12 + (k % 2) * 7, tx1 = dx[g.winner] + (front ? 0 : (k % 2 ? -1 : 1) * (12 + Math.floor((k - 1) / 2) * 13)); a.x += (tx1 - a.x) * walk; a.y += (ty - a.y) * walk; if (walk < 1) a.pose = 'walk'; }
      pos[id] = a;
    });
    party(c, pos, { hurt, names: walk < 0.4 }); effects(c, cur, pos);
    // A royal seal counts twice, so it gets a flash of gold as its owner arrives.
    if (vt) for (const q of vt.list) if (g.seals.includes(q.who)) { const f = (s - q.at - 0.5) / 1.3, a = pos[q.who]; if (f <= 0 || f >= 1 || !a) continue; const sy = a.y - 38 + (36 - a.y + 38) * ease(f * 1.5 - 0.35); // up to the torches
      for (let i = 0; i < 48; i++) { const an = i * 0.131, d = 8 + f * 26; if (i % 4 < 3 && f < 0.8) p.set(a.x + Math.cos(an) * d, a.y - 11 + Math.sin(an) * d * 0.7, hex(i % 2 ? '#ffd25a' : '#fff6e0')); }
      p.blit(itemSprite('seal'), a.x - 7, sy, { dither: f > 0.75 ? (1 - f) * 4 : undefined }); tx.push({ s: '×2', x: a.x + 14, y: sy + 10, size: 9, c: '#ffd25a', align: 'center' }); L.push({ x: a.x, y: a.y - 14, r: 54 * (1 - f * 0.4), c: [90, 64, 10] }); }
    if (van && pos[van] && !walk) p.poly([pos[van].x - 4, pos[van].y - 40, pos[van].x + 5, pos[van].y - 40, pos[van].x, pos[van].y - 34], hex('#ff8a3c'));
    if (walk > 0 && g.winner !== null) c.cam = { x: dx[g.winner], y: 108, k: 1 + walk * 0.9 + hush * 0.25 + open * 0.75 };
    c.dark = Math.max(ease(hush * 4) * 0.85, 0); const o = step('open'); if (o) c.fade = Math.max(0, (s - (o.at + o.len - 0.35)) / 0.35);
  } else if (g.room) {
    const pos = row(g.players, x0 + 4, w * (0.5), GROUND + 12), X = x0 + w * (0.74), k = rm ? ease((s - rm.at) / 1.6) : 1;
    if (rm) c.fade = Math.max(0, 1 - (s - rm.at) / 0.5);
    for (const id in pos) { pos[id].x -= (1 - k) * 90; if (k < 1) pos[id].pose = 'walk'; }
    const r = g.room, mo = at('monster') ?? tl.find(x => x.ev.k === 'monster'), hitNow = at('hit'); 
    L.push({ x: x0 + 20, y: 90, r: 60, c: [20, 8, 0] }, { x: x0 + w * 0.3, y: 132, r: 110 }); sconce(p, x0 + 14, 74, t, 1);
    if (r === 'treasure' || r === 'trapped') {
      const o = reveal; for (let i = 0; i < 26; i++) p.blit(coinSprite, X - 26 + noise(i) * 48, GROUND + 6 - noise(i + 50) * 7 * (1 - Math.abs(noise(i) - 0.5))); const ch = chestSprite(o); p.blit(ch, X - 18, GROUND - 14, { scale: 2 }); L.push({ x: X, y: 110, r: 70 + Math.sin(t * 4) * 4, c: [90, 60, 0] });
      if (o) for (let i = 0; i < 14; i++) { const q = (t * 0.7 + noise(i)) % 1; p.set(X - 16 + noise(i + 7) * 34, 112 - q * 36, hex(i % 2 ? '#ffd25a' : '#fff6d0')); }
      if (r === 'trapped') { const h = step('sprung'), up = h ? Math.max(0, Math.min(1, (s - h.at + 0.15) * 8)) : 0; for (let i = 0; i < 6; i++) { const q = X - 64 + i * 6; p.poly([q - 2, GROUND + 12, q + 2, GROUND + 12, q, GROUND + 12 - up * 26], 0, ramp('#fff6e0', '#98a3bd', '#5d6684')); } }
    }
    if (r === 'trap') { const h = tl.find(x => ['hit', 'armor', 'block'].includes(x.ev.k)), q = h ? s - h.at : -1, f = x0 + w - 4; for (let i = 0; i < 4; i++) { const y = 84 + i * 13; p.rect(f - 10, y - 5, 12, 11, T[th].mort); p.rect(f - 9, y - 3, 8, 7, K); p.rect(f - 7, y - 1, 3, 3, hex('#ff5f57')); } if (q > -0.35) for (let i = 0; i < 12; i++) { const a = f - 12 - ((q + 0.35) * 330 + noise(i) * 90), y = 84 + (i % 4) * 13; if (a > x0 + 4 && a < f - 10) { p.rect(a, y, 11, 1, hex('#d9b88c')); p.poly([a - 4, y, a, y - 2, a, y + 2], hex('#d5dcea')); p.rect(a + 9, y - 1, 3, 3, hex('#e8443f')); } } L.push({ x: f - 20, y: 100, r: 60, c: [60, 0, 0] }); }
    if (r === 'monster') {
      const beaten = mo && mo.ev.ok, q = mo ? s - mo.at : -1, dead = beaten && q > 0.5 ? 1 : 0, lunge = hitNow ? 3 : fight ? Math.max(0, Math.sin(t * 2.2)) : 0; const m = monster(th, t, lunge, dead); const slash = beaten && q > 0 && q < 0.6;
      p.blit(m, X - 56, GROUND + 14 - 84, { scale: 2, dither: dead ? Math.max(0, 1.1 - (q - 0.5) * 1.2) : undefined, tint: slash && Math.floor(q * 14) % 2 ? hex('#ffffff') : undefined }); L.push({ x: X, y: 100, r: 72, c: [50, 6, 10] });
      if (slash) for (let i = 0; i < 3; i++) p.line(X - 34 + i * 14, 60 + i * 6, X - 6 + i * 14 + q * 20, 124, hex('#fff6e0'), 2);
      if (fight) { for (let i = 0; i < g.players.filter(id => c.st[id].alive).length; i++) { const ok = i < g.chose; p.rect(X - 32 + i * 9, 34, 7, 7, K); p.rect(X - 31 + i * 9, 35, 5, 5, hex(ok ? '#ffd25a' : '#3a2c4a')); } }
    }
    if (mo && mo.ev.ok && s > mo.at + 0.5 || r === 'treasure') for (const id in pos) if (k >= 1 && reveal) pos[id].pose = 'cheer';
    party(c, pos, { hurt }); effects(c, cur, pos);
  }
}
function effects(c: Ctx, cur: Step[], pos: Pos) {
  const { p, tx, L, s } = c;
  for (const { ev: e, at, len } of cur) {
    const q = s - at, f = q / len, A = pos[e.who ?? e.to ?? ''], B = pos[e.by ?? '']; const up = (id: { x: number; y: number }, str: string, col: string) => tx.push({ s: str, x: id.x, y: id.y - 30 - f * 9, size: 9, c: col, align: 'center' });
    if (e.k === 'hit' && A) { burst(p, A.x, A.y - 10, q, 14, [hex('#e8443f'), hex('#ff8a5c'), hex('#9c2440')], 40, 70, e.who!.length + at * 9); up(A, `-${e.n}`, '#ff6b5e'); L.push({ x: A.x, y: A.y - 10, r: 34 * (1 - f), c: [120, 0, 0] }); }
    if (e.k === 'gold' && A) { p.blit(coinSprite, A.x - 2, A.y - 34 - Math.sin(f * 3.1) * 8); up(A, `+${e.n}`, '#ffd25a'); }
    if ((e.k === 'heart' || e.k === 'heal') && A) { p.blit(heartSprite, A.x - 3, A.y - 32 - f * 8); for (let i = 0; i < 8; i++) p.rect(A.x - 9 + noise(i) * 18, A.y - f * 30 - noise(i + 3) * 8, 1, 3, hex('#8ff0a0')); L.push({ x: A.x, y: A.y - 10, r: 40, c: [0, 70, 30] }); if (B && B !== A) for (let i = 0; i < 9; i++) { const u = Math.min(1, f * 1.8) * (i / 9); p.set(B.x + (A.x - B.x) * u, B.y - 14 + (A.y - B.y) * u - Math.sin(u * 3.1) * 14, hex('#c8ffd0')); } }
    if ((e.k === 'shield' || e.k === 'block') && pos[e.to!]) { const a = pos[e.to!]; for (let i = 0; i < 40; i++) { const an = (i / 40) * 6.28 + q * 3; if (i % 5) p.set(a.x + Math.cos(an) * 13, a.y - 10 + Math.sin(an) * 15, hex(i % 2 ? '#8fc4ff' : '#ffffff')); } L.push({ x: a.x, y: a.y - 10, r: 34, c: [10, 30, 80] }); }
    if (e.k === 'armor' && A) { burst(p, A.x, A.y - 10, q, 9, [hex('#fff6e0'), hex('#d5dcea')], 44, 50, 3); up(A, '0', '#d5dcea'); }
    if (e.k === 'rob' && B && pos[e.to!]) { const a = pos[e.to!], u = Math.min(1, f * 1.4); if (e.ok) for (let i = 0; i < (e.n ?? 1); i++) { const z = Math.max(0, Math.min(1, u * 1.3 - i * 0.15)); p.blit(coinSprite, a.x + (B.x - a.x) * z, a.y - 16 + (B.y - a.y) * z - Math.sin(z * 3.1) * 22); } else up(B, '!', '#ff6b5e'); }
    if (e.k === 'death' && A) { for (let i = 0; i < 16; i++) p.rect(A.x - 8 + noise(i) * 16, A.y - 8 - f * 40 * noise(i + 9), 1, 2, hex('#9fe8ff')); L.push({ x: A.x, y: A.y - 14, r: 48, c: [0, 40, 80] }); }
    if (e.k === 'fights' && A) { p.line(A.x - 5, A.y - 28, A.x + 6, A.y - 39, hex('#fff6e0'), 2); p.line(A.x - 5, A.y - 39, A.x + 6, A.y - 28, hex('#d5dcea'), 2); }
    if ((e.k === 'sneaks' || e.k === 'hides') && A) up(A, '…', '#9fb4d8');
    if (e.k === 'bet' && A) up(A, '+1', '#9fe8ff');
    if (e.k === 'offer' && B) p.blit(coinSprite, B.x - 2, B.y - 34); if (e.k === 'power' && e.act === 'bard' && B) for (let i = 0; i < 3; i++) { p.rect(B.x - 8 + i * 8, B.y - 30 - ((f * 14 + i * 5) % 12), 2, 2, hex('#8fc4ff')); p.rect(B.x - 7 + i * 8, B.y - 34 - ((f * 14 + i * 5) % 12), 1, 5, hex('#8fc4ff')); }
    if (e.k === 'power' && B) {
      const col = ({ knight: '#8fc4ff', healer: '#8ff0a0', thief: '#b9a9c9', scout: '#ff8a5c', merchant: '#ffd25a', bard: '#c9a0ff' } as Record<string, string>)[e.act!], h = hex(col); L.push({ x: B.x, y: B.y - 10, r: 60 * (1 - f * 0.5), c: [50, 45, 60] });
      for (let i = 0; i < 60; i++) { const an = (i / 60) * 6.28, r = f * (e.act === 'knight' ? 80 : 46); p.set(B.x + Math.cos(an) * r, B.y - 10 + Math.sin(an) * r * 0.6, h); p.set(B.x + Math.cos(an) * r * 0.8, B.y - 10 + Math.sin(an) * r * 0.48, h); }
      if (e.act === 'thief') for (let i = 0; i < 9; i++) p.disc(B.x - 14 + noise(i) * 28, B.y - 6 - noise(i + 5) * 18 - f * 8, 7 * (1 - f * 0.6), 6 * (1 - f * 0.6), hex(i % 2 ? '#98a3bd' : '#5d6684'));
      if (e.act === 'merchant') for (let i = 0; i < 4; i++) { const z = Math.max(0, Math.min(1, f * 1.4 - i * 0.12)); p.blit(coinSprite, B.x + (236 - B.x) * z, B.y - 16 - Math.sin(z * 3.1) * 40); }
      if (e.act === 'scout') { const x = 236, y = 88, r = 22 - f * 12; for (let i = 0; i < 40; i++) p.set(x + Math.cos(i * 0.157) * r, y + Math.sin(i * 0.157) * r, h); p.rect(x - r, y, r * 2, 1, h); p.rect(x, y - r, 1, r * 2, h); }
      tx.push({ s: '★', x: B.x, y: B.y - 34 - f * 6, size: 10, c: col, align: 'center' });
    }
    if (e.k === 'vanguard' && A) { L.push({ x: A.x, y: A.y - 10, r: 40, c: [80, 40, 0] }); }
  }
}

// ---- the mountain map ----
export function mapNodes(floors: number) {
  const n = floors * 5, out: { x: number; y: number; floor: number; stop: number; b?: { x: number; y: number } }[] = [];
  for (let i = 0; i < n; i++) { const f = i / (n - 1), sw = Math.sin(f * Math.PI * (floors + 0.6)) * 46 * (1 - f * 0.72); const x = 92 + f * 96 + sw, y = 150 - f * 104, stop = i % 5; out.push({ x, y, floor: Math.floor(i / 5), stop, b: stop === 1 || stop === 2 ? { x: x + 16, y: y + 7 } : undefined }); }
  return out;
}
const mountain = bg.bind(null, 'mountain', (p: Px) => {
  p.grad(0, 0, W, H, ramp('#120b26', '#241540', '#472356', '#8c3a5a', '#d8684a')); for (let i = 0; i < 90; i++) p.set(noise(i) * W, noise(i + 200) * 90, hex(noise(i + 5) > 0.7 ? '#fff6e0' : '#8b76b0'));
  p.disc(56, 34, 13, 13, hex('#ffe9c0')); p.disc(51, 31, 11, 11, hex('#1d1236'));
  p.poly([0, 180, 0, 120, 40, 96, 70, 112, 100, 180], hex('#2e1a42')); p.poly([230, 180, 280, 104, 320, 88, 320, 180], hex('#2e1a42'));
  const r = ramp('#8a6a86', '#66486e', '#452e57', '#2f1e44', '#221436'); p.poly([10, 182, 70, 118, 104, 98, 132, 66, 164, 46, 184, 22, 196, 27, 206, 20, 226, 56, 250, 82, 268, 116, 312, 182], 0, r);
  p.poly([184, 22, 196, 27, 206, 20, 226, 56, 250, 82, 268, 116, 312, 182, 214, 182, 206, 120, 212, 84, 196, 52], 0, r.slice(2));
  p.poly([184, 22, 196, 27, 206, 20, 214, 36, 205, 40, 199, 34, 192, 42, 186, 33, 176, 34], hex('#ff8a3c')); p.poly([188, 23, 196, 28, 203, 22, 206, 30, 198, 31, 192, 33], hex('#ffd25a'));
  for (let i = 0; i < 190; i++) { const x = 30 + noise(i) * 260, y = 40 + noise(i + 77) * 138, c = p.get(Math.round(x), Math.round(y)); if (r.includes(c)) { p.line(x, y, x + 3 + noise(i) * 5, y + 3, r[Math.min(4, r.indexOf(c) + 1)]); p.set(x, y - 1, r[Math.max(0, r.indexOf(c) - 1)]); } }
  for (let i = 0; i < 16; i++) { const x = noise(i + 31) * W, y = 160 + noise(i) * 14; p.poly([x - 6, y + 12, x, y - 10, x + 6, y + 12], hex('#1a0f2c')); }
});
export function drawMap(c: Ctx, from: number, to: number, k: number, zoom = false) {
  const { p, v, t, L, tx, lab } = c; void zoom; p.copy(mountain()); const nodes = mapNodes(v.floors); const dot = (a: number, b: number, q: { x: number; y: number }, z: { x: number; y: number }) => { const n = Math.hypot(z.x - q.x, z.y - q.y) / 5; for (let i = 1; i < n; i++) p.rect(q.x + ((z.x - q.x) * i) / n, q.y + ((z.y - q.y) * i) / n, 2, 1, hex(b < a ? '#ffd25a' : '#c9a184')); };
  nodes.forEach((n, i) => { const m = nodes[i + 1]; if (m) { dot(to, i, n, m); if (n.b || m.b) dot(to, i, n.b ?? n, m.b ?? m); } });
  nodes.forEach((n, i) => {
    const done = i < to, pts = n.b ? [n, n.b] : [n]; const h = v.hist.find(q => q.floor === n.floor && q.stop === n.stop);
    pts.forEach((q, j) => { const took = !n.b || (h?.route === 'B' ? 1 : 0) === j; if (n.stop === 4) { p.rect(q.x - 5, q.y - 5, 11, 10, K); p.rect(q.x - 4, q.y - 4, 9, 8, hex(done ? '#5d6684' : '#e8443f')); p.rect(q.x - 2, q.y - 2, 2, 2, K); p.rect(q.x + 1, q.y - 2, 2, 2, K); p.rect(q.x - 1, q.y + 2, 3, 1, K); } else { p.disc(q.x, q.y, 4, 3, K); p.disc(q.x, q.y, 3, 2, hex(done && h && took ? RC[h.rooms[0]] : '#8f6a7a')); } });
  });
  // Walk the branch the party voted for.
  const spot = (i: number) => { const n = nodes[Math.max(0, Math.min(nodes.length - 1, i))], r = v.hist.find(q => q.floor === n.floor && q.stop === n.stop)?.route ?? (n.stop === 1 ? v.fork?.route : v.hist.find(q => q.floor === n.floor && q.stop === 1)?.route); return n.b && r === 'B' ? n.b : n; };
  if (v.phase === 'fork') { const n = nodes[to + 1]; [n, n.b!].forEach((q, j) => { const calm = (v.fork!.calm === 'A' ? 0 : 1) === j; L.push({ x: q.x, y: q.y, r: 22, c: calm ? [0, 60, 70] : [110, 60, 0] }); tx.push({ s: lab.path(j ? 'B' : 'A'), x: q.x + (j ? 9 : -3), y: q.y + (j ? 9 : -7), size: 7, c: calm ? '#8fdcf2' : '#ffd25a', align: j ? 'left' : 'center', box: '#140d20cc' }); }); }
  const a = spot(from), b = spot(to), e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k), x = from < 0 ? b.x - 40 * (1 - e) : a.x + (b.x - a.x) * e, y = from < 0 ? b.y + 8 * (1 - e) : a.y + (b.y - a.y) * e;
  const lead = v.players.find(q => q.id === v.leader) ?? v.players[0]; const crew = v.players.filter(q => q.alive && q !== lead).slice(0, 3); crew.forEach((q, i) => p.blit(hero(q.char!, Math.floor(t * 7) + i, k < 1 ? 'walk' : 'idle'), x - 24 - i * 9, y - 21)); if (lead) p.blit(hero(lead.char!, Math.floor(t * 7), k < 1 ? 'walk' : 'idle'), x - 11, y - 22); flame(p, x + 9, y - 14, t, 0.7);
  L.push({ x, y: y - 8, r: 80, c: [60, 26, 0] }, { x: 196, y: 26, r: 56 + flick(t) * 4, c: [80, 20, 0] }, { x: 160, y: 100, r: 190 }); 
  const wy = 12 + Math.sin(t * 1.3) * 3, wx = 232 + Math.sin(t * 0.6) * 22, fl = Math.sin(t * 5) * 5; p.poly([wx, wy, wx - 14, wy - 5 + fl, wx - 4, wy + 3], hex('#731d42')); p.poly([wx, wy, wx + 14, wy - 5 + fl, wx + 4, wy + 3], hex('#731d42')); p.rect(wx - 7, wy, 14, 3, hex('#b02a45'));
}
function campScene(c: Ctx, seated = true) {
  const { p, v, t, L } = c; p.copy(bg('camp', q => { q.copy(mountain()); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y > 118 + Math.sin(x * 0.03) * 3) { const f = Math.min(2.9, (y - 118) / 20), k = Math.floor(f); q.set(x, y, ramp('#54406a', '#3b2b52', '#291c3e', '#1a112a')[k + (f - k > bayer(x, y) ? 1 : 0)]); } q.poly([26, 134, 56, 92, 88, 134], 0, ramp('#d9b88c', '#a87a5c', '#6b4a4c')); q.poly([50, 134, 56, 104, 64, 134], K); for (let i = 0; i < 3; i++) { const x = 262 + i * 18; q.rect(x, 96, 4, 36, hex('#3a2440')); q.poly([x - 16, 112, x + 2, 66, x + 20, 112], 0, ramp('#3c5a52', '#274140', '#1a2c30')); } }));
  const fx = 160, fy = 146; for (let i = 0; i < 5; i++) p.line(fx - 14 + i * 3, fy + 4 - (i % 2) * 3, fx + 14 - i * 3, fy + (i % 3) * 2, hex(i % 2 ? '#5f3528' : '#8a5236'), 3); flame(p, fx, fy, t, 2.5); flame(p, fx - 8, fy + 2, t, 1.4, 4); flame(p, fx + 8, fy + 2, t, 1.5, 7);
  for (let i = 0; i < 16; i++) { const q = (t * 0.35 + noise(i)) % 1; p.set(fx + Math.sin(q * 6 + i) * 10 + (noise(i) - 0.5) * 20, fy - 12 - q * 90, hex(q < 0.5 ? '#ffc23c' : '#e8443f')); }
  L.push({ x: fx, y: fy - 14, r: 175 + flick(t) * 5, c: [64, 26, -6] });
  if (seated) { const ids = v.players.filter(q => q.char), n = ids.length, pos: Pos = {}; ids.forEach((q, i) => { const l = i < Math.ceil(n / 2), k = l ? i : i - Math.ceil(n / 2); pos[q.id] = { x: l ? fx - 34 - k * 27 : fx + 34 + k * 27, y: 150 - k * 3, flip: !l }; }); party(c, pos); }
}
// A travelling merchant's stall by the fire. The right side and the top stay quiet for the TV's text.
function shopScene(c: Ctx) {
  const { p, v, t, L } = c, x0 = 14, x1 = 134, top = 106, mid = (x0 + x1) / 2; if (!cache.has('camp')) campScene({ ...c, L: [] }, false);
  p.copy(bg('shop', q => {
    q.copy(bg('camp', () => {})); const wood = ramp('#a5673f', '#7c4632', '#552e2c');
    q.rect(x0 + 6, 60, x1 - x0 - 12, 50, hex('#281d38')); for (let x = x0 + 8; x < x1 - 8; x += 7) q.rect(x, 60, 1, 50, hex('#3a2c4a')); // back cloth
    for (const x of [x0 + 2, x1 - 6]) { q.rect(x - 1, 54, 6, 84, K); q.rect(x, 54, 4, 84, wood[1]); q.rect(x, 54, 1, 84, wood[0]); }
    q.rect(x0 - 5, top, x1 - x0 + 10, 5, K); q.rect(x0 - 4, top + 1, x1 - x0 + 8, 2, hex('#c98a55')); q.rect(x0 - 4, top + 3, x1 - x0 + 8, 1, wood[1]);
    q.rect(x0 - 1, top + 5, x1 - x0 + 2, 28, K); for (let x = x0; x < x1; x++) for (let y = 0; y < 27; y++) q.set(x, top + 5 + y, x % 12 === 0 ? wood[2] : y < 2 ? wood[2] : noise(Math.floor(x / 12) * 9 + (y >> 2)) > 0.62 ? wood[0] : wood[1]);
    q.poly([mid - 24, top + 5, mid + 24, top + 5, mid, top + 24], 0, ramp('#9c2440', '#6d1a34')); q.disc(mid, top + 12, 4, 4, hex('#ffd25a')); q.disc(mid, top + 12, 2, 2, hex('#cf8a2c')); // cloth with a coin
    q.rect(x1 + 5, 124, 13, 14, K); q.rect(x1 + 6, 125, 11, 12, wood[1]); q.rect(x1 + 6, 128, 11, 1, wood[2]); q.rect(x1 + 6, 133, 11, 1, wood[2]);
  }));
  p.blit(keeperSprite(t % 4.3 < 0.16), mid - 11, 80 + Math.round(Math.sin(t * 1.6) * 0.7)); p.rect(x0 - 4, top + 1, x1 - x0 + 8, 2, hex('#c98a55')); p.rect(x0 - 5, top, x1 - x0 + 10, 1, K);
  // Striped awning, scalloped edge.
  const cols = [hex('#e8443f'), hex('#f4e3bf')], dark = [hex('#9c2440'), hex('#c7a679')]; for (let y = 0; y < 17; y++) for (let x = x0 - 8 + (16 - y) * 0.5; x < x1 + 8 - (16 - y) * 0.5; x++) { const k = Math.floor((x - x0 + 8) / 10), u = (x - x0 + 8) % 10; p.set(x, 46 + y, y > 11 ? dark[k & 1] : cols[k & 1]); if (y === 16) { const h = Math.round(Math.sqrt(Math.max(0, 25 - (u - 4.5) ** 2))); for (let j = 1; j <= h; j++) p.set(x, 46 + y + j, j === h ? K : dark[k & 1]); } }
  p.rect(x0 - 1, 45, x1 - x0 + 2, 1, K);
  const sway = Math.sin(t * 1.3) * 1.2, lx = x1 - 17; p.line(lx, 64, lx + sway, 70, K); p.blit(itemSprite('lantern'), lx + sway - 7, 69); L.push({ x: lx + sway, y: 77, r: 62 + flick(t) * 2, c: [36, 18, -4] }, { x: mid, y: 92, r: 80, c: [14, 6, 0] });
  const fx = 166, fy = 141; for (let i = 0; i < 4; i++) p.line(fx - 9 + i * 2, fy + 3 - (i % 2) * 2, fx + 9 - i * 2, fy + (i % 3), hex(i % 2 ? '#5f3528' : '#8a5236'), 2); flame(p, fx, fy, t, 1.7); flame(p, fx - 5, fy + 1, t, 1, 4); flame(p, fx + 5, fy + 1, t, 1.1, 7); L.push({ x: fx, y: fy - 8, r: 92 + flick(t) * 4, c: [50, 20, -6] });
  for (let i = 0; i < 9; i++) { const q = (t * 0.35 + noise(i)) % 1; p.set(fx + Math.sin(q * 6 + i) * 6 + (noise(i) - 0.5) * 10, fy - 10 - q * 60, hex(q < 0.5 ? '#ffc23c' : '#e8443f')); }
  // Goods on the counter, either side of the shopkeeper, each catching the light in turn.
  const n = v.shop.length, half = Math.ceil(n / 2); v.shop.forEach((it, i) => {
    const l = i < half, k = l ? i : i - half, x = l ? x0 + 4 + k * 16 : x1 - 18 - (n - half - 1 - k) * 16, y = top - 13, g = (t * 0.45 + i / Math.max(1, n)) % 1; p.blit(itemSprite(it), x, y);
    if (g < 0.16) { const f = Math.sin((g / 0.16) * 3.14), a = x + 3 + g * 50, b = y + 3; p.rect(a - 2 * f, b, 4 * f + 1, 1, hex('#ffffff')); p.rect(a, b - 2 * f, 1, 4 * f + 1, hex('#ffffff')); }
  });
  const ids = v.players.filter(q => q.char), gap = Math.min(24, 140 / Math.max(1, ids.length - 1)), sx = 84 - (gap * (ids.length - 1)) / 2, pos: Pos = {}; ids.forEach((q, i) => (pos[q.id] = { x: Math.round(sx + i * gap), y: 146 + (i % 2) * 9, flip: sx + i * gap > mid + 30 })); party(c, pos);
}
function bossScene(c: Ctx) {
  const { p, v, t, s, L, tx } = c, b = v.boss!, th = v.themes[v.floor], rev = v.phase === 'bossReveal', tl = rev ? timeline(b.ev) : [], cur = tl.filter(x => s >= x.at && s < x.at + x.len); p.copy(b.kind === 'gatekeeper' ? outside('road') : inside(th));
  if (b.kind === 'dragon') { for (let x = 0; x < W; x++) { const h = 16 + Math.sin(x * 0.045 + 1) * 7 + (x > 170 ? 9 : 0) + noise(x) * 1.5; for (let y = 0; y < h; y++) { const n = noise(x * 13 + y * 7); p.set(x, GROUND + 2 - y, hex(n > 0.86 ? '#fff6d0' : n > 0.45 ? '#ffc23c' : '#c9802c')); } } for (let i = 0; i < 9; i++) p.blit(chestSprite(i % 2 > 0), 8 + i * 38, GROUND - 26 + (i % 3) * 6); }
  if (b.kind === 'golem') { for (let y = 0; y < 100; y++) { const x = 296 + Math.sin(y * 0.1 + t * 3) * 2; p.rect(x, y + 28, 9, 1, hex((y + Math.floor(t * 20)) % 9 < 4 ? '#ffc23c' : '#ff7a2c')); } L.push({ x: 300, y: 90, r: 90, c: [90, 30, 0] }); }
  const at = cur.find(x => ['attack', 'bandit'].includes(x.ev.k)), aq = at && at.ev.k === 'attack' ? Math.sin(Math.min(1, (s - at.at) / at.len) * Math.PI) : 0, dd = tl.find(x => x.ev.k === 'dead'), dead = dd && s > dd.at ? Math.min(1, (s - dd.at) / 1.4) : b.dead && !rev ? 1 : 0;
  const did = cur.find(x => x.ev.k === 'did' && (x.ev.act === 'strike' || x.ev.act === 'strong')), inn = v.phase === 'bossIntro' ? Math.min(1, s / 1.8) : 1;
  const sp = boss(b.kind, { t, attack: aq, hurt: 0, dead }); const bx = 138 + (1 - inn) * 170 + (did ? Math.sin(s * 60) * 2 : 0); p.blit(sp, bx, GROUND + 16 - 144, { tint: did && Math.floor((s - did.at) * 16) % 2 === 0 ? hex('#ffffff') : undefined, dither: dead > 0.7 ? 1.3 - dead * 0.5 : undefined });
  const ids = v.players.map(q => q.id), pos: Pos = {}; ids.forEach((id, i) => { pos[id] = { x: 24 + (i % 4) * 27 + (i > 3 ? 12 : 0), y: GROUND + (i > 3 ? 24 : 1) }; }); const hurt: Record<string, number> = {};
  if (did) { pos[did.ev.who!].x += Math.sin(((s - did.at) / did.len) * Math.PI) * 74; pos[did.ev.who!].pose = 'walk'; burst(p, 190, 90, s - did.at, 16, [hex('#fff6e0'), hex('#ffd25a'), hex('#ff8a3c')], 60, 40, did.i); tx.push({ s: `-${did.ev.n}`, x: 206, y: 58 - (s - did.at) * 20, size: 14, c: '#ffd25a', align: 'center' }); }
  for (const x of cur) { if (x.ev.k === 'hit') hurt[x.ev.who!] = s - x.at; if (x.ev.k === 'did') { const a = pos[x.ev.who!]; if (x.ev.act === 'loot') { a.pose = 'cheer'; p.blit(coinSprite, a.x, a.y - 36); L.push({ x: a.x, y: a.y, r: 30, c: [70, 50, 0] }); } if (x.ev.act === 'guard') effects(c, [{ ...x, ev: { k: 'shield', to: x.ev.who } }], pos); } }
  const guarding = rev && b.choice; if (guarding) for (const id of ids) if (b.choice![id] === 'guard' && c.st[id].alive && s > (tl.find(x => x.ev.k === 'did' && x.ev.who === id)?.at ?? 0)) { const a = pos[id]; p.rect(a.x + 8, a.y - 16, 3, 13, hex('#8fc4ff')); p.rect(a.x + 8, a.y - 16, 1, 13, hex('#ffffff')); }
  if (dead > 0.9) for (const id of ids) pos[id].pose = 'cheer'; party(c, pos, { hurt }); effects(c, cur, pos);
  if (at) { const a = pos[at.ev.who!], q = (s - at.at) / at.len; if (at.ev.k === 'bandit') { const x = 330 - q * 420; for (let i = 0; i < 3; i++) p.rect(x + i * 16, a.y - 14 + i * 3, 12, 2, hex('#d9b88c')); }
    else if (b.kind === 'dragon') { const hx = bx + 20, hy = 78; for (let i = 0; i < 90; i++) { const u = noise(i) * Math.min(1, q * 2.4), sprd = u * 15; if (q > 0.85) break; p.rect(hx + (a.x - hx) * u + (noise(i + 9) - 0.5) * sprd, hy + (a.y - 10 - hy) * u + (noise(i + 21) - 0.5) * sprd + flick(t, i) * 2, 2 + (i % 3), 2 + (i % 2), hex(['#fff6d0', '#ffd25a', '#ff8a3c', '#e8443f'][Math.min(3, Math.floor(u * 4))])); } L.push({ x: (hx + a.x) / 2, y: (hy + a.y) / 2, r: 90, c: [120, 50, 0] }); }
    else if (b.kind === 'golem') { for (let i = 0; i < 3; i++) { const u = Math.min(1, q * 1.7 - i * 0.1); if (u > 0) p.ball(170 + (a.x - 170) * u, 70 + (a.y - 80) * u - Math.sin(u * 3.1) * 26, 7 - i, 6 - i, ramp('#ffc23c', '#ff7a2c', '#5e4f56')); } } else for (let i = 0; i < 26; i++) { const an = -1.2 + (i / 26) * 2.2 * Math.min(1, q * 2); p.rect(a.x + 34 - Math.cos(an) * 34, a.y - 12 + Math.sin(an) * 26, 3, 2, hex('#fff6e0')); }
  }
  L.push({ x: bx + 90, y: 80, r: 118, c: b.kind === 'dragon' ? [60, 20, 0] : [24, 14, 0] }, { x: 70, y: 120, r: 100, c: [26, 12, 0] });
}
function finaleScene(c: Ctx) {
  const { p, v, t, s, L } = c, win = v.dragonDead;
  p.copy(bg('fin' + win, q => { if (win) { q.grad(0, 0, W, 130, ramp('#3b4a9a', '#7c62b0', '#e07a84', '#ffb870', '#ffe9b0')); q.disc(160, 116, 34, 34, hex('#fff6d0')); } else { q.grad(0, 0, W, 130, ramp('#14081c', '#3c0f2c', '#8c1f35', '#e0522f')); } q.poly([0, 180, 0, 112, 50, 88, 90, 108, 140, 96, 190, 112, 250, 84, 320, 110, 320, 180], hex(win ? '#5b4378' : '#2a1030')); for (let y = 128; y < H; y++) for (let x = 0; x < W; x++) q.set(x, y, ramp(...(win ? ['#7d9a5a', '#4f7350', '#2f4c44'] : ['#4a2338', '#2d152b', '#1c0c1f']))[Math.min(2, Math.floor((y - 128) / 20 + bayer(x, y)))]); }));
  if (win) { p.blit(boss('dragon', { t: 0, attack: 0, hurt: 0, dead: 1 }), 110, GROUND - 138); for (let i = 0; i < 46; i++) { const q = (t * 0.22 + noise(i)) % 1; p.rect(noise(i + 5) * W + Math.sin(t + i) * 5, q * H, 2, 2, hex(['#ffd25a', '#e8443f', '#4fd0bd', '#fff6e0'][i % 4])); } }
  else { p.blit(boss('dragon', { t, attack: Math.max(0, Math.sin(t * 1.2)), hurt: 0, dead: 0 }), 118, GROUND - 134); for (let i = 0; i < 50; i++) { const q = (t * 0.3 + noise(i)) % 1; p.rect(noise(i + 5) * W + Math.sin(t * 2 + i) * 8, H - q * H, 1, 2, hex(i % 2 ? '#ff8a3c' : '#ffd25a')); } }
  const pos: Pos = {}, n = v.players.length; v.players.forEach((q, i) => (pos[q.id] = { x: 20 + i * Math.min(24, 180 / n), y: 156 + (i % 2) * 8, pose: s > 2.5 && ((q.loyalty === 'hero') === win) ? 'cheer' : 'idle' })); Object.values(c.st).forEach(x => (x.alive = true)); L.push({ x: 160, y: 80, r: 300, c: win ? [20, 10, 0] : [50, 6, 0] });
  if (s > 2.5) v.players.forEach(q => { if (q.loyalty === 'servant') { const a = pos[q.id]; L.push({ x: a.x, y: a.y - 10, r: 34, c: [120, 0, 10] }); flame(p, a.x, a.y - 22, t, 1.6); } });
  party(c, pos);
}

const zoom = new Uint32Array(W * H), zoomX = new Int32Array(W);
export function drawTV(p: Px, v: View, now: number, clock: number, lab: Labels): { tx: Txt[]; } {
  const c: Ctx = { p, v, now, t: clock, s: secs(v, now), tx: [], L: [], lab, st: shown(v, now) }; const { L, s } = c; p.noclip();
  const th = v.themes[v.floor], idx = v.floor * 5 + v.stop, mapT = 4; let night: [number, number, number] = [26, 14, 52], amb = 0.3; const total = (v.deadline - v.start) / 1000 || 1, lf = Math.max(0, Math.min(1, left(v, now) / total));
  if (v.phase === 'lobby' || v.phase === 'roles') { campScene(c); amb = 0.35; }
  else if (v.phase === 'shop') { shopScene(c); amb = 0.34; }
  else if (v.phase === 'intro') { drawMap(c, idx - 1, idx, Math.min(1, s / 5)); amb = 0.45; }
  else if (v.phase === 'fork') { drawMap(c, idx - 1, idx - 1, 1); amb = 0.45; }
  else if (v.phase === 'clues' && s < mapT && v.stop > 0) { drawMap(c, idx - 1, idx, Math.min(1, s / 3)); amb = 0.45; }
  else if (['clues', 'talk', 'vote', 'tally', 'tie', 'act', 'opening', 'monster', 'reveal'].includes(v.phase)) {
    if (v.phase === 'clues' && v.stop === 0) c.s = s + 4; night = T[th].night; amb = ['talk', 'vote', 'act'].includes(v.phase) ? 0.26 + lf * 0.18 : 0.42;
    groupScene(c, v.groups[0]);
  } else if (v.phase === 'bossIntro' || v.phase === 'bossPick' || v.phase === 'bossReveal') { bossScene(c); night = T[th].night; amb = 0.36; }
  else if (v.phase === 'finale') { finaleScene(c); amb = 0.7; }
  else { campScene(c, true); if (v.phase === 'spoils') { for (let i = 0; i < 70; i++) { const a = noise(i), y = 158 - noise(i + 30) * 16 * (1 - Math.abs(a - 0.5) * 2); p.blit(coinSprite, 132 + a * 52, y); } L.push({ x: 160, y: 150, r: 60, c: [80, 60, 0] }); } amb = 0.35; }
  if (c.dark) amb *= 1 - c.dark;
  p.light(L, amb, night);
  // Close-ups: crop around the door and scale up, words included.
  if (c.cam && c.cam.k > 1) {
    const { k } = c.cam, cx = Math.max(W / 2 / k, Math.min(W - W / 2 / k, c.cam.x)), cy = Math.max(H / 2 / k, Math.min(H - H / 2 / k, c.cam.y)), src = zoom; src.set(p.d); for (let x = 0; x < W; x++) zoomX[x] = Math.floor(cx + (x - W / 2) / k);
    for (let y = 0; y < H; y++) { const sy = Math.floor(cy + (y - H / 2) / k) * W, o = y * W; for (let x = 0; x < W; x++) p.d[o + x] = src[sy + zoomX[x]]; }
    c.tx = c.tx.map(q => ({ ...q, x: (q.x - cx) * k + W / 2, y: (q.y - cy) * k + H / 2 })).filter(q => q.x > 4 && q.x < W - 4 && q.y > 24 && q.y < H - 30);
  }
  if (c.fade) { const f = Math.min(1, c.fade); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bayer(x, y) < f) p.d[y * W + x] = K; if (f > 0.5) c.tx = []; }
  // Boss health is drawn after the light so it always reads.
  if (v.boss && ['bossIntro', 'bossPick', 'bossReveal'].includes(v.phase)) {
    const b = v.boss, tl = v.phase === 'bossReveal' ? timeline(b.ev) : [], back = tl.filter(x => x.ev.k === 'did' && s < x.at + 0.2).reduce((a, x) => a + (x.ev.n ?? 0), 0), hp = Math.min(b.max, b.hp + back), w = 120, x0 = 186; p.rect(x0 - 2, 146, w + 4, 9, K); p.rect(x0, 148, w, 5, hex('#3a2c4a')); p.rect(x0, 148, (w * hp) / b.max, 5, hex('#e8443f')); p.rect(x0, 148, (w * hp) / b.max, 1, hex('#ff8a5c')); for (let i = 1; i < b.max; i++) p.rect(x0 + (w * i) / b.max, 148, 1, 5, K); c.tx.push({ s: `${hp}/${b.max}`, x: x0 + w / 2, y: 145, size: 7, c: '#fff1d6', align: 'center' });
  }
  return { tx: c.tx };
}
export type { PubPlayer };
// Paints the low-res buffer and crisp text onto a canvas of any size.
// Words, drawn sharp on a canvas of their own above the picture.
export function drawText(cv: HTMLCanvasElement, tx: Txt[], big = 1) {
  const g = cv.getContext('2d')!, s = cv.width / W; g.clearRect(0, 0, cv.width, cv.height);
  for (const t of tx) { const z = Math.max(9, (t.size ?? 7) * s * 1.25 * big); g.font = `${z}px "Jersey 10", monospace`; g.textAlign = t.align ?? 'left'; g.textBaseline = 'alphabetic'; const w = g.measureText(t.s).width; let x = t.x * s; if (t.align === 'center') x = Math.max(w / 2 + 4, Math.min(cv.width - w / 2 - 4, x)); if (t.box) { g.fillStyle = t.box; g.fillRect(x - (t.align === 'center' ? w / 2 : 0) - z * 0.3, t.y * s - z * 0.68, w + z * 0.6, z * 0.86); } g.fillStyle = '#140d20'; const o = Math.max(1, Math.round(z / 11)); for (const [a, b] of [[-o, 0], [o, 0], [0, -o], [0, o], [o, o]]) g.fillText(t.s, x + a, t.y * s + b); g.fillStyle = t.c ?? '#fff'; g.fillText(t.s, x, t.y * s); }
}
