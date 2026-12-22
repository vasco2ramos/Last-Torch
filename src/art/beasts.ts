import { Px, ramp, hex, noise } from './px';
import type { BossKind, Theme } from '../engine/types';
const K = hex('#1b1326');
const RED = ramp('#ff8a5c', '#e8443f', '#b02a45', '#731d42', '#42143a'), BELLY = ramp('#ffe2a0', '#f2ad5e', '#c9693f', '#8a3a3c'), HORN = ramp('#fff3d0', '#d9b88c', '#8f6a5e'), WING = ramp('#a02548', '#701c44', '#451440', '#2c0f33');
const STEEL = ramp('#dfe6f2', '#98a3bd', '#5d6684', '#3a3d5c', '#262440'), SKIN = ramp('#a9cf6a', '#6fa04e', '#456f44', '#2b4a3c'), STONE = ramp('#b7a99e', '#87786f', '#5e4f56', '#3f3344', '#2a2036'), LAVA = ramp('#fff0a0', '#ffc23c', '#ff7a2c', '#d63a2c'), WOOD = ramp('#b9784a', '#8a5236', '#5f3528');
export type BPose = { t: number; attack: number; hurt: number; dead: number };
const buf = new Px(200, 150);
// Everything is drawn into a private buffer, outlined, then placed.
export function boss(kind: BossKind, o: BPose): Px {
  buf.clear(); ({ dragon, gatekeeper, golem })[kind](buf, o); buf.outline(K); return buf;
}
function dragon(p: Px, { t, attack: a, dead }: BPose) {
  const br = Math.sin(t * 1.6) * 1.6, sway = Math.sin(t * 0.9) * 4, fl = Math.sin(t * 2.1) * 7, d = dead;
  const wing = (x: number, y: number, s: number, r: typeof WING) => {
    const tipY = y - 62 * s + fl * s + d * 60, q = [[x - 26 * s, tipY + 6], [x + 14 * s, tipY - 4], [x + 44 * s, tipY + 16 * s], [x + 56 * s, tipY + 44 * s]];
    p.poly([x, y, q[0][0], q[0][1], x - 8 * s, tipY + 22 * s, q[1][0], q[1][1], x + 22 * s, tipY + 26 * s, q[2][0], q[2][1], x + 36 * s, tipY + 42 * s, q[3][0], q[3][1], x + 20 * s, y + 6], 0, r);
    for (const [qx, qy] of q) p.line(x + 4, y, qx, qy, RED[2], 2);
  };
  wing(142, 78 + d * 20, 1, WING);
  // tail
  for (let i = 0; i < 26; i++) { const f = i / 25; p.ball(160 + Math.sin(f * 2.6) * 30, 122 - f * 8 + Math.sin(f * 5 + t) * 4 + d * 8, 15 * (1 - f) + 2, 11 * (1 - f) + 2, RED); }
  p.ball(140, 106 + br + d * 14, 36, 30, RED);
  for (let i = 0; i < 6; i++) p.ball(113 + i * 3.2, 90 + i * 8 + br + d * 12, 13 - i * 0.6, 6, BELLY);
  // legs
  for (const [x, dy] of [[158, 0], [122, 2]] as const) { p.ball(x, 124 + dy, 13, 16, RED); p.ball(x - 5, 138, 12, 6, RED); for (let k = 0; k < 3; k++) p.poly([x - 17 + k * 6, 139, x - 12 + k * 6, 137, x - 14 + k * 6, 144], HORN[0]); }
  wing(128, 82 + d * 22, 0.72, ramp('#cf3a50', '#96264a', '#5e1a44', '#3a1238'));
  // neck
  const hx = 58 + sway - a * 20, hy = 44 + br * 1.5 + a * 16 + d * 74, bx = 116, by = 84 + d * 20, N = 15; const pts: number[][] = [];
  for (let i = 0; i <= N; i++) { const f = i / N; pts.push([bx + (hx + 12 - bx) * f + Math.sin(f * Math.PI) * 10, by + (hy - by) * f - Math.sin(f * Math.PI) * (12 - d * 30)]); }
  pts.forEach(([x, y], i) => { const r = 17 - i * 0.5; if (i % 2 === 0) p.poly([x + r - 5, y - 6, x + r + 6, y - 9, x + r - 4, y + 3], HORN[1]); p.ball(x, y, r * 0.86, r * 0.8, RED); });
  pts.forEach(([x, y], i) => { if (i < N) p.ball(x - (12 - i * 0.35) * 0.62, y + 3.5, 6, 3.2, BELLY); });
  // head
  const j = a * 11 + (1 - d) * (1 + Math.sin(t * 1.6) * 0.8);
  p.poly([hx + 12, hy - 8, hx + 34, hy - 24, hx + 24, hy - 5], 0, HORN); p.poly([hx + 8, hy - 9, hx + 22, hy - 30, hx + 17, hy - 7], 0, HORN);
  p.poly([hx + 14, hy + 5, hx - 24, hy + 5 + j, hx - 20, hy + 10 + j, hx + 2, hy + 14 + j * 0.6, hx + 18, hy + 10], 0, RED.slice(1));
  if (j > 3) p.poly([hx + 10, hy + 4, hx - 21, hy + 4, hx - 21, hy + 4 + j, hx + 8, hy + 6 + j * 0.5], hex('#5a0f2c'));
  p.ball(hx + 7, hy - 1, 15, 11.5, RED); p.poly([hx + 6, hy - 10, hx - 14, hy - 5, hx - 29, hy - 2, hx - 30, hy + 4, hx - 22, hy + 6, hx + 12, hy + 7], 0, RED);
  p.ball(hx - 26, hy - 1, 5, 4, RED); p.set(hx - 27, hy - 2, K); p.set(hx - 28, hy - 2, K);
  for (let k = 0; k < 6; k++) { const x = hx - 26 + k * 6; p.poly([x, hy + 5, x + 3, hy + 5, x + 1, hy + 9], HORN[0]); if (j > 4) p.poly([x + 1, hy + 5 + j - k * 0.6, x + 4, hy + 5 + j - k * 0.6, x + 2, hy + 1 + j - k * 0.6], HORN[0]); }
  p.line(hx - 6, hy - 9, hx + 8, hy - 7, RED[4], 2);
  if (d > 0.5) { p.line(hx - 3, hy - 4, hx + 3, hy - 2, K, 2); } else { p.rect(hx - 4, hy - 6, 6, 4, hex('#ffd25a')); p.rect(hx - 4, hy - 6, 6, 1, RED[4]); p.rect(hx - 2, hy - 6, 2, 4, K); p.set(hx - 4, hy - 5, hex('#fff6e0')); }
}
function gatekeeper(p: Px, { t, attack: a, dead: d }: BPose) {
  const br = Math.sin(t * 1.7) * 1.5, y = d * 26, x = 124 - a * 8;
  for (const s of [-1, 1]) { p.ball(x + s * 17, 122 + y * 0.3, 13, 16, STEEL); p.ball(x + s * 18 - 5, 138, 15, 6, STEEL); p.ball(x + s * 17, 114 + y * 0.3, 9, 8, STEEL.slice(0, 4)); }
  // halberd
  const ang = -0.12 - a * 0.85 + d * 1.2, gx = x - 40, gy = 92 + y, L = 74; const tip = [gx + Math.sin(ang) * L, gy - Math.cos(ang) * L], but = [gx - Math.sin(ang) * 48, gy + Math.cos(ang) * 48];
  p.line(but[0], but[1], tip[0], tip[1], WOOD[1], 4); p.line(but[0] - 1, but[1], tip[0] - 1, tip[1], WOOD[0], 1);
  const R = (u: number, v: number) => [tip[0] + Math.cos(ang) * u - Math.sin(-ang) * v * -1 * -1, tip[1] + Math.sin(ang) * u + Math.cos(ang) * v];
  p.poly([...R(-3, -16), ...R(3, 0), ...R(-3, 6), ...R(-8, 2)], 0, STEEL); p.poly([...R(-2, 2), ...R(-22, -6), ...R(-26, 8), ...R(-20, 22), ...R(-2, 14)], 0, STEEL); p.poly([...R(2, 4), ...R(14, 8), ...R(2, 13)], 0, STEEL);
  // body
  p.ball(x, 88 + y + br, 36, 34, STEEL); p.ball(x - 4, 98 + y + br, 26, 22, SKIN); p.rect(x - 34, 110 + y, 66, 7, WOOD[2]); p.rect(x - 34, 110 + y, 66, 2, WOOD[0]); p.ball(x - 4, 113 + y, 7, 6, LAVA);
  for (let i = -1; i <= 1; i++) p.line(x - 4 + i * 15, 66 + y + br, x - 4 + i * 11, 84 + y + br, STEEL[3], 3);
  // tower shield like a portcullis
  const sx = x + 38, sy = 60 + y; p.poly([sx - 18, sy, sx + 20, sy - 6, sx + 22, sy + 54, sx + 2, sy + 70, sx - 18, sy + 58], 0, WOOD); for (let i = 0; i < 4; i++) p.line(sx - 14 + i * 10, sy, sx - 13 + i * 10, sy + 60, STEEL[2], 3); for (let i = 0; i < 4; i++) p.line(sx - 17, sy + 8 + i * 16, sx + 21, sy + 4 + i * 16, STEEL[1], 3);
  p.ball(x - 34, 72 + y + br, 15, 13, STEEL); p.ball(x + 30, 70 + y + br, 15, 13, STEEL); for (const q of [x - 38, x + 32]) p.poly([q - 4, 62 + y + br, q + 5, 62 + y + br, q, 48 + y + br], 0, HORN);
  p.ball(gx + 2, gy, 9, 8, SKIN); p.ball(x - 36, 84 + y, 9, 11, SKIN);
  // head
  const hy = 46 + y * 1.3 + br; p.ball(x - 6, hy, 17, 16, SKIN); p.poly([x - 25, hy - 2, x - 25, hy - 14, x - 6, hy - 24, x + 13, hy - 14, x + 13, hy - 2, x + 4, hy - 5, x - 18, hy - 5], 0, STEEL); p.rect(x - 9, hy - 22, 5, 22, STEEL[1]);
  p.rect(x - 19, hy - 3, 6, 3, hex(d > 0.5 ? '#2b4a3c' : '#ffd25a')); p.rect(x - 3, hy - 3, 6, 3, hex(d > 0.5 ? '#2b4a3c' : '#ffd25a')); if (d < 0.5) { p.rect(x - 18, hy - 3, 2, 3, K); p.rect(x - 2, hy - 3, 2, 3, K); }
  p.rect(x - 17, hy + 8, 20, 3, hex('#2b1d30')); p.poly([x - 17, hy + 9, x - 12, hy + 9, x - 15, hy + 1], HORN[0]); p.poly([x - 1, hy + 9, x + 4, hy + 9, x + 2, hy + 1], HORN[0]);
}
function golem(p: Px, { t, attack: a, dead: d }: BPose) {
  const br = Math.sin(t * 1.2) * 2, g = 0.5 + 0.5 * Math.sin(t * 3), x = 108 - a * 8, off = (i: number) => d * (noise(i) * 40 + 8), glow = d > 0.6 ? STONE[3] : LAVA[g > 0.5 ? 1 : 2];
  const block = (cx: number, cy: number, w: number, h: number, i: number) => {
    cy = Math.min(138 - h / 2, cy + off(i)); cx += d * (noise(i + 9) - 0.5) * 34;
    p.poly([cx - w / 2 + 3, cy - h / 2, cx + w / 2 - 4, cy - h / 2 + 1, cx + w / 2, cy - h / 4, cx + w / 2 - 2, cy + h / 2 - 2, cx - w / 2 + 2, cy + h / 2, cx - w / 2, cy], 0, STONE);
    p.line(cx - w / 2 + 4, cy - h / 2 + 1, cx + w / 4, cy - h / 2 + 1, STONE[0]);
    for (let k = 0; k < (w * h) / 60; k++) p.set(cx + (noise(i * 31 + k) - 0.5) * (w - 6), cy + (noise(i * 57 + k) - 0.5) * (h - 6), STONE[noise(i + k) > 0.5 ? 3 : 0]);
  };
  block(x - 18, 122, 22, 34, 1); block(x + 20, 122, 24, 34, 2);
  p.rect(x - 20, 60, 42, 52, glow); block(x, 104 + br * 0.4, 48, 18, 3); block(x - 15, 80 + br, 32, 28, 4); block(x + 18, 78 + br, 34, 32, 5); block(x + 1, 62 + br, 60, 14, 6);
  if (d < 0.6) { p.ball(x + 1, 84 + br, 9, 9, LAVA, 0, 0); p.ball(x + 1, 84 + br, 5 + g * 2, 5 + g * 2, LAVA.slice(0, 2), 0, 0); }
  const ay = a * -40; const arm = (s: number, i: number) => { const ax = x + s * 40, r = s < 0 ? ay : ay * 0.4; p.line(x + s * 28, 68 + br, ax, 84 + br + r, glow, 6); block(ax - s * 4, 70 + br + r * 0.3, 24, 22, i); block(ax, 94 + br + r, 20, 24, i + 1); block(ax + s * 2 - a * 8, 116 + br + r * 1.3, 28, 24, i + 2); };
  arm(1, 10); arm(-1, 14);
  const hy = 42 + br + off(20) * 1.6; block(x - 4, 42 + br, 34, 28, 20); if (d < 0.6) { p.rect(x - 17, hy - 2, 8, 4, LAVA[0]); p.rect(x - 1, hy - 2, 8, 4, LAVA[0]); p.rect(x - 16, hy - 1, 3, 2, LAVA[3]); p.rect(x, hy - 1, 3, 2, LAVA[3]); for (let i = 0; i < 5; i++) p.rect(x - 15 + i * 5, hy + 7, 3, 3, glow); }
  // a dwarf crown of anvils
  if (d < 0.6) for (let i = 0; i < 3; i++) p.poly([x - 18 + i * 11, hy - 13, x - 10 + i * 11, hy - 13, x - 14 + i * 11, hy - 23 - (i === 1 ? 4 : 0)], 0, STEEL);
}
const mb = new Px(56, 44);
export function monster(th: Theme, t: number, lunge: number, dead: number): Px {
  const p = mb; p.clear(); const b = Math.sin(t * 3) * 1.2, x = 30 - lunge * 6, d = dead;
  if (th === 'road') { // wolf
    const F = ramp('#b7a9b8', '#7d6f8a', '#524663', '#332a48'); const y = 24 + d * 10;
    for (const lx of [x - 8, x - 3, x + 11, x + 16]) p.rect(lx, y + 5, 4, 41 - y - 5, F[2]);
    p.ball(x + 4, y, 16, 9, F); p.poly([x + 18, y - 4, x + 26, y - 14 + b, x + 24, y + 2], 0, F); p.ball(x - 8, y - 4 + b, 10, 9, F); p.poly([x - 11, y - 11 + b, x - 7, y - 22 + b, x - 3, y - 10 + b], 0, F); p.poly([x - 5, y - 11 + b, x, y - 20 + b, x + 2, y - 8 + b], 0, F);
    p.poly([x - 13, y - 7 + b, x - 26, y - 1 + b, x - 24, y + 3 + b, x - 10, y + 4 + b], 0, F); p.rect(x - 26, y - 1 + b, 3, 2, K); for (let i = 0; i < 4; i++) p.rect(x - 23 + i * 3, y + 2 + b, 1, 3, HORN[0]); p.rect(x - 13, y - 6 + b, 4, 2, hex(d ? '#332a48' : '#ff5a3c'));
  } else if (th === 'halls') { // forge spider
    const F = ramp('#7ad0c0', '#3d8f92', '#285d70', '#1d3450'); const y = 24 + d * 12;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const k = s * (12 + i * 4), w = Math.sin(t * 5 + i * 2) * 2; p.line(x + s * 6, y, x + k, y - 13 + i * 3 + w, F[1], 2); p.line(x + k, y - 13 + i * 3 + w, x + k + s * 5, 41, F[2], 2); }
    p.ball(x + 7, y - 2 + b, 14, 12, F); p.poly([x + 3, y - 8 + b, x + 11, y - 8 + b, x + 7, y + 4 + b], hex('#ff8a3c')); p.ball(x - 9, y + 2 + b, 9, 8, F); for (const [ex, ey] of [[-15, 0], [-11, -2], [-12, 3], [-7, 0]]) p.rect(x + ex, y + ey + b, 2, 2, hex(d ? '#1d3450' : '#ffd25a')); p.poly([x - 15, y + 8 + b, x - 12, y + 8 + b, x - 15, y + 14 + b], HORN[0]); p.poly([x - 9, y + 8 + b, x - 6, y + 8 + b, x - 9, y + 14 + b], HORN[0]);
  } else { // dragon whelp
    const y = 26 + d * 8; p.poly([x + 6, y - 4, x + 2, y - 24 - b * 3, x + 14, y - 17 - b * 2, x + 24, y - 20 - b * 3, x + 18, y], 0, WING); for (let i = 0; i < 9; i++) p.ball(x + 14 + i * 1.4, y + 9 - Math.sin(i / 3) * 5, 6 - i * 0.6, 4.5 - i * 0.4, RED);
    p.ball(x + 6, y + 4, 12, 11, RED); p.ball(x + 1, y + 7, 7, 8, BELLY); p.rect(x - 2, 38, 6, 4, RED[2]); p.rect(x + 9, 38, 6, 4, RED[2]);
    p.poly([x - 3, y - 14 + b, x + 6, y - 24 + b, x + 3, y - 10 + b], 0, HORN); p.ball(x - 6, y - 7 + b, 10, 8.5, RED); p.poly([x - 10, y - 8 + b, x - 24, y - 4 + b, x - 22, y + 1 + b, x - 6, y + 1 + b], 0, RED); p.rect(x - 11, y - 10 + b, 4, 4, hex(d ? '#42143a' : '#ffd25a')); if (!d) p.rect(x - 10, y - 10 + b, 1, 4, K); for (let i = 0; i < 3; i++) p.rect(x - 20 + i * 4, y + 1 + b, 1, 2, HORN[0]);
  }
  p.outline(K); return p;
}
