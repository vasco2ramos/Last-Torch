'use client';
import { useEffect, useMemo, useRef } from 'react';
import type { View } from '../engine/view';
import { Px, W, H } from '../art/px';
import { drawTV, present } from '../art/scenes';
import { secs, timeline } from '../art/timeline';
import { tr, doorName, evText } from '../i18n';
import { useClock } from './bits';
// The big screen's scene on a phone, showing only the path this player is on.
export function Scene({ v, now, mine }: { v: View; now: () => number; mine: string }) {
  useClock(200); const cv = useRef<HTMLCanvasElement>(null), g = v.groups.find(x => x.players.includes(mine)), w = useMemo(() => (g && v.split ? { ...v, groups: [g], split: false } : v), [v, g]), ref = useRef(w); ref.current = w;
  useEffect(() => { const p = new Px(), tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; let r = 0, l = 0; const f = (ms: number) => { r = requestAnimationFrame(f); if (ms - l < 48) return; l = ms; const c = cv.current; if (!c) return; const px = Math.min(960, Math.round(c.clientWidth * Math.min(2, devicePixelRatio))); if (!px) return; if (c.width !== px) { c.width = px; c.height = Math.round((px * 9) / 16); } const V = ref.current, { tx } = drawTV(p, V, now(), ms / 1000, { door: (a, b, i) => doorName(V.lang, a, b, i), path: i => tr(V.lang)('path') + ' ' + i }); present(c, tmp, p, tx, 1.3); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [now]);
  const s = secs(w, now()), ev = v.phase === 'reveal' && g ? timeline(g.ev, 11.6) : v.phase === 'bossReveal' ? timeline(v.boss!.ev, 8.6) : null, e = ev?.filter(x => s >= x.at).pop();
  return <div className="scene"><canvas ref={cv} aria-hidden />{ev && <div className="say" aria-live="polite">{e && evText(v.lang, e.ev, id => v.players.find(p => p.id === id)?.name ?? '')}</div>}</div>;
}
