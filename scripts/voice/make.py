"""Renders the narrator's lines. Usage: python3 make.py <models dir> [lang ...] [--only id,id]"""
import json, os, re, subprocess, sys, tempfile
import numpy as np, sherpa_onnx as so, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../public/voice'); M = sys.argv[1]
only = next((sys.argv[i + 1].split(',') for i, a in enumerate(sys.argv) if a == '--only'), None)
langs = [a for a in sys.argv[2:] if a in ('en', 'pt', 'es', 'it')] or ['en', 'pt', 'es', 'it']
# voice id, base speed, pitch ratio (below 1 is deeper)
VOICE = {'en': (26, 0.84, 0.83), 'es': (29, 0.86, 0.85), 'it': (36, 0.86, 0.94), 'pt': (43, 0.82, 0.88)}  # bm_george, em_alex, im_nicola, pm_alex
def tts(l):
    # 'pt' is espeak's European Portuguese. Brazilian would be 'pt-br'. 'en' is British.
    d = f'{M}/kokoro-multi-lang-v1_0'; m = so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=f'{d}/model.onnx', voices=f'{d}/voices.bin', tokens=f'{d}/tokens.txt', data_dir=f'{d}/espeak-ng-data', lang=l), num_threads=2)
    return so.OfflineTts(so.OfflineTtsConfig(model=m, max_num_sentences=1))
def trim(a, sr):
    e = np.abs(a) > 0.012; i = np.flatnonzero(e); return a[max(0, i[0] - int(sr * .02)): i[-1] + int(sr * .06)] if len(i) else a
def speak(t, l, text, speed):
    # Sentence by sentence, so the pauses are ours: a beat after a full stop, a longer one after "...".
    out = []
    for part in re.findall(r'[^.!?…]+(?:\.\.\.|[.!?])?', text):
        part = part.strip()
        if not part: continue
        a = t.generate(re.sub(r'\.\.\.$', ',', part), sid=VOICE[l][0], speed=speed); x = trim(np.array(a.samples, dtype=np.float32), a.sample_rate); out += [x, np.zeros(int(a.sample_rate * (.42 if part.endswith('...') else .3)), np.float32)]
    return np.concatenate(out[:-1]), a.sample_rate
def master(x, sr, pitch, path):
    tail = 0.75
    with tempfile.TemporaryDirectory() as d:
        w = f'{d}/a.wav'; sf.write(w, x, sr)
        f = (f'[0:a]aresample=48000,apad=pad_dur={tail},rubberband=pitch={pitch}:formant=shifted,highpass=f=55,equalizer=f=130:t=q:w=1:g=4.5,equalizer=f=350:t=q:w=1.2:g=-2,equalizer=f=3200:t=q:w=1:g=2.5,acompressor=threshold=-22dB:ratio=3.5:attack=8:release=140:makeup=2.2,asplit=2[d][o];[o]rubberband=pitch=0.5,lowpass=f=420,volume=0.25[oct];[d][oct]amix=inputs=2:normalize=0:duration=first[m]')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-filter_complex', f, '-map', '[m]', '-ac', '1', f'{d}/m.wav'], check=True)
        y, r = sf.read(f'{d}/m.wav'); y = np.append(y, np.zeros(r))
        # A made-up stone hall: dense noise that dies away in about a second and a half, darker than the voice.
        n = int(r * 1.4); ir = np.random.default_rng(7).normal(0, 1, n) * np.exp(-np.arange(n) / r * 4.6); k = np.exp(-np.arange(200) / 14); ir = np.convolve(ir, k / k.sum())[:n]; ir[: int(r * .028)] = 0; ir /= np.sqrt((ir ** 2).sum())
        N = 2 ** int(np.ceil(np.log2(len(y) + n))); wet = np.fft.irfft(np.fft.rfft(y, N) * np.fft.rfft(ir, N), N)[: len(y)]; y = y + wet * .34
        end = len(x) / sr + tail; y = y[: int(end * r)]; k = int(.45 * r); y[-k:] *= np.linspace(1, 0, k) ** 1.6
        g = np.sqrt((y[np.abs(y) > .02] ** 2).mean()); y = np.tanh(y * (0.17 / g) * 1.15) ; y *= 0.89 / max(.89, np.abs(y).max()); sf.write(f'{d}/n.wav', y, r)
        os.makedirs(os.path.dirname(path), exist_ok=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{d}/n.wav', '-ac', '1', '-ar', '44100', '-b:a', '64k', path], check=True); return len(y) / r
L = json.load(open(f'{HERE}/lines.json'))
for l in langs:
    t = tts(l)
    for id, x in L.items():
        if only and id not in only: continue
        s = VOICE[l][1]
        for _ in range(5):
            a, sr = speak(t, l, x[l], s); dur = len(a) / sr + .75
            if dur <= x['max']: break
            s *= 1.07
        print(l, id, round(master(a, sr, VOICE[l][2], f'{OUT}/{l}/{id}.mp3'), 2), 'max', x['max'], 'speed', round(s, 2), '' if dur <= x['max'] else 'TOO LONG', flush=True)
