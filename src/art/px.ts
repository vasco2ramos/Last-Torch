// A tiny software renderer. Every scene is drawn pixel by pixel into a 320x180 buffer.
export const W = 320, H = 180;
export const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
export const bayer = (x: number, y: number) => B4[((y & 3) << 2) | (x & 3)];
export type Ramp = number[];
export const ramp = (...c: string[]): Ramp => c.map(hex);
export type Light = { x: number; y: number; r: number; c?: [number, number, number] };

export class Px {
  d: Uint32Array; cx0 = 0; cx1: number;
  constructor(public w = W, public h = H) { this.d = new Uint32Array(w * h); this.cx1 = w; }
  clip(a: number, b: number) { this.cx0 = Math.max(0, a | 0); this.cx1 = Math.min(this.w, b | 0); }
  noclip() { this.cx0 = 0; this.cx1 = this.w; }
  clear() { this.d.fill(0); }
  copy(o: Px) { this.d.set(o.d); }
  set(x: number, y: number, c: number) { x = Math.round(x); y = Math.round(y); if (x >= this.cx0 && x < this.cx1 && y >= 0 && y < this.h) this.d[y * this.w + x] = c; }
  get(x: number, y: number) { return x >= 0 && x < this.w && y >= 0 && y < this.h ? this.d[y * this.w + x] : 0; }
  rect(x: number, y: number, w: number, h: number, c: number) { x = Math.round(x); y = Math.round(y); for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = Math.max(this.cx0, x); i < Math.min(this.cx1, x + w); i++) this.d[j * this.w + i] = c; }
  // Vertical or horizontal dithered gradient.
  grad(x: number, y: number, w: number, h: number, r: Ramp, horiz = false) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const f = (horiz ? i / w : j / h) * (r.length - 1); const k = Math.floor(f); this.set(x + i, y + j, r[Math.min(r.length - 1, k + (f - k > bayer(x + i, y + j) ? 1 : 0))]); }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number, t = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (t === 1) this.set(x, y, c); else this.rect(x - (t >> 1), y - (t >> 1), t, t, c); }
  }
  poly(p: number[], c: number, r?: Ramp) {
    let y0 = Infinity, y1 = -Infinity; for (let i = 1; i < p.length; i += 2) { y0 = Math.min(y0, p[i]); y1 = Math.max(y1, p[i]); }
    for (let y = Math.max(0, Math.round(y0)); y <= Math.min(this.h - 1, Math.round(y1)); y++) {
      const xs: number[] = [];
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const ay = p[i + 1], by = p[j + 1]; if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(p[i] + ((y - ay) / (by - ay)) * (p[j] - p[i])); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x <= Math.round(xs[k + 1]); x++) {
        if (r) { const f = ((y - y0) / (y1 - y0 || 1)) * (r.length - 1), q = Math.floor(f); this.set(x, y, r[Math.min(r.length - 1, q + (f - q > bayer(x, y) ? 1 : 0))]); } else this.set(x, y, c);
      }
    }
  }
  // Dithered shaded ellipse, lit from the upper left by default. ramp goes light to dark.
  ball(x: number, y: number, rx: number, ry: number, r: Ramp, lx = -0.55, ly = -0.7) {
    for (let j = Math.floor(-ry); j <= ry; j++) for (let i = Math.floor(-rx); i <= rx; i++) {
      const u = i / rx, v = j / ry, q = u * u + v * v; if (q > 1) continue;
      const l = 0.5 - 0.5 * (u * lx + v * ly + Math.sqrt(1 - q) * 0.45), f = Math.max(0, Math.min(0.999, l * 1.15)) * (r.length - 1), k = Math.floor(f);
      this.set(x + i, y + j, r[Math.min(r.length - 1, k + (f - k > bayer(Math.round(x + i), Math.round(y + j)) ? 1 : 0))]);
    }
  }
  disc(x: number, y: number, rx: number, ry: number, c: number) { for (let j = Math.floor(-ry); j <= ry; j++) for (let i = Math.floor(-rx); i <= rx; i++) if ((i * i) / (rx * rx) + (j * j) / (ry * ry) <= 1) this.set(x + i, y + j, c); }
  outline(c: number) { const s = this.d.slice(), w = this.w; for (let y = 0; y < this.h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!s[i] && ((x && s[i - 1]) || (x < w - 1 && s[i + 1]) || (y && s[i - w]) || (y < this.h - 1 && s[i + w]))) this.d[i] = c; } }
  blit(o: Px, x: number, y: number, opt: { flip?: boolean; tint?: number; dither?: number; scale?: number } = {}) {
    x = Math.round(x); y = Math.round(y); const k = opt.scale ?? 1;
    for (let j = 0; j < o.h * k; j++) for (let i = 0; i < o.w * k; i++) {
      const c = o.d[Math.floor(j / k) * o.w + (opt.flip ? o.w - 1 - Math.floor(i / k) : Math.floor(i / k))]; if (!c) continue;
      if (opt.dither !== undefined && bayer(x + i, y + j) > opt.dither) continue;
      this.set(x + i, y + j, opt.tint ?? c);
    }
  }
  // Night falls everywhere the lights don't reach, in dithered steps.
  light(ls: Light[], amb = 0.22, night: [number, number, number] = [26, 18, 48], x0 = 0, x1 = this.w) {
    const L = 5;
    for (let y = 0; y < this.h; y++) for (let x = x0; x < x1; x++) {
      const i = y * this.w + x; let v = amb, wr = 0, wg = 0, wb = 0;
      for (const l of ls) { const dx = x - l.x, dy = (y - l.y) * 1.15, d = (dx * dx + dy * dy) / (l.r * l.r); if (d < 1) { const f = (1 - d) * (1 - d * 0.3); v += f; if (l.c) { wr += f * l.c[0]; wg += f * l.c[1]; wb += f * l.c[2]; } } }
      v = Math.min(1, v); const q = v * L, k = Math.floor(q); v = Math.min(1, (k + (q - k > bayer(x, y) ? 1 : 0)) / L);
      const c = this.d[i], n = 1 - v, m = v;
      const r = Math.min(255, (c & 255) * m + night[0] * n * 0.8 + wr * m), g = Math.min(255, ((c >> 8) & 255) * m + night[1] * n * 0.8 + wg * m), b = Math.min(255, ((c >> 16) & 255) * m + night[2] * n * 0.8 + wb * m);
      this.d[i] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
    }
  }
}
export function sprite(rows: string[], pal: Record<string, string>): Px {
  const p = new Px(Math.max(...rows.map(r => r.length)), rows.length);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.' && ch !== ' ' && pal[ch]) p.d[y * p.w + x] = hex(pal[ch]); }));
  return p;
}
export const noise = (n: number) => { let t = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
