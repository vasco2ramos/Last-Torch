'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { createGame, addPlayer, viewFor, CHARS, type Lang } from '../engine';
import { Px, W, H } from '../art/px';
import { drawTV, present } from '../art/scenes';
import { tr, guessLang, LANGS } from '../i18n';
import { saved } from '../net/useGame';
export function Backdrop() {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const s = createGame(7); CHARS.forEach((c, i) => { addPlayer(s, 'p' + i, 'x' + i, 'en'); s.players[i].char = c; }); const v = viewFor(s, 'host', 0), p = new Px(), tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; let r = 0, l = 0;
    const f = (ms: number) => { r = requestAnimationFrame(f); if (ms - l < 50) return; l = ms; const c = cv.current; if (!c) return; if (c.width !== 960) { c.width = 960; c.height = 540; } drawTV(p, v, 0, ms / 1000, { door: () => '', path: () => '' }); present(c, tmp, p, []); };
    r = requestAnimationFrame(f); return () => cancelAnimationFrame(r);
  }, []);
  return <canvas ref={cv} aria-hidden />;
}
export function Home() {
  const [l, set] = useState<Lang>('en'); useEffect(() => set(guessLang()), []); const t = tr(l);
  return <div className="home"><Backdrop /><div className="in"><h1>Last Torch</h1><p>{t('tagline')}</p><Link className="b go" href="/play">{t('joinGame')}</Link><Link className="b" href="/host" onClick={() => saved.set('host', null)}>{t('hostGame')}<br /><span className="dim small">{t('hostHint')}</span></Link><Link className="b ghosty" href="/lab">{t('tryLab')}</Link><div className="row">{LANGS.map(x => <button key={x.id} className={'b sm' + (l === x.id ? ' on' : '')} onClick={() => set(x.id)}>{x.label}</button>)}</div></div></div>;
}
