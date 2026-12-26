import type { View } from '../engine/view';
import type { Lang } from '../engine/types';
import { secs, steps } from '../art/timeline';
import { audio, soundOn } from './sound';
import { duck } from './music';
// The narrator. Lines are recorded in public/voice/<lang>/<id>.mp3, made by scripts/voice.
// The TV calls narrate() on every frame. It works out which line the current moment needs and says it once.
let on = true;
try { on = typeof localStorage === 'undefined' || localStorage.getItem('lt-voice') !== 'off'; } catch { /* private mode */ }
export const voiceOn = () => on;
export function setVoice(x: boolean) { on = x; try { localStorage.setItem('lt-voice', x ? 'on' : 'off'); } catch { /* private mode */ } if (!x) hush(); }

const LATE = 1.5; // Seconds after its moment when a line is no longer worth saying, such as after a page refresh.
type Cue = { id: string; at: number };
function cues(v: View): Cue[] {
  const n = v.floor * 5 + v.stop, ev = steps(v), at = (k: string) => ev.find(x => x.ev.k === k)?.at, out: Cue[] = [], add = (id: string, t: number | undefined) => { if (t !== undefined) out.push({ id, at: t }); };
  switch (v.phase) {
    case 'roles': add('roles', 0.6); break;
    case 'shop': add(v.stop > 0 ? 'shop_boss' : 'shop', 0.5); break;
    case 'intro': add('floor_' + v.themes[v.floor], 0.7); break;
    case 'fork': add('fork_' + (1 + (v.floor % 2)), 0.4); break;
    case 'clues': if (v.floor === 0 && v.stop === 0) add('clues', 0.2); break;
    case 'vote': add('vote_' + (1 + (n % 2)), 0.1); break;
    case 'tie': add('tie', 0.1); break;
    case 'opening': add('door_' + (1 + (n % 4)), at('marks')); { const r = v.groups[0].room; add('room_' + (r === 'trapped' ? 'treasure' : r), at('room')! + 0.35); } break;
    case 'monster': add('fight', 0.9); break;
    case 'reveal': add('sprung', at('sprung')); add('death_' + (1 + (n % 2)), at('death')); break;
    case 'camp': add('camp', 0.4); break;
    case 'bossIntro': add('boss_' + v.boss!.kind, 0.9); break;
    case 'bossPick': if (v.boss!.round === 3) add('last_round', 0.3); break;
    case 'bossReveal': add('death_' + (1 + (v.boss!.round % 2)), at('death')); add('boss_down', at('dead')); break;
    case 'spoils': add('spoils', 0.4); break;
    case 'bank': add('bank', 0.4); break;
    case 'scores': if (v.wiped) add('wiped', 0.4); break;
    case 'finale': add(v.dragonDead ? 'win' : v.wiped ? 'wiped' : 'lose', 0.8); if (!v.dragonDead && v.wiped) add('lose', 4.2); break;
  }
  return out;
}

const clips = new Map<string, Promise<AudioBuffer | null>>();
const src = (l: Lang, id: string) => `/voice/${l}/${id}.mp3`;
// A missing or broken file is just silence.
function load(ac: AudioContext, l: Lang, id: string) {
  const u = src(l, id); let c = clips.get(u);
  if (!c) { c = (async () => { try { const r = await fetch(u); return r.ok ? await ac.decodeAudioData(await r.arrayBuffer()) : null; } catch { return null; } })(); clips.set(u, c); void c.then(b => { if (!b && location.protocol !== 'file:') setTimeout(() => clips.delete(u), 20000); }); }
  return c;
}
const ALL = 'roles shop floor_road clues vote_1 vote_2 door_1 door_2 door_3 door_4 room_treasure room_trap room_monster fight sprung fork_1 fork_2 tie death_1 death_2 camp shop_boss boss_gatekeeper boss_dragon boss_golem last_round boss_down spoils bank floor_halls floor_lair wiped win lose'.split(' ');
let ahead = '', fetching = 0;
// Fetches the whole language in playing order, two files at a time.
function preload(ac: AudioContext, l: Lang) {
  if (ahead === l || fetching || location.protocol === 'file:') return; ahead = l; let i = 0;
  const next = async () => { fetching++; while (i < ALL.length && ahead === l) await load(ac, l, ALL[i++]); fetching--; };
  void next(); void next();
}

let playing: { node: AudioBufferSourceNode; gain: GainNode; key: string; end: number } | null = null, asked = 0, phase = '', was = 0;
const said = new Set<string>();
function hush() {
  asked++; const p = playing; if (!p) return; playing = null; const ac = p.gain.context as AudioContext, t = ac.currentTime;
  p.gain.gain.setValueAtTime(1, t); p.gain.gain.linearRampToValueAtTime(0, t + 0.2); p.node.stop(t + 0.22); duck(ac, false);
}
async function say(ac: AudioContext, l: Lang, id: string, key: string) {
  const me = ++asked, from = performance.now(), b = await load(ac, l, id);
  if (!b || me !== asked || performance.now() - from > LATE * 1000 || ac.state !== 'running') return;
  if (playing) { hush(); asked = me; }
  const node = ac.createBufferSource(), gain = ac.createGain(); node.buffer = b; node.connect(gain).connect(ac.destination); node.start(); duck(ac, true);
  const p = { node, gain, key, end: ac.currentTime + b.duration }; playing = p;
  // The music comes back under the echo, not after it.
  setTimeout(() => { if (playing === p) duck(ac, false); }, Math.max(0, b.duration - 0.6) * 1000);
  node.onended = () => { if (playing === p) playing = null; gain.disconnect(); };
}
export function narrate(v: View, now: number) {
  const ac = audio(); if (!ac || !on || !soundOn() || v.phase === 'lobby') { if (playing) hush(); if (v.phase === 'lobby') said.clear(); if (ac && on && soundOn()) preload(ac, v.lang); return; }
  preload(ac, v.lang);
  const key = `${v.phase}${v.floor}.${v.stop}.${v.boss?.round ?? ''}`;
  if (key !== phase) {
    // Skipped by the host: stop at once. Ended by itself: let the last words finish over the next scene.
    if (phase && now < was - 400) hush(); phase = key;
  }
  was = v.deadline || now;
  if (v.paused !== null) { if (playing) hush(); return; }
  const s = secs(v, now);
  for (const c of cues(v)) {
    const k = key + c.id; if (s < c.at || said.has(k)) continue; said.add(k);
    if (s < c.at + LATE && ac.state === 'running') void say(ac, v.lang, c.id, key);
  }
}
