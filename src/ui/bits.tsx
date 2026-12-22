'use client';
import { useEffect, useRef, useState } from 'react';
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
export function useClock(ms: number) { const [, set] = useState(0); useEffect(() => { const i = setInterval(() => set(x => x + 1), ms); return () => clearInterval(i); }, [ms]); }
export function Fuse({ v, now }: { v: View; now: () => number }) {
  useClock(200); const total = (v.deadline - v.start) / 1000, l = left(v, now()); if (!v.deadline) return null;
  return <div className={'fuse' + (l < 5 ? ' low' : '')} role="timer" aria-label={`${Math.ceil(l)}s`}><i style={{ width: `${Math.min(100, (100 * l) / Math.max(1, total))}%`, transition: 'width .2s linear' }} /></div>;
}
export const useT = (l: Lang) => tr(l);
