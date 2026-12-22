'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { RealtimeClient } from '@supabase/realtime-js';
import { SUPABASE_URL, SUPABASE_KEY, FUNCTION_URL } from './config';
import type { View } from '../engine/view';
import type { Intent, Lang } from '../engine/types';

export type Seat = { code: string; token: string };
type Res = { view?: View; error?: string; code?: string; token?: string };
export async function call(body: { op: 'create' | 'join' | 'sync' | 'do'; code?: string; token?: string; name?: string; lang?: Lang; intent?: Intent }): Promise<Res> {
  try { const r = await fetch(FUNCTION_URL, { method: 'POST', headers: { 'content-type': 'application/json', apikey: SUPABASE_KEY }, body: JSON.stringify(body) }); return await r.json(); } catch { return { error: 'net' }; }
}
export const saved = {
  get(k: string): Seat | null { try { return JSON.parse(localStorage.getItem('lt-' + k) ?? 'null'); } catch { return null; } },
  set(k: string, s: Seat | null) { try { if (s) localStorage.setItem('lt-' + k, JSON.stringify(s)); else localStorage.removeItem('lt-' + k); } catch { /* private mode */ } },
};
// Keeps one device's private view fresh: a broadcast says "something changed", then the device asks for its own view.
export function useGame(seat: Seat | null, host: boolean, onGone: () => void) {
  const [view, setView] = useState<View | null>(null), [offline, setOffline] = useState(false), off = useRef(0), ver = useRef(0), gone = useRef(onGone), busy = useRef(false), again = useRef(false); gone.current = onGone;
  const take = useCallback((r: Res, t0: number) => {
    setOffline(r.error === 'net'); if (r.error === 'gone' || r.error === 'noRoom') { gone.current(); return; }
    if (r.view && r.view.v >= ver.current) { ver.current = r.view.v; const o = r.view.now - (t0 + Date.now()) / 2; off.current = off.current && Math.abs(o - off.current) < 1500 ? off.current * 0.8 + o * 0.2 : o; setView(r.view); }
  }, []);
  const sync = useCallback(async () => { if (!seat) return; if (busy.current) { again.current = true; return; } busy.current = true; const t0 = Date.now(); take(await call({ op: 'sync', ...seat }), t0); busy.current = false; if (again.current) { again.current = false; void sync(); } }, [seat, take]);
  const send = useCallback(async (intent: Intent) => { if (!seat) return 'net'; const t0 = Date.now(), r = await call({ op: 'do', ...seat, intent }); take(r, t0); return r.error ?? null; }, [seat, take]);
  const now = useCallback(() => Date.now() + off.current, []);
  useEffect(() => {
    if (!seat) return; ver.current = 0; void sync(); const rt = new RealtimeClient(SUPABASE_URL.replace(/^http/, 'ws') + '/realtime/v1', { params: { apikey: SUPABASE_KEY } });
    const ch = rt.channel('room:' + seat.code).on('broadcast', { event: 'v' }, (m: { payload?: { v?: number } }) => { if ((m.payload?.v ?? 0) > ver.current) void sync(); }); ch.subscribe();
    const poll = setInterval(() => { if (!document.hidden) void sync(); }, 4000), vis = () => { if (!document.hidden) void sync(); }; document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(poll); document.removeEventListener('visibilitychange', vis); void ch.unsubscribe(); rt.disconnect(); };
  }, [seat, sync]);
  // When a phase runs out, the TV asks the server to move on. Phones back it up a moment later.
  useEffect(() => { if (!view?.deadline || view.paused !== null) return; const i = setTimeout(sync, Math.max(0, view.deadline - now()) + (host ? 60 : 900 + Math.random() * 600)); return () => clearTimeout(i); }, [view, host, now, sync]);
  return { view, send, now, offline };
}
