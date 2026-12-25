'use client';
import { useEffect, useRef, useState } from 'react';
import { qr } from './qr';
import type { View } from '../engine/view';
import type { Intent } from '../engine/types';
import { CFG } from '../engine/config';
import { Px, W, H } from '../art/px';
import { drawTV, present, claimsAt } from '../art/scenes';
import { hero } from '../art/heroes';
import { secs, left, steps, shown, tally } from '../art/timeline';
import { SCENES } from '../engine';
import { caption } from './caption';
import { tr, doorName, placeName, floorName, floorText, bossName, bossText, claimText, charName, LANGS, errorText } from '../i18n';
import { Hearts, Gold, Fuse, Sprite, useClock } from './bits';
import { sfx, setSound, soundOn, wakeSound, music, stopMusic } from './sound';

export function TV({ v, now, host, code, url, page, quiet }: { v: View; now: () => number; host?: (i: Intent) => Promise<string | null>; code?: string; url?: string; page?: boolean; quiet?: boolean }) {
  useClock(200);
  const cv = useRef<HTMLCanvasElement>(null), ref = useRef(v), [snd, setSnd] = useState(true), [err, setErr] = useState<string | null>(null); ref.current = v;
  const l = v.lang, t = tr(l), name = (id: string) => v.players.find(p => p.id === id)?.name ?? '', s = secs(v, now()), st = shown(v, now()), th = v.themes[v.floor];
  const act = async (i: Intent) => { const e = (await host?.(i)) ?? null; setErr(e); if (e) setTimeout(() => setErr(null), 2500); };
  useEffect(() => {
    const p = new Px(), tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H; let r = 0, lastT = 0, stop = false; const seen = new Set<string>();
    const f = (ms: number) => {
      if (stop) return; r = requestAnimationFrame(f); if (ms - lastT < 32) return; lastT = ms; const c = cv.current; if (!c || !c.offsetParent && getComputedStyle(c).position !== 'absolute') return;
      const w = Math.min(1920, Math.round(c.clientWidth * Math.min(2, devicePixelRatio))); if (!w) return; if (c.width !== w) { c.width = w; c.height = Math.round((w * 9) / 16); }
      const V = ref.current, n = now(), L = V.lang, { tx } = drawTV(p, V, n, ms / 1000, { door: (a, b, i) => doorName(L, a, b, i), path: i => tr(L)('path') + ' ' + i }); present(c, tmp, p, tx);
      if (host) music(V, n); const q = secs(V, n), k = `${V.phase}${V.floor}${V.stop}${V.boss?.round ?? ''}`; const once = (id: string, x: string) => { if (!seen.has(id)) { seen.add(id); if (seen.size > 1) sfx[x]?.(); } };
      if (!['opening', 'reveal'].includes(V.phase)) once(k, V.phase === 'bossIntro' ? 'roar' : 'phase'); else seen.add(k); for (const x of steps(V)) if (q >= x.at && q < x.at + 0.6) once(k + x.ev.k + x.i + (x.ev.who ?? x.ev.by ?? ''), x.ev.k); if (V.phase === 'tally') { const y = tally(V); y.list.forEach((x, i) => q >= x.at && once(k + 'w' + i, 'vote')); if (q >= y.end) once(k + 'end', 'verdict'); } if (V.phase === 'talk') claimsAt(V, q).forEach((_, i) => once(k + 'c' + i, 'pop')); const lf = left(V, n); if (V.deadline && lf < 4 && lf > 0 && ['vote', 'act', 'talk', 'bossPick'].includes(V.phase)) once(k + 'l' + Math.ceil(lf), 'low');
    };
    void document.fonts?.load('20px "Jersey 10"'); r = requestAnimationFrame(f); return () => { stop = true; cancelAnimationFrame(r); stopMusic(); };
  }, [now]); // eslint-disable-line
  useEffect(() => { setSnd(soundOn()); addEventListener('pointerdown', wakeSound); addEventListener('keydown', wakeSound); return () => { removeEventListener('pointerdown', wakeSound); removeEventListener('keydown', wakeSound); }; }, []);
  const lobby = v.phase === 'lobby', fin = v.phase === 'finale', title = v.phase === 'intro' || lobby || fin ? '' : v.phase === 'reveal' || v.phase === 'opening' ? '' : v.phase === 'bossIntro' || v.phase === 'bossReveal' ? bossName(l, v.boss!.kind) : v.phase === 'scores' ? t('scores') : t(('t_' + v.phase) as 't_vote');
  const cap = ['tally', 'opening', 'reveal', 'bossReveal'].includes(v.phase) ? caption(v, now()) : '', now1 = steps(v).filter(x => s >= x.at).pop()?.ev.k, big = now1 === 'room' || now1 === 'sprung';
  const lead = v.leader ? name(v.leader) : '', bub = v.phase === 'talk' ? claimsAt(v, s) : [];
  return <div className={'tv' + (page ? ' page' : '')} lang={l === 'pt' ? 'pt-PT' : l}>
    <canvas ref={cv} aria-label="Last Torch" role="img" />
    {!lobby && !fin && <div className="hud"><div><b>{th && floorName(l, th)}</b><div className="pips" aria-hidden>{Array.from({ length: CFG.stops }, (_, i) => <i key={i} className={i < v.stop || v.stop >= CFG.stops ? 'on' : i === v.stop && v.phase !== 'intro' && v.phase !== 'roles' ? 'on' : ''} />)}<i className={'bs' + (v.boss ? ' on' : '')} /></div></div>
      <div><h2>{title}</h2>{!SCENES.includes(v.phase) && <Fuse v={v} now={now} />}</div>
      {host && <div className="menu"><button className="b" onClick={() => { setSound(!soundOn()); setSnd(soundOn()); }} aria-pressed={snd}>{snd ? '♪ on' : '♪ off'}</button>{!quiet && <button className="b" onClick={() => act({ t: v.paused !== null ? 'resume' : 'pause' })}>{t(v.paused !== null ? 'resume' : 'pause')}</button>}<button className="b" onClick={() => act({ t: 'skip' })}>{t('skip')}</button>{page && <button className="b" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())}>{t('full')}</button>}</div>}</div>}
    {lobby && <><div className="lob">{url ? <div className="qr" dangerouslySetInnerHTML={{ __html: qr(url) }} /> : <span />}<div><h1>Last Torch</h1><p style={{ fontSize: '2.6cqw' }}>{url ? <>{t('goTo')} · {url.replace(/^https?:\/\//, '').replace(/\?.*/, '')}</> : t('tagline')}</p>{code && <div className="rc">{code}</div>}</div><div style={{ textAlign: 'right' }}><div style={{ fontSize: '4cqw' }}>{v.players.length}/8</div>{t('players')}</div></div>
      {host && <div className="lobctl"><span>{t('floors')}</span>{[1, 2, 3].map(n => <button key={n} className={'b' + (v.floors === n ? ' on' : '')} onClick={() => act({ t: 'floors', n })}>{n}</button>)}<span className="dim">{t('minutes', { n: Math.round(v.floors * (v.slow ? 13 : 8)) })}</span><span>{t('pace')}</span>{[false, true].map(x => <button key={String(x)} className={'b' + (v.slow === x ? ' on' : '')} onClick={() => act({ t: 'pace', slow: x })}>{t(x ? 'relaxed' : 'fast')}</button>)}<span className="sp" /><button className="b" aria-pressed={snd} onClick={() => { setSound(!soundOn()); setSnd(soundOn()); }}>{snd ? '♪ on' : '♪ off'}</button>{LANGS.map(x => <button key={x.id} className={'b' + (l === x.id ? ' on' : '')} onClick={() => act({ t: 'hostLang', lang: x.id })}>{x.id.toUpperCase()}</button>)}<button className="b" disabled={v.players.length >= 8} onClick={() => act({ t: 'addBot' })}>{t('addBot')}</button><button className="b go big" disabled={v.players.length < 4} onClick={() => act({ t: 'start' })}>{v.players.length < 4 ? t('needMore', { n: 4 - v.players.length }) : t('start')}</button></div>}
      <div className="strip" style={{ bottom: 'auto', top: '23cqw', background: 'none', flexWrap: 'wrap', justifyContent: 'flex-start', padding: '0 4cqw' }}>{v.players.map(p => <button key={p.id} className="card" title={host ? '×' : undefined} onClick={() => host && act({ t: 'kick', id: p.id })}>{p.char ? <Pic c={p.char} /> : <span style={{ gridRow: 'span 2', fontSize: '2cqw' }}>?</span>}<b>{p.name}</b><span className="dim" style={{ fontSize: '1.7cqw' }}>{p.char ? charName(l, p.char) : '…'}{p.bot ? ' · bot' : ''}</span></button>)}</div></>}
    {v.phase === 'intro' && <div className="center" style={{ paddingTop: '5cqw', alignItems: 'flex-start', paddingLeft: '3cqw', textAlign: 'left' }}><p>{t('floorN', { n: v.floor + 1 })}</p><h1 style={{ fontSize: '4.6cqw' }}>{floorName(l, th)}</h1><p>{floorText(l, th)}</p><p className="gold">{t('leader')}: {lead}</p></div>}
    {v.phase === 'roles' && <div className="center"><h1>Last Torch</h1><p>{t('tagline')}</p></div>}
    {(v.phase === 'clues' || v.phase === 'talk') && (v.phase === 'talk' || s > 4 || v.stop === 0) && <div className="cap" style={{ left: '50%', bottom: 'auto', top: '6.6cqw', background: 'none', fontSize: '2.3cqw' }}>{placeName(l, th, v.groups[0].loc)}</div>}
    {v.phase === 'fork' && <div className="fork">{(['A', 'B'] as const).map(x => { const calm = v.fork!.calm === x; return <div key={x} className={calm ? 'calm' : 'rich'}><b>{x}: {placeName(l, th, x.toLowerCase() + '1')}</b><span>{t(calm ? 'calm' : 'rich')}</span><small>{t(calm ? 'calmT' : 'richT')}</small></div>; })}</div>}
    {v.phase === 'clues' && v.fork?.tally && s < 4 && <div className="cap" style={{ left: '50%' }}>{t('pathWon', { p: placeName(l, th, v.groups[0].loc), a: Math.max(...v.fork.tally), b: Math.min(...v.fork.tally) })}</div>}
    {v.phase === 'tie' && <div className="cap" style={{ left: '50%' }}>{t('tieWait', { p: lead })}</div>}
    {v.phase === 'bossIntro' && <div className="center" style={{ paddingTop: '10cqw', width: '56%' }}><h1 style={{ fontSize: '4.6cqw' }}>{bossName(l, v.boss!.kind)}</h1><p>{bossText(l, v.boss!.kind)}</p>{v.boss!.extra > 0 && <p style={{ color: '#ff8a5c' }}>{t('dragonStronger', { n: v.boss!.extra })}</p>}</div>}
    {v.phase === 'bossPick' && <div className="cap" style={{ left: '30%', bottom: 'auto', top: '9cqw', background: 'none' }}>{t('bossAsk', { n: v.boss!.round, m: CFG.boss.rounds }).split('.')[0]}</div>}
    {(v.phase === 'camp' || v.phase === 'spoils') && <div className="center"><p>{t('leaderPicks', { p: lead })}</p></div>}
    {v.phase === 'monster' && v.groups.map(g => g.room === 'monster' && <div key={g.id} className="cap" style={{ left: '50%' }}>{t(g.need < 2 ? 'fightNone' : 'fightNeed', { n: g.need })}</div>)}
    {bub.length > 0 && v.groups.map(g => <div key={g.id} className="bubbles" style={{ left: '50%', top: '9.4cqw' }}>{bub.filter(c => g.players.includes(c.who)).slice(-3).map((c, k) => <div key={c.who + c.kind + k} className="bub"><b>{name(c.who)}</b>: {claimText(l, c)}</div>)}</div>)}
    {cap && (big ? <div className={'roomt r-' + (now1 === 'sprung' ? 'trap' : v.groups[0].room)} key={now1}>{cap}</div> : <div className="cap" style={v.phase === 'tally' || v.phase === 'opening' ? { left: '50%', bottom: 'auto', top: '6.6cqw' } : { left: v.phase === 'bossReveal' ? '27%' : '50%' }}>{cap}</div>)}
    {v.phase === 'scores' && <div className="center" style={{ paddingTop: '8.5cqw', gap: '.7cqw' }}>{v.wiped && <p style={{ color: '#ff8a5c' }}>{t('wiped')}</p>}<div className="table">{[...v.players].sort((a, b) => b.glory! - a.glory!).map((p, i) => <div key={p.id} className="tr"><span className="dim">{i + 1}</span><Pic c={p.char!} /><span>{p.name}</span><span className="gold">+{p.gain}</span><b className="v">{p.glory}</b></div>)}</div><p className="dim" style={{ fontSize: '2.1cqw' }}>{t('nextLeader')}</p></div>}
    {fin && <div className="center" style={{ paddingTop: '2.4cqw', gap: '.6cqw' }}><h1 style={{ fontSize: '4.4cqw' }}>{s < 7 ? t(v.dragonDead ? 'dragonDead' : 'dragonWins') : t('wins', { p: name(v.order![0]) })}</h1>{s > 2.5 && <p style={{ color: '#ff9a8a' }}>{(() => { const q = v.players.filter(p => p.loyalty === 'servant').map(p => p.name); return t(q.length > 1 ? 'servantsWere' : 'servantWas', { p: q.join(', ') }); })()}</p>}{s > 5 && <div className="table">{v.order!.map(id => v.players.find(p => p.id === id)!).map((p, i) => <div key={p.id} className={'tr' + (p.loyalty === 'servant' ? ' sv' : '')} style={{ visibility: s > 5 + (v.players.length - i) * 0.35 ? 'visible' : 'hidden' }}><span className="dim">{i + 1}</span><Pic c={p.char!} /><span>{p.name} <small className="dim">{t(p.loyalty === 'servant' ? 'servant' : 'hero')}</small></span><span className="gold">{p.glory}{p.hidden ? ` + ${p.hidden}` : ''}</span><b className="v">{p.glory! + p.hidden!}</b></div>)}</div>}{host && s > 8 && <button className="b go big" onClick={() => act({ t: 'again' })}>{t('again')}</button>}</div>}
    {!lobby && !fin && v.phase !== 'scores' && <div className="strip">{v.players.map(p => <button key={p.id} className={'card' + (st[p.id].alive ? '' : ' dead') + (p.done && ['vote', 'act', 'talk', 'clues', 'fork', 'bossPick', 'bank', 'roles', 'monster'].includes(v.phase) ? ' done' : '')} title={host ? t('botTakes') : undefined} onClick={() => host && !p.bot && act({ t: 'toBot', id: p.id })}><Pic c={p.char!} /><b>{p.id === v.leader ? '♛ ' : ''}{p.name}{p.away ? ' (bot)' : ''}</b><span className="stat" style={{ gap: '.5cqw' }}><Hearts n={st[p.id].hearts} k={1} /><Gold n={st[p.id].gold} k={1} /></span></button>)}</div>}
    {v.paused !== null && <div className="pz">{t('paused')}</div>}
    {err && <div className="cap" style={{ left: '50%', background: '#e8443f' }} role="alert">{errorText(l, err)}</div>}
  </div>;
}
const Pic = ({ c }: { c: Parameters<typeof hero>[0] }) => <Sprite px={hero(c, 0)} k={1} />;
