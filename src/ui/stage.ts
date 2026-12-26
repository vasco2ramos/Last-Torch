'use client';
import { useEffect, useRef } from 'react';
import type { View } from '../engine/view';
import { Px, W, H } from '../art/px';
import { drawTV, drawText, type Txt } from '../art/scenes';
import { tr, doorName } from '../i18n';
// Runs a scene on two stacked canvases: the 320x180 picture, which the browser scales up for free, and a sharp
// layer for words, which is only redrawn when a word changes or moves. Nothing is drawn while it's off screen.
export function useStage(view: { current: View }, now: () => number, o: { gap: number; big?: number; max: number; words?: boolean; each?: (v: View, n: number) => void; end?: () => void }) {
  const pic = useRef<HTMLCanvasElement>(null), txt = useRef<HTMLCanvasElement>(null), opt = useRef(o); opt.current = o;
  useEffect(() => {
    const c = pic.current!, w = txt.current!, p = new Px(), g = c.getContext('2d', { alpha: false })!, img = new ImageData(new Uint8ClampedArray(p.d.buffer as ArrayBuffer), W, H); c.width = W; c.height = H;
    let r = 0, last = -1e9, width = 0, seen = true, key = '', font = 0, cost = 0, stop = false;
    const size = () => { width = Math.min(opt.current.max, Math.round(c.clientWidth * Math.min(2, devicePixelRatio))); }; size();
    const ro = new ResizeObserver(size), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }); ro.observe(c); io.observe(c);
    void document.fonts?.load('20px "Jersey 10"').then(() => font++, () => {});
    const f = (ms: number) => {
      if (stop) return; r = requestAnimationFrame(f); if (ms - last < (cost > 20 ? 64 : opt.current.gap)) return; last = ms; if (!width) return; // Slow screens get a steady lower rate instead of stutter.
      const v = view.current, n = now();
      if (seen) {
        const t0 = performance.now(), L = v.lang, { tx } = drawTV(p, v, n, ms / 1000, { door: (a, b, i) => doorName(L, a, b, i), path: i => tr(L)('path') + ' ' + i }); g.putImageData(img, 0, 0);
        if (opt.current.words !== false) { const k = words(tx, width, font); if (k !== key) { key = k; if (w.width !== width) { w.width = width; w.height = Math.round((width * 9) / 16); } drawText(w, tx, opt.current.big); } }
        cost += (performance.now() - t0 - cost) * 0.1;
      }
      opt.current.each?.(v, n);
    };
    r = requestAnimationFrame(f); return () => { stop = true; cancelAnimationFrame(r); ro.disconnect(); io.disconnect(); opt.current.end?.(); };
  }, [now, view]);
  return { pic, txt };
}
const words = (tx: Txt[], w: number, font: number) => { let k = w + ':' + font; for (const t of tx) k += `|${t.s},${t.x.toFixed(2)},${t.y.toFixed(2)},${t.size},${t.c},${t.box}`; return k; };
