import { playMusic } from './music';
import type { View } from '../engine/view';
import { secs, steps } from '../art/timeline';
// Small chip-style sound effects, made on the fly.
let ac: AudioContext | null = null, on = true;
try { on = typeof localStorage === 'undefined' || localStorage.getItem('lt-sound') !== 'off'; } catch { /* private mode */ }
export const soundOn = () => on;
export const audio = () => ac;
// Browsers only allow sound after a tap, so this runs on the first one.
export function wakeSound() { if (!on) return; ac ??= new AudioContext(); if (ac.state !== 'running') void ac.resume(); }
export function setSound(x: boolean) { on = x; try { localStorage.setItem('lt-sound', x ? 'on' : 'off'); } catch { /* private mode */ } if (x) wakeSound(); else playMusic(ac, null); }
// Which music fits what's on screen right now.
export function trackFor(v: View, now: number): string | null {
  if (v.phase === 'finale') return v.dragonDead ? 'win' : 'lose';
  if (['bossIntro', 'bossPick', 'bossReveal'].includes(v.phase)) return v.boss!.kind;
  if (['lobby', 'roles', 'camp', 'bank', 'scores'].includes(v.phase)) return 'camp';
  if (v.phase === 'shop') return 'shop'; if (v.phase === 'spoils') return 'treasure'; if (v.phase === 'monster') return 'monster';
  const at = (k: string) => steps(v).find(x => x.ev.k === k)?.at ?? 1e9, s = secs(v, now), room = v.groups[0]?.room;
  // Silence on the way to the door. The room's own music starts once it's open.
  if (v.phase === 'opening') return s < at('approach') ? v.themes[v.floor] : s < at('room') ? null : room!;
  if (v.phase === 'reveal') return room === 'trapped' ? (s < at('sprung') ? 'treasure' : 'trap') : room!;
  return v.themes[v.floor] ?? 'camp';
}
export function music(v: View, now: number) { if (on) playMusic(ac, v.paused !== null ? null : trackFor(v, now)); }
export const stopMusic = () => playMusic(ac, null);
function tone(f: number, to: number, len: number, type: OscillatorType = 'square', vol = 0.06, at = 0) { if (!ac || !on) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); }
function hiss(len: number, freq: number, vol = 0.12, at = 0) { if (!ac || !on) return; const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(ac.destination); s.start(ac.currentTime + at); }
export const sfx: Record<string, () => void> = {
  buy: () => [0, 0.07, 0.16].forEach((at, i) => { tone(1180 + i * 190, 1180 + i * 190, 0.09, 'square', 0.045, at); hiss(0.04, 6000, 0.08, at); }),
  hit: () => { hiss(0.18, 1400, 0.22); tone(220, 60, 0.2, 'square', 0.09); }, gold: () => { tone(988, 988, 0.06); tone(1319, 1319, 0.16, 'square', 0.06, 0.06); }, heart: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.14, 'triangle', 0.12, i * 0.08)), heal: () => sfx.heart(),
  open: () => { for (let i = 0; i < 9; i++) tone(70 + ((i * 37) % 50), 60 + ((i * 53) % 60), 0.24, 'sawtooth', 0.035 + i * 0.004, i * 0.27); hiss(2.6, 240, 0.2); }, death: () => [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.97, 0.24, 'triangle', 0.13, i * 0.17)), rob: () => tone(400, 1200, 0.18, 'triangle', 0.1), block: () => { hiss(0.08, 5000, 0.16); tone(700, 500, 0.18, 'triangle', 0.12); }, armor: () => sfx.block(), shield: () => tone(300, 620, 0.2, 'triangle', 0.1),
  attack: () => { hiss(0.7, 700, 0.3); tone(120, 45, 0.7, 'sawtooth', 0.1); }, bandit: () => hiss(0.16, 4000, 0.16), did: () => { hiss(0.1, 3200, 0.14); tone(500, 160, 0.12, 'square', 0.06); }, dead: () => { hiss(1.4, 500, 0.3); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.3, 'square', 0.06, 0.7 + i * 0.13)); }, vanguard: () => tone(330, 440, 0.16, 'square', 0.05), phase: () => { tone(294, 294, 0.1, 'square', 0.05); tone(440, 440, 0.16, 'square', 0.05, 0.1); }, low: () => tone(880, 880, 0.05, 'square', 0.04), roar: () => { hiss(1.3, 520, 0.4); tone(150, 40, 1.3, 'sawtooth', 0.13); }, pop: () => tone(600, 800, 0.05, 'square', 0.03), monster: () => sfx.attack(),
  vote: () => { tone(196, 150, 0.16, 'triangle', 0.16); hiss(0.06, 1200, 0.1); }, verdict: () => { hiss(0.5, 260, 0.35); tone(110, 50, 0.6, 'triangle', 0.22); tone(294, 294, 0.35, 'square', 0.04, 0.12); }, marks: () => [440, 554, 659].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.06, i * 0.16)),
  approach: () => { for (let i = 0; i < 6; i++) hiss(0.09, 420, 0.22, 0.1 + i * 0.34); }, hush: () => { for (let i = 0; i < 4; i++) { const t = i * 0.72; tone(62, 42, 0.16, 'sine', 0.42, t); tone(54, 38, 0.2, 'sine', 0.34, t + 0.2); } hiss(0.25, 300, 0.3, 1.1); hiss(0.25, 300, 0.36, 2.3); },
  room: () => { hiss(1.1, 300, 0.45); tone(130, 36, 1.2, 'sawtooth', 0.12); }, sprung: () => { hiss(0.12, 6000, 0.3); tone(1400, 300, 0.25, 'square', 0.1); hiss(0.6, 500, 0.35, 0.12); }, power: () => [392, 523, 659, 784].forEach((f, i) => tone(f, f, 0.22, 'square', 0.06, i * 0.07)), bribed: () => { sfx.gold(); tone(140, 90, 0.5, 'sawtooth', 0.05, 0.25); },
};
