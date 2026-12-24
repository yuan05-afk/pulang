"""Speak script.json with Kokoro (Apache-2.0, runs on this computer) and measure when every word is said.
python voice.py <kokoro.onnx> <voices.bin> <film folder> [voice] [speed]
Each line is spoken in one piece and keeps its natural ending: nothing is stretched, spliced or processed."""
import difflib, json, pathlib, re, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from faster_whisper import WhisperModel
model, voices, film = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3]); voice = sys.argv[4] if len(sys.argv) > 4 else "af_heart"; speed = float(sys.argv[5]) if len(sys.argv) > 5 else 1.1; R = 24000
norm = lambda s: re.sub(r"[^a-z0-9' ]", "", s.lower().replace("-", " ").replace("’", "'")).split()
SAY = {"5": "five", "10": "ten", "89": "eighty nine", "%": "percent", "83": "eighty three", "187": "a hundred and eighty seven", "151": "a hundred and fifty one", "000": "thousand", "32": "thirty two", "1": "one", "467": "four hundred and sixty seven", "6": "six", "9": "nine"}
k = Kokoro(model, voices); w = WhisperModel("base.en", device="cpu", compute_type="int8", cpu_threads=6); track, cues, t = [np.zeros(int(.3 * R), np.float32)], {}, .3; worst = 0
for s in json.load(open(pathlib.Path(__file__).parent / "script.json", encoding="utf-8")):
    a, r = k.create(s["text"].replace("Pulang", "Poo-lahng"), voice=voice, speed=speed, lang="en-us"); assert r == R; a = a.astype(np.float32)
    on = np.where(np.abs(a) > .004)[0]; a = a[max(0, on[0] - 1200):min(len(a), on[-1] + 4800)]; tail = float(np.abs(a[-480:]).max()); worst = max(worst, tail); a = np.concatenate([a, np.zeros(480, np.float32)])
    n = int(len(a) * 16000 / R); b = np.interp(np.arange(n) * R / 16000, np.arange(len(a)), np.convolve(a, np.ones(2) / 2, "same")).astype(np.float32); heard = [x for g in w.transcribe(b, word_timestamps=True, beam_size=5)[0] for x in g.words]
    flat = []
    for x in heard:
        q = SAY.get(x.word.strip(" .,")); q = q.split() if q else norm(x.word); flat += [(z, x.start + (x.end - x.start) * i / len(q)) for i, z in enumerate(q)]
    want = norm(s["text"]); out = [None] * len(want); hits = difflib.SequenceMatcher(None, want, [z for z, _ in flat], autojunk=False)
    for i, j, m in hits.get_matching_blocks():
        for c in range(m): out[i + c] = float(flat[j + c][1])
    known = [(-1, 0.0)] + [(i, v) for i, v in enumerate(out) if v is not None] + [(len(want), len(a) / R)]; out = [v if v is not None else float(np.interp(i, [p for p, _ in known], [v for _, v in known])) for i, v in enumerate(out)]
    cues[s["id"]] = dict(start=round(t + out[0], 3), end=round(t + (on[-1] - max(0, on[0] - 1200)) / R, 3), text=s["text"], words=[[q, round(t + v, 3)] for q, v in zip(want, out)])
    print(f"{s['id']:9}{len(a)/R:5.1f}s  match {hits.ratio():.2f}  last sound {tail:.4f}  {' '.join(x.word.strip() for x in heard)}"); track += [a, np.zeros(int(s["pause"] * R), np.float32)]; t += (len(a) + int(s["pause"] * R)) / R
a = np.concatenate(track); sf.write(film / "public/voice.wav", a, R, subtype="PCM_16"); json.dump(cues, open(film / "src/cues.json", "w", encoding="utf-8"), ensure_ascii=False); json.dump(round(t, 2), open(film / "src/length.json", "w")); print(voice, speed, "| length", round(t, 1), "s | loudest leftover at a line's end", round(worst, 4))
