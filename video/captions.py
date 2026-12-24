"""Captions with the script's own words and the measured times. python captions.py <cues.json> <out.srt>"""
import json, pathlib, sys
C = json.load(open(sys.argv[1], encoding="utf-8")); out = []
for s in json.load(open(pathlib.Path(__file__).parent / "script.json", encoding="utf-8")):
    words, c, a = s["text"].split(), C[s["id"]], 0; at = [w[1] for w in c["words"]] + [c["end"]]; assert len(words) == len(at) - 1, s["id"]
    for i, w in enumerate(words):
        left = len(words) - i - 1; ahead = next((j - i for j in range(i + 1, len(words)) if words[j][-1] in ".?!,:"), 0)
        if w[-1] in ".?!" and (i - a >= 2 or left > 1 or not left) or (w[-1] in ",:" and i - a >= 4 and left > 2) or i - a >= 9 and ahead > 2 or not left: out.append([at[a], at[i + 1], " ".join(words[a:i + 1])]); a = i + 1
for x, y in zip(out, out[1:]): x[1] = min(max(x[1], x[0] + .9), y[0])
f = lambda t: f"{int(t // 3600):02d}:{int(t // 60 % 60):02d}:{int(t % 60):02d},{int(t % 1 * 1000):03d}"
assert all(a < b for a, b, _ in out); open(sys.argv[2], "w", encoding="utf-8", newline="\n").write("\n".join(f"{i}\n{f(a)} --> {f(b)}\n{t}\n" for i, (a, b, t) in enumerate(out, 1))); print(len(out), "captions, longest", max(len(t) for *_, t in out), "characters, shortest", round(min(b - a for a, b, _ in out), 2), "s")
