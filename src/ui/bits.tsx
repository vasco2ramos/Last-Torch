'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Px } from '../art/px';
import { hero, heartSprite, heartEmpty, coinSprite, crownSprite, shieldIcon, swordIcon, HW, HH } from '../art/heroes';
import type { Char, Lang } from '../engine/types';
import { CFG } from '../engine/config';
import { tr } from '../i18n';
import type { View } from '../engine/view';
import { left } from '../art/timeline';

export function Sprite({ px, k = 2, title }: { px: Px; k?: number; title?: string }) {
  const r = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = r.current!; c.width = px.w; c.height = px.h; c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(px.d.buffer as ArrayBuffer), px.w, px.h), 0, 0); }, [px]);
  return <canvas ref={r} style={{ width: px.w * k, height: px.h * k }} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} />;
}
export function HeroPic({ c, k = 2, live = true }: { c: Char; k?: number; live?: boolean }) {
  const [f, set] = useState(0); useEffect(() => { const i = setInterval(() => set(x => x + 1), 480); return () => clearInterval(i); }, []);
  return <span style={{ opacity: live ? 1 : 0.55, display: 'block', width: HW * k, height: HH * k }}><Sprite px={hero(c, f)} k={k} /></span>;
}
export const Icon = { heart: heartSprite, empty: heartEmpty, coin: coinSprite, crown: crownSprite, shield: shieldIcon, sword: swordIcon };
export const Hearts = ({ n, k = 2 }: { n: number; k?: number }) => <span className="stat" role="img" aria-label={`${n}/${CFG.hearts.max} hearts`}>{Array.from({ length: Math.max(3, n) }, (_, i) => <Sprite key={i} px={i < n ? heartSprite : heartEmpty} k={k} />)}</span>;
export const Gold = ({ n, k = 2 }: { n: number; k?: number }) => <span className="stat gold"><Sprite px={coinSprite} k={k} />{n}</span>;
// 0 stops the clock.
export function useClock(ms: number) { const [, set] = useState(0); useEffect(() => { if (!ms) return; const i = setInterval(() => set(x => x + 1), ms); return () => clearInterval(i); }, [ms]); }
// The burn itself is a CSS animation the browser runs on its own. React only updates the label once a second.
export function Fuse({ v, now }: { v: View; now: () => number }) {
  useClock(v.deadline && v.paused === null ? 1000 : 0); const total = Math.max(1, v.deadline - v.start), l = left(v, now()), key = `${v.start}-${v.deadline}-${v.paused}`, at = useRef({ key: '', d: 0 }); if (!v.deadline) return null;
  if (at.current.key !== key) at.current = { key, d: Math.min(total, l * 1000) };
  const css = { animationDuration: total + 'ms', animationDelay: at.current.d - total + 'ms', animationPlayState: v.paused !== null ? 'paused' : 'running' };
  return <div key={key} className={'fuse' + (l < 5 ? ' low' : '')} role="timer" aria-label={`${Math.ceil(l)}s`}><i style={css} /><b style={css} /></div>;
}
// Keeps a component defined inside another one the same component between renders, so its buttons aren't rebuilt under a finger.
export function useStable<P>(f: (p: P) => ReactNode) { const r = useRef(f); r.current = f; return useRef((p: P) => r.current(p)).current; }
export const useT = (l: Lang) => tr(l);
