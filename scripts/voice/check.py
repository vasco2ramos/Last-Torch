"""Reads every clip back with speech recognition and compares it with the script. Usage: python3 check.py <models dir> [lang ...]"""
import json, os, re, sys, difflib, unicodedata, subprocess
import numpy as np, sherpa_onnx as so
HERE = os.path.dirname(os.path.abspath(__file__)); W = f'{sys.argv[1]}/sherpa-onnx-whisper-small'; L = json.load(open(f'{HERE}/lines.json'))
norm = lambda s: re.sub(r'[^a-z ]', '', ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c)).replace("'", ' ')).split()
for l in sys.argv[2:] or ['en', 'pt', 'es', 'it']:
    r = so.OfflineRecognizer.from_whisper(encoder=f'{W}/small-encoder.int8.onnx', decoder=f'{W}/small-decoder.int8.onnx', tokens=f'{W}/small-tokens.txt', language=l, num_threads=2)
    for id, x in L.items():
        p = f'{HERE}/../../public/voice/{l}/{id}.mp3'
        if not os.path.exists(p): continue
        a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); s = r.create_stream(); s.accept_waveform(16000, a); r.decode_stream(s); t = s.result.text.strip()
        q = difflib.SequenceMatcher(None, ' '.join(norm(x[l])), ' '.join(norm(t))).ratio(); print(l, id, f'{len(a)/16000:.2f}s', f'{q:.2f}', '' if q > .9 else f'<<< {x[l]} | {t}', flush=True)
