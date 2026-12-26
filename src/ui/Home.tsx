'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { createGame, addPlayer, viewFor, CHARS, type Lang } from '../engine';
import { useStage } from './stage';
import { tr, guessLang, LANGS } from '../i18n';
import { saved } from '../net/useGame';
const camp = () => { const s = createGame(7); CHARS.forEach((c, i) => { addPlayer(s, 'p' + i, 'x' + i, 'en'); s.players[i].char = c; }); return viewFor(s, 'host', 0); };
const zero = () => 0;
export function Backdrop() {
  const [v] = useState(camp), ref = useRef(v), { pic, txt } = useStage(ref, zero, { gap: 50, max: 960, words: false });
  return <><canvas ref={pic} aria-hidden /><canvas ref={txt} hidden /></>;
}
export function Home() {
  const [l, set] = useState<Lang>('en'); useEffect(() => set(guessLang()), []); const t = tr(l);
  return <div className="home"><Backdrop /><div className="in"><h1>Last Torch</h1><p>{t('tagline')}</p><Link className="b go" href="/play">{t('joinGame')}</Link><Link className="b" href="/host" onClick={() => saved.set('host', null)}>{t('hostGame')}<br /><span className="dim small">{t('hostHint')}</span></Link><Link className="b ghosty" href="/lab">{t('tryLab')}</Link><div className="row">{LANGS.map(x => <button key={x.id} className={'b sm' + (l === x.id ? ' on' : '')} onClick={() => set(x.id)}>{x.label}</button>)}</div></div></div>;
}
