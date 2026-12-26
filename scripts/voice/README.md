# Narrator

`lines.json` holds every line in English, European Portuguese, Spanish and Italian, with the longest it may last in seconds.
`make.py` renders them to `public/voice/<lang>/<id>.mp3`. `check.py` reads the clips back with speech recognition and flags bad ones.

    pip install "sherpa-onnx<2" soundfile numpy     # 2.x dropped the speech frontend these voices need
    # Unpack kokoro-multi-lang-v1_0 (tts-models) and sherpa-onnx-whisper-small (asr-models)
    # from https://github.com/k2-fsa/sherpa-onnx/releases into one folder, then:
    python3 make.py <models> [lang ...] [--only id,id]
    python3 check.py <models> [lang ...]

ffmpeg needs the rubberband filter. Only the finished clips ship with the game.

Voices: Kokoro-82M v1.0, Apache 2.0, free for commercial use. bm_george (en), em_alex (es), im_nicola (it) and pm_alex (pt).
pm_alex was trained on Brazilian speech. The script gives it European Portuguese pronunciation, so a slight Brazilian colour can remain.
The one European Portuguese voice available (Piper tugão) was much harder to understand once deepened.
