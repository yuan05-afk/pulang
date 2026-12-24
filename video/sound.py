"""Add a few soft clicks under the voice: the camera, the taps and the match. There is no music, and the voice itself is not changed.
python sound.py <film folder>   reads public/voice.wav and src/cues.json, writes public/mix.wav"""
import sys, json, pathlib, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
F = pathlib.Path(sys.argv[1]); C = json.load(open(F / "src/cues.json", encoding="utf-8")); R = 48000; rng = np.random.default_rng(3); v, r = sf.read(F / "public/voice.wav"); assert r == 24000; v = resample_poly(v, 2, 1); fx = np.zeros(len(v))
cue = lambda s, w, d=0: next(x[1] for x in C[s]["words"] if x[0] == w) + d; sec = lambda d: np.arange(int(d * R)) / R
def put(t, x, g): i = int(t * R); fx[i:i + len(x)] += x[:len(fx) - i] * g
def tap(): t = sec(.09); return np.sin(2 * np.pi * (210 + 260 * np.exp(-t * 90)) * t) * np.exp(-t * 55)
def shutter(): t = sec(.05); a = sosfilt(butter(2, [1800, 7000], "bandpass", fs=R, output="sos"), rng.standard_normal(len(t))) * np.exp(-t * 130); x = np.zeros(int(.2 * R)); x[:len(a)] += a; k = int(.075 * R); x[k:k + len(a)] += a * .8; return x
for t in (cue("photo", "photo"), cue("found", "photo")): put(t, shutter(), .12)
for t in (cue("ready", "photos", .55), cue("missing", "tap"), cue("home", "his", -.65), cue("home", "yes"), cue("leave", "photo", .1), cue("money", "watch", .1), cue("gift", "help", -.05)): put(t, tap(), .12)
m = v + fx; print("loudest point", round(float(np.abs(m).max()), 2)); sf.write(F / "public/mix.wav", np.stack([m, m], 1), R, subtype="PCM_24")
