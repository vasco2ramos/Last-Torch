'use client';
import { useRef } from 'react';
import type { View } from '../engine/view';
import { SCENES } from '../engine/pace';
import { caption } from './caption';
import { useClock } from './bits';
import { useStage } from './stage';
// The big screen's scene, on a phone.
export function Scene({ v, now }: { v: View; now: () => number }) {
  useClock(SCENES.includes(v.phase) ? 200 : 0); const ref = useRef(v); ref.current = v; const { pic, txt } = useStage(ref, now, { gap: 48, big: 1.3, max: 960 });
  const say = ['tally', 'opening', 'reveal', 'bossReveal'].includes(v.phase);
  return <div className="scene"><div className="stage" aria-hidden><canvas ref={pic} /><canvas ref={txt} /></div>{say && <div className="say" aria-live="polite">{caption(v, now())}</div>}</div>;
}
