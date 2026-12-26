// Original chip-style music, played live by a small sequencer. No audio files.
// A track is 8 bars of 8 eighth notes: chords, a melody, and patterns for bass, arpeggio and drums.
type Track = { bpm: number; ch: string; lead: string; bass: string; arp: string; k: string; s: string; h: string; lw?: OscillatorType; aw?: OscillatorType; oct?: number; vol?: number; echo?: number; clang?: string };
const N: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const midi = (n: string) => N[n.slice(0, -1)] + 12 * (+n.slice(-1) + 1), hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const SHAPE: Record<string, number[]> = { m: [0, 3, 7, 12], M: [0, 4, 7, 12], d: [0, 3, 6, 12], s: [0, 5, 7, 12], 5: [0, 7, 12, 19] };
const T: Record<string, Track> = {
  camp: { bpm: 84, ch: 'Am FM CM GM Am FM Em Am', bass: 'x...x...', arp: '01232123', k: '........', s: '........', h: '........', lw: 'triangle', echo: 0.3, lead: 'A4 - C5 - E5 - D5 C5 A4 - - - F4 - G4 - G4 - C5 - E5 - G5 E5 D5 - - - B4 - - - C5 - E5 - A5 - G5 E5 F5 - E5 - C5 - A4 - B4 - G4 - E4 - G4 B4 A4 - - - - - . .' },
  shop: { bpm: 104, ch: 'Am GM FM EM Am Dm EM Am', bass: 'x..x..x.', arp: '.1.2.1.2', k: 'x.....x.', s: '...x....', h: '..x...x.', lw: 'triangle', echo: 0.22, lead: 'A4 - C5 E5 - D5 C5 - B4 - D5 G5 - F5 D5 - C5 - A4 C5 - F5 E5 - G#4 - B4 - E5 - . . A5 - G5 E5 - C5 D5 E5 F5 - D5 - A4 - B4 C5 B4 - G#4 - E4 - G#4 B4 A4 - - - - - . .' },
  road: { bpm: 98, ch: 'Dm Dm CM Dm A#M CM Am Dm', bass: 'x..xx.x.', arp: '0.1.2.1.', k: 'x...x...', s: '..x...x.', h: 'x.x.x.x.', echo: 0.2, lead: 'D5 - - E5 F5 - E5 D5 A4 - - - . . A4 C5 E5 - - D5 C5 - G4 - A4 - - - - - . . F5 - - E5 D5 - A#4 - G4 - C5 - E5 - D5 C5 A4 - C5 - E5 - C#5 - D5 - - - - - . .' },
  halls: { bpm: 90, ch: 'Cm Cm G#M Gm Cm Fm G#M GM', bass: 'x.x.x.xx', arp: '0..1..2.', k: 'x.....x.', s: '....x...', h: '........', clang: '..x....x', aw: 'square', echo: 0.35, lead: 'C5 - - - G4 - D#5 - D5 - C5 - - - . . C5 - D#5 - G#5 - G5 - D5 - - - - - . . D#5 - F5 - G5 - D#5 - F5 - G#5 - F5 - C5 - D#5 - D5 - C5 - G#4 - B4 - - - D5 - . .' },
  lair: { bpm: 74, ch: 'Em FM Em A#M Em Cm D#M Bd', bass: 'x....x..', arp: '0...2...', k: 'x..x....', s: '........', h: '........', lw: 'sawtooth', echo: 0.45, oct: -1, lead: 'E5 - - - F5 - E5 - C5 - - - A4 - - - B4 - E5 - G5 - F5 E5 D5 - - - A#4 - - - E5 - - - B5 - A#5 - G5 - D#5 - C5 - - - A#4 - D#5 - G5 - F#5 - F5 - D5 - B4 - . .' },
  treasure: { bpm: 126, ch: 'CM FM GM CM Am FM GM CM', bass: 'x.x.x.x.', arp: '02132132', k: 'x...x...', s: '..x...x.', h: 'xxxxxxxx', lead: 'E5 G5 C6 - G5 E5 G5 - F5 A5 C6 - A5 F5 A5 - G5 B5 D6 - B5 G5 F5 D5 E5 - G5 - C6 - . . C6 B5 A5 - E5 - A5 - F5 G5 A5 - C6 - A5 - B5 A5 G5 - F5 - D5 - C5 - E5 G5 C6 - . .' },
  trap: { bpm: 122, ch: 'Bd Bd Cm Bd Dd Bd D#M Bd', bass: 'xxxxxxxx', arp: '........', k: 'x..x..x.', s: '....x...', h: 'x.xxx.xx', lw: 'sawtooth', lead: 'B4 - F5 - B4 - F5 - B4 - D5 - F5 - G#5 - G5 - D#5 - C5 - D#5 - D5 - F5 - B4 - . . D5 - G#5 - D5 - G#5 - F5 - D5 - B4 - D5 - D#5 - G5 - A#5 - G5 - F5 - D5 - B4 - . .' },
  monster: { bpm: 144, ch: 'Em Em CM DM Em Em Am BM', bass: 'x.xx.xx.', arp: '........', k: 'x.x.x.x.', s: '..x...x.', h: 'xxxxxxxx', lead: 'E5 . E5 G5 . E5 A5 G5 E5 . D5 . B4 . D5 . E5 . C5 E5 . G5 . E5 F#5 - D5 - A4 - D5 F#5 G5 . G5 B5 . G5 A5 G5 E5 . G5 . B5 . A5 G5 A5 - C6 - B5 A5 G5 E5 F#5 - D#5 - B4 - . .' },
  gatekeeper: { bpm: 132, ch: 'D5 D5 F5 G5 D5 D5 A#5 A5', bass: 'x.xxx.x.', arp: '........', k: 'x..xx..x', s: '..x...x.', h: 'x.x.x.x.', lw: 'sawtooth', lead: 'D5 - D5 F5 - D5 G5 - F5 - D5 - C5 - A4 - F5 - F5 A5 - F5 C6 - A#5 - G5 - D5 - G5 - A5 - A5 F5 - D5 A5 - G5 F5 D5 - C5 - D5 - A#4 - D5 - F5 - A#5 - A5 - E5 - C#5 - . .' },
  golem: { bpm: 108, ch: 'C5 C5 D#5 C5 G#5 G5 C5 G5', bass: 'xx.xxx.x', arp: '0.0.1.1.', aw: 'square', k: 'x...x.x.', s: '....x...', h: '........', clang: 'x..x..x.', lead: 'C5 - - G4 C5 - D#5 - D5 - C5 - G4 - - - D#5 - - A#4 D#5 - G5 - F5 - D#5 - C5 - - - G#5 - - D#5 G#5 - G5 - F5 - D5 - B4 - D5 - C5 - D#5 - G5 - C6 - B5 - G5 - D5 - . .' },
  dragon: { bpm: 152, ch: 'Em CM DM BM Em CM Am BM', bass: 'x.xxx.xx', arp: '02120212', k: 'x.xxx.x.', s: '..x...x.', h: 'xxxxxxxx', lw: 'sawtooth', lead: 'E5 - - B5 - - G5 - A5 - G5 - E5 - C5 - D5 - - A5 - - F#5 - G5 F#5 D#5 - B4 - D#5 F#5 E5 - G5 - B5 - E6 - D6 - C6 - G5 - E5 - C6 - B5 A5 E5 - A5 - B5 - A5 - F#5 - D#5 -' },
  win: { bpm: 112, ch: 'CM GM Am FM CM GM FM CM', bass: 'x.x.x.x.', arp: '01230123', k: 'x...x...', s: '..x...x.', h: 'x.x.x.x.', lead: 'G5 - E5 G5 C6 - - - B5 - G5 B5 D6 - - - C6 - A5 C6 E6 - D6 C6 A5 - - - F5 - A5 - G5 - C6 - E6 - D6 C6 B5 - D6 - G5 - - - A5 - C6 - F6 - E6 D6 C6 - - - - - . .' },
  lose: { bpm: 66, ch: 'Am Em FM Em Dm Am Em Am', bass: 'x...x...', arp: '0...1...', k: 'x.......', s: '........', h: '........', lw: 'triangle', echo: 0.4, lead: 'C5 - - - B4 - A4 - G4 - - - E4 - - - A4 - - - C5 - B4 A4 B4 - - - - - . . F5 - - - E5 - D5 - C5 - - - A4 - - - B4 - G4 - E4 - G#4 - A4 - - - - - . .' },
};
export const TRACKS = Object.keys(T);
// A second volume knob for the narrator, so ducking never fights with track fades.
let duckG: GainNode | null = null;
export function duck(ac: AudioContext, low: boolean) { const g = ducker(ac), t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(low ? 0.35 : 1, t, low ? 0.09 : 0.4); }
function ducker(ac: AudioContext) { if (!duckG || duckG.context !== ac) { duckG = ac.createGain(); duckG.connect(ac.destination); } return duckG; }
type Out = { ac: BaseAudioContext; bus: AudioNode; echo: AudioNode };
function note(o: Out, f: number, t: number, len: number, type: OscillatorType, vol: number, wet = 0) {
  const os = o.ac.createOscillator(), g = o.ac.createGain(); os.type = type; os.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.setValueAtTime(vol * 0.8, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + len); os.connect(g); g.connect(o.bus);
  if (wet) { const w = o.ac.createGain(); w.gain.value = wet; g.connect(w).connect(o.echo); } os.start(t); os.stop(t + len + 0.02);
}
let noiseBuf: AudioBuffer | null = null;
function drum(o: Out, t: number, kind: 'k' | 's' | 'h' | 'c') {
  if (kind === 'k') { const os = o.ac.createOscillator(), g = o.ac.createGain(); os.frequency.setValueAtTime(130, t); os.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(0.42, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); os.connect(g).connect(o.bus); os.start(t); os.stop(t + 0.18); return; }
  if (kind === 'c') { for (const f of [1170, 1730, 2410]) note(o, f, t, 0.3, 'square', 0.018, 0.4); return; }
  if (!noiseBuf || noiseBuf.sampleRate !== o.ac.sampleRate) { noiseBuf = o.ac.createBuffer(1, o.ac.sampleRate * 0.3, o.ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = o.ac.createBufferSource(), f = o.ac.createBiquadFilter(), g = o.ac.createGain(), len = kind === 's' ? 0.13 : 0.035; s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = kind === 's' ? 1400 : 7000; g.gain.setValueAtTime(kind === 's' ? 0.17 : 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(g).connect(o.bus); s.start(t); s.stop(t + len);
}
export function step(o: Out, name: string, i: number, t: number) {
  const x = T[name], e = 30 / x.bpm, bar = Math.floor(i / 8) % 8, q = i % 8, [, r, kind] = /^([A-G]#?)(.)$/.exec(x.ch.split(' ')[bar])!, sh = SHAPE[kind], v = x.vol ?? 1, wet = x.echo ?? 0.12, root = N[r];
  const L = x.lead.split(' '), n = L[i % 64]; if (n !== '.' && n !== '-') { let d = 1; while (L[(i + d) % 64] === '-' && d < 8) d++; note(o, hz(midi(n) + 12 * (x.oct ?? 0)), t, e * d * 0.96, x.lw ?? 'square', (x.lw === 'triangle' || x.lw === 'sine' ? 0.15 : x.lw === 'sawtooth' ? 0.055 : 0.05) * v, wet); }
  if (x.bass[q] === 'x') note(o, hz(36 + root + (root > 7 ? -12 : 0) + (q === 6 && kind !== 'd' ? 12 : 0)), t, e * (x.bass[q + 1] === 'x' ? 0.8 : 1.7), 'triangle', 0.24 * v);
  const a = x.arp[q]; if (a !== '.') note(o, hz(60 + root + sh[+a] - (root > 7 ? 12 : 0)), t, e * 0.9, x.aw ?? 'triangle', (x.aw === 'square' ? 0.022 : 0.06) * v, wet);
  if (x.k[q] === 'x') drum(o, t, 'k'); if (x.s[q] === 'x') drum(o, t, 's'); if (x.h[q] === 'x') drum(o, t, 'h'); if (x.clang?.[q] === 'x') drum(o, t, 'c'); return e;
}
export function output(ac: BaseAudioContext, dest: AudioNode): Out & { gain: GainNode } {
  const gain = ac.createGain(), bus = ac.createGain(), d = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter(); d.delayTime.value = 0.32; fb.gain.value = 0.38; lp.type = 'lowpass'; lp.frequency.value = 2600; d.connect(lp).connect(fb).connect(d); lp.connect(gain); bus.connect(gain); gain.connect(dest); return { ac, bus, echo: d, gain };
}
let cur: { name: string; out: ReturnType<typeof output>; i: number; next: number } | null = null, clock: ReturnType<typeof setInterval> | null = null;
// Fades from whatever is playing to the named track. null stops the music.
export function playMusic(ac: AudioContext | null, name: string | null) {
  if (!ac || (cur?.name ?? null) === name) return;
  if (cur) { const o = cur.out, t = ac.currentTime; o.gain.gain.cancelScheduledValues(t); o.gain.gain.setValueAtTime(o.gain.gain.value, t); o.gain.gain.linearRampToValueAtTime(0, t + 0.7); setTimeout(() => o.gain.disconnect(), 1200); cur = null; }
  if (!name) { if (clock) clearInterval(clock); clock = null; return; }
  const out = output(ac, ducker(ac)); out.gain.gain.setValueAtTime(0, ac.currentTime); out.gain.gain.linearRampToValueAtTime(0.85, ac.currentTime + 0.5); cur = { name, out, i: 0, next: ac.currentTime + 0.08 };
  clock ??= setInterval(() => { if (!cur || ac.state !== 'running') return; if (cur.next < ac.currentTime - 0.3) cur.next = ac.currentTime + 0.05; while (cur.next < ac.currentTime + 0.35) cur.next += step(cur.out, cur.name, cur.i++, cur.next); }, 70);
}
