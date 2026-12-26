'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeClient } from '@supabase/realtime-js';
import { guess } from './guess';
import { SUPABASE_URL, SUPABASE_KEY, FUNCTION_URL } from './config';
import type { View } from '../engine/view';
import type { Intent, Lang } from '../engine/types';

export type Seat = { code: string; token: string };
type Res = { same?: boolean; now?: number; view?: View; error?: string; code?: string; token?: string };
export async function call(body: { op: 'create' | 'join' | 'sync' | 'do'; code?: string; token?: string; name?: string; lang?: Lang; intent?: Intent; v?: number }): Promise<Res> {
  try { const r = await fetch(FUNCTION_URL, { method: 'POST', headers: { 'content-type': 'application/json', apikey: SUPABASE_KEY }, body: JSON.stringify(body) }); return await r.json(); } catch { return { error: 'net' }; }
}
export const saved = {
  get(k: string): Seat | null { try { return JSON.parse(localStorage.getItem('lt-' + k) ?? 'null'); } catch { return null; } },
  set(k: string, s: Seat | null) { try { if (s) localStorage.setItem('lt-' + k, JSON.stringify(s)); else localStorage.removeItem('lt-' + k); } catch { /* private mode */ } },
};
// Keeps one device's private view fresh: a broadcast says "something changed", then the device asks for its own view.
export function useGame(seat: Seat | null, host: boolean, onGone: () => void) {
  const [view, setView] = useState<View | null>(null), [offline, setOffline] = useState(false), off = useRef(0), ver = useRef(0), gone = useRef(onGone), busy = useRef(false), again = useRef(false); gone.current = onGone;
  const [asked, rearm] = useState(0), real = useRef<View | null>(null), doing = useRef(0), heard = useRef(0), live = useRef(false);
  const take = useCallback((r: Res, t0: number) => {
    setOffline(r.error === 'net'); if (r.error === 'gone' || r.error === 'noRoom') { gone.current(); return; }
    const at = r.view?.now ?? r.now; if (at) { const o = at - (t0 + Date.now()) / 2; off.current = off.current && Math.abs(o - off.current) < 1500 ? off.current * 0.8 + o * 0.2 : o; }
    if (r.same) rearm(x => x + 1); // The deadline may have been a moment away. Ask again.
    if (r.view && r.view.v >= ver.current) { ver.current = r.view.v; real.current = r.view; setView(r.view); }
  }, []);
  // One sync at a time. It sends the version on screen, so an answer with nothing new is tiny.
  const sync = useCallback(async () => { if (!seat) return; if (busy.current) { again.current = true; return; } busy.current = true; const t0 = Date.now(); take(await call({ op: 'sync', ...seat, v: ver.current }), t0); busy.current = false; if (again.current) { again.current = false; void sync(); } }, [seat, take]);
  // A tap shows at once. The server's answer replaces the guess, or undoes it.
  const send = useCallback(async (intent: Intent) => {
    if (!seat) return 'net'; const t0 = Date.now(); doing.current++; if (real.current) setView(v => v && guess(v, intent));
    const r = await call({ op: 'do', ...seat, intent }); doing.current--; take(r, t0); if (!r.view && real.current) setView(real.current); if (!doing.current && heard.current > ver.current) void sync(); return r.error ?? null;
  }, [seat, take, sync]);
  const now = useCallback(() => Date.now() + off.current, []);
  useEffect(() => {
    if (!seat) return; ver.current = 0; heard.current = 0; void sync(); let rt: RealtimeClient | null = null, dead = false, last = Date.now();
    void import('@supabase/realtime-js').then(({ RealtimeClient }) => {
      if (dead) return; rt = new RealtimeClient(SUPABASE_URL.replace(/^http/, 'ws') + '/realtime/v1', { params: { apikey: SUPABASE_KEY } });
      // While this device's own tap is on its way, the answer to it will be newer than any sync.
      rt.channel('room:' + seat.code).on('broadcast', { event: 'v' }, (m: { payload?: { v?: number } }) => { heard.current = Math.max(heard.current, m.payload?.v ?? 0); if (heard.current > ver.current && !doing.current) void sync(); }).subscribe(s => { const was = live.current; live.current = s === 'SUBSCRIBED'; if (live.current && !was) void sync(); });
    }).catch(() => {});
    // A safety net for missed broadcasts: rare while the live channel is up, often when it isn't.
    const poll = setInterval(() => { if (!document.hidden && Date.now() - last >= (live.current ? 12000 : 4000) - 100) { last = Date.now(); void sync(); } }, 4000), vis = () => { if (!document.hidden) void sync(); }; document.addEventListener('visibilitychange', vis);
    return () => { dead = true; live.current = false; clearInterval(poll); document.removeEventListener('visibilitychange', vis); rt?.disconnect(); };
  }, [seat, sync]);
  // When a phase runs out, the TV asks the server to move on. Phones back it up a moment later.
  useEffect(() => { if (!view?.deadline || view.paused !== null) return; const i = setTimeout(sync, Math.max(0, view.deadline - now()) + (host ? 60 : 900 + Math.random() * 600)); return () => clearTimeout(i); }, [view, asked, host, now, sync]);
  return { view, send, now, offline };
}
