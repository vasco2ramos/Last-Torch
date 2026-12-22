'use client';
import { useEffect, useState } from 'react';
import { call, saved, useGame, type Seat } from '../net/useGame';
import { Phone } from './Phone';
import { Backdrop } from './Home';
import { useWake } from './HostPage';
import { tr, guessLang, errorText, LANGS } from '../i18n';
import type { Lang } from '../engine/types';
export function PlayPage() {
  const [seat, setSeat] = useState<Seat | null>(null), [l, setL] = useState<Lang>('en'), [code, setCode] = useState(''), [name, setName] = useState(''), [err, setErr] = useState<string | null>(null), [wait, setWait] = useState(false);
  useEffect(() => { setL(guessLang()); const c = (new URLSearchParams(location.search).get('c') ?? '').toUpperCase().slice(0, 4), s = c ? saved.get(c) : saved.get('last'); setCode(c || s?.code || ''); if (s) setSeat(s); try { setName(localStorage.getItem('lt-name') ?? ''); } catch { /* private mode */ } }, []);
  const { view, send, now, offline } = useGame(seat, false, () => { if (seat) { saved.set(seat.code, null); saved.set('last', null); } setSeat(null); }); useWake(); const t = tr(view?.lang ?? l);
  const join = async (e: React.FormEvent) => { e.preventDefault(); if (wait) return; setWait(true); const r = await call({ op: 'join', code, name, lang: l }); setWait(false); if (r.token) { const s = { code: code.toUpperCase(), token: r.token }; saved.set(s.code, s); saved.set('last', s); try { localStorage.setItem('lt-name', name); } catch { /* private mode */ } history.replaceState(null, '', '?c=' + s.code); setErr(null); setSeat(s); } else setErr(r.error ?? 'net'); };
  if (seat && view?.me) return <><Phone v={view} send={send} now={now} page />{offline && <div className="toast" style={{ position: 'fixed', left: 0, right: 0, bottom: 0 }}>{t('e_net')}</div>}</>;
  return <div className="home"><Backdrop /><form className="in" onSubmit={join}><h1>Last Torch</h1>{seat ? <p>{t('connecting')}</p> : <>
    <label>{t('code')}<input className="t code" value={code} onChange={e => setCode(e.target.value.replace(/[^a-z]/gi, '').slice(0, 4).toUpperCase())} autoComplete="off" autoCapitalize="characters" spellCheck={false} required minLength={4} /></label>
    <label>{t('name')}<input className="t" value={name} onChange={e => setName(e.target.value)} maxLength={12} autoComplete="given-name" required /></label>
    {err && <p role="alert" style={{ color: '#ff9a8a' }}>{errorText(l, err)}</p>}<button className="b go" disabled={wait}>{t(wait ? 'connecting' : 'join')}</button>
    <div className="row">{LANGS.map(x => <button type="button" key={x.id} className={'b sm' + (l === x.id ? ' on' : '')} onClick={() => setL(x.id)}>{x.label}</button>)}</div></>}</form></div>;
}
