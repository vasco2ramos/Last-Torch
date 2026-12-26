'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createGame, addPlayer, play, tick, viewFor, Rule, ROOMS, type State, type Intent, type Lang, type Room } from '../engine';
import { TV } from './TV';
import { Phone } from './Phone';
import { LANGS, guessLang, roomName } from '../i18n';

// A whole game in one page, no server. The same rules engine as the online game.
type Seat = 'me' | 'bot';
const JUMPS: [string, (s: State) => boolean][] = [
  ...[0, 1, 2].flatMap(f => [
    [`F${f + 1} stop 1`, s => s.floor === f && s.stop === 0 && s.phase === 'clues'], [`F${f + 1} fork`, s => s.floor === f && s.phase === 'fork'], [`F${f + 1} crossroads`, s => s.floor === f && s.stop === 3 && s.phase === 'clues'],
    [`F${f + 1} camp`, s => s.floor === f && s.phase === 'camp'], [`F${f + 1} boss`, s => s.floor === f && s.phase === 'bossIntro'], [`F${f + 1} spoils`, s => s.floor === f && s.phase === 'spoils'],
  ] as [string, (s: State) => boolean][]),
  ['First shop', s => s.phase === 'shop' && s.floor === 0 && s.stop === 0], ['Shop before the boss', s => s.phase === 'shop' && s.stop > 0], ['Next vote count', s => s.phase === 'tally'], ['Next door opening', s => s.phase === 'opening'], ['Next monster fight', s => s.phase === 'monster'], ['Finale', s => s.phase === 'finale'],
];
export function Lab() {
  const [lang, setLang] = useState<Lang>('en'), [n, setN] = useState(5), [fl, setFl] = useState(2), [seats, setSeats] = useState<Seat>('bot'), [speed, setSpeed] = useState(1), [who, setWho] = useState('p1'), [peek, setPeek] = useState(false), [force, setForce] = useState<Room | ''>(''), [note, setNote] = useState(''), [, bump] = useState(0);
  const s = useRef<State | null>(null), now = useCallback(() => Date.now(), []);
  const boot = useCallback((L: Lang, count: number, floors: number, sp: number, solo: Seat) => {
    const g = createGame((Date.now() ^ (Math.random() * 1e9)) | 0, L); g.speed = sp; const old = s.current?.players.find(p => p.id === 'p1')?.name, you = old && !['You', 'Tu', 'Tú'].includes(old) ? old : { en: 'You', pt: 'Tu', es: 'Tú', it: 'Tu' }[L];
    if (solo === 'bot') { addPlayer(g, 'p1', you, L); for (let i = 1; i < count; i++) play(g, 'host', { t: 'addBot' }, now()); } else for (let i = 1; i <= count; i++) addPlayer(g, 'p' + i, i === 1 ? you : 'P' + i, L);
    play(g, 'host', { t: 'floors', n: floors }, now()); s.current = g; setWho('p1'); bump(x => x + 1);
  }, [now]);
  useEffect(() => { const L = guessLang(); setLang(L); boot(L, 5, 2, 1, 'bot'); }, [boot]);
  useEffect(() => { const i = setInterval(() => { if (s.current && tick(s.current, now())) bump(x => x + 1); }, 100); return () => clearInterval(i); }, [now]);
  const send = useCallback((id: string) => async (i: Intent) => { try { play(s.current!, id, i, now()); bump(x => x + 1); return null; } catch (e) { if (e instanceof Rule) return e.message; throw e; } }, [now]);
  const jump = (k: number) => {
    const g = s.current!; if (g.phase === 'lobby') play(g, 'host', { t: 'start' }, now()); const c: State = structuredClone(g), hum = c.players.filter(p => !p.bot && !p.away).map(p => p.id); c.players.forEach(p => { if (hum.includes(p.id)) p.away = true; }); c.pausedLeft = null; let ok = false;
    for (let i = 0; i < 400 && c.phase !== 'lobby'; i++) { play(c, 'host', { t: 'skip' }, now()); if (JUMPS[k][1](c)) { ok = true; break; } if (c.phase === 'finale') break; }
    if (!ok) { setNote('That moment isn’t ahead in this game. Start a new one or pick more floors.'); return; }
    setNote(''); c.players.forEach(p => { if (hum.includes(p.id)) p.away = false; }); for (const id of hum) { c.groups.forEach(q => { delete q.fights[id]; if (c.phase === 'vote') delete q.votes[id]; delete q.powers[id]; }); if (c.boss) delete c.boss.choice[id]; delete c.act[id]; delete c.bank[id]; delete c.buy[id]; if (c.phase === 'fork') delete c.pathVotes[id]; if (c.leader === id) { c.vanguardPick = null; c.campPick = null; c.split = null; } } const len = c.deadline - c.start; c.start = now(); if (c.deadline) c.deadline = now() + len; s.current = c; bump(x => x + 1);
  };
  const g = s.current, V = g?.v, views = useMemo(() => (g ? { tv: viewFor(g, 'host', now()), ph: g.players.some(p => p.id === who) ? viewFor(g, who, now()) : null } : null), [g, V, who, now]); // eslint-disable-line
  if (!g || !views) return null;
  return <div className="lab">
    <div className="row"><h1 className="gold" style={{ fontSize: 26 }}>Last Torch</h1><span className="dim small">Test lab. Everything runs on this page.</span><span className="sp" />{LANGS.map(x => <button key={x.id} className={'b sm' + (lang === x.id ? ' on' : '')} onClick={() => { setLang(x.id); play(g, 'host', { t: 'hostLang', lang: x.id }, now()); g.players.forEach(p => (p.lang = x.id)); bump(k => k + 1); }}>{x.id.toUpperCase()}</button>)}</div>
    <div className="grid">
      <div className="col"><TV v={views.tv} now={now} host={send('host')} quiet />
        <div className="panel col ctl"><div className="row">
          <label>Players <select value={n} onChange={e => setN(+e.target.value)}>{[4, 5, 6, 7, 8].map(x => <option key={x}>{x}</option>)}</select></label><label>Floors <select value={fl} onChange={e => setFl(+e.target.value)}>{[1, 2, 3].map(x => <option key={x}>{x}</option>)}</select></label>
          <label>Others are <select value={seats} onChange={e => setSeats(e.target.value as Seat)}><option value="bot">bots</option><option value="me">me, on every phone</option></select></label>
          <button className="b sm go" onClick={() => { boot(lang, n, fl, speed, seats); setNote(''); }}>New game</button></div>
          <div className="row"><label>Jump to <select value="" onChange={e => { if (e.target.value !== '') jump(+e.target.value); }}><option value="">pick a moment</option>{JUMPS.map(([l], i) => (+(l[1]) > g.floors && l[0] === 'F' && l[1] < '9' && !isNaN(+l[1]) ? null : <option key={l} value={i}>{l}</option>))}</select></label>
            <label>Next doors <select value={force} onChange={e => { const f = e.target.value as Room | ''; setForce(f); g.force = f || null; }}><option value="">random</option>{ROOMS.map(r => <option key={r} value={r}>{roomName('en', r)}</option>)}</select></label>
            <label>Timers <select value={speed} onChange={e => { const x = +e.target.value; setSpeed(x); g.speed = x; }}><option value={0.4}>fast</option><option value={1}>normal</option><option value={4}>slow</option></select></label>
            <button className="b sm" onClick={() => send('host')({ t: g.pausedLeft !== null ? 'resume' : 'pause' })}>{g.pausedLeft !== null ? 'Resume' : 'Pause'}</button><button className="b sm" onClick={() => send('host')({ t: 'skip' })}>Skip phase</button><label><input type="checkbox" checked={peek} onChange={e => setPeek(e.target.checked)} /> Show secrets</label></div>{note && <p className="gold small">{note}</p>}</div></div>
      <div className="col"><div className="tabs">{g.players.map(p => <button key={p.id} className={'b' + (who === p.id ? ' on' : '')} onClick={() => setWho(p.id)}>{p.name}</button>)}</div><div className="fr">{views.ph && <Phone key={who} v={views.ph} send={send(who)} now={now} peek={peek} />}</div></div>
    </div></div>;
}
