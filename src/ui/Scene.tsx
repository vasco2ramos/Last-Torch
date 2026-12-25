'use client';
import { useEffect, useRef } from 'react';
import type { View } from '../engine/view';
import { Px, W, H } from '../art/px';
import { drawTV, present } from '../art/scenes';
import { tr, doorName } from '../i18n';
import { caption } from './caption';
import { useClock } from './bits';
// The big screen's scene, on a phone.
export function Scene({ v, now }: { v: View; now: () => number }) {
  useClock(200); const cv = useRef<HTMLCanvasElement>(null), ref = useRef(v); ref.current = v;
  useEffect(() => { const p = new Px(), tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; let r = 0, l = 0; const f = (ms: number) => { r = requestAnimationFrame(f); if (ms - l < 48) return; l = ms; const c = cv.current; if (!c) return; const px = Math.min(960, Math.round(c.clientWidth * Math.min(2, devicePixelRatio))); if (!px) return; if (c.width !== px) { c.width = px; c.height = Math.round((px * 9) / 16); } const V = ref.current, { tx } = drawTV(p, V, now(), ms / 1000, { door: (a, b, i) => doorName(V.lang, a, b, i), path: i => tr(V.lang)('path') + ' ' + i }); present(c, tmp, p, tx, 1.3); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [now]);
  const say = ['tally', 'opening', 'reveal', 'bossReveal'].includes(v.phase);
  return <div className="scene"><canvas ref={cv} aria-hidden />{say && <div className="say" aria-live="polite">{caption(v, now())}</div>}</div>;
}
