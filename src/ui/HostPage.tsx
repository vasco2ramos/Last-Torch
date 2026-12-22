'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { call, saved, useGame, type Seat } from '../net/useGame';
import { TV } from './TV';
import { tr, guessLang } from '../i18n';
import type { Lang } from '../engine/types';
export function HostPage() {
  const [seat, setSeat] = useState<Seat | null>(null), [fail, setFail] = useState(false), [l, setL] = useState<Lang>('en'), once = useRef(false);
  const make = useCallback(async () => { const r = await call({ op: 'create', lang: guessLang() }); if (r.code && r.token) { const s = { code: r.code, token: r.token }; saved.set('host', s); setSeat(s); setFail(false); } else setFail(true); }, []);
  useEffect(() => { if (once.current) return; once.current = true; setL(guessLang()); const s = saved.get('host'); if (s) setSeat(s); else void make(); }, [make]);
  const { view, send, now, offline } = useGame(seat, true, () => { saved.set('host', null); setSeat(null); void make(); });
  useWake(); const t = tr(view?.lang ?? l);
  if (!view || !seat) return <div className="home"><div className="in"><h1>Last Torch</h1><p>{t(fail ? 'e_net' : 'connecting')}</p>{fail && <button className="b go" onClick={make}>↻</button>}</div></div>;
  return <><TV v={view} now={now} host={send} code={seat.code} url={`${location.origin}/play?c=${seat.code}`} page />{offline && <div className="toast" style={{ position: 'fixed', left: 12, bottom: 12 }}>{t('e_net')}</div>}</>;
}
export function useWake() { useEffect(() => { let w: { release(): Promise<void> } | null = null; const f = async () => { try { if (!document.hidden) w = await navigator.wakeLock?.request('screen'); } catch { /* not allowed */ } }; void f(); document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); void w?.release(); }; }, []); }
