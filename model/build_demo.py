"""Make the website's demo pets, sample photos and model files.

python build_demo.py <competition.zip> <u2netp.onnx> <export folder: photo-check.onnx, results.json, test_pets.npy, and crowd.bin and find-me.json from find_me_check.py>
Demo pets all come from the test group. Names, areas and stories are invented. The output folders are not in git.
"""
import io, json, pathlib, shutil, sys, zipfile
import numpy as np, onnxruntime as ort
from PIL import Image, ImageOps
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import model_input
from crop_pets import crop, cut_input

# id, name, kind, description, area, photos the owner registered
PETS = [
 ("e40073625", "Bobo", "dog", "Tan coat, dark muzzle, one folded ear", "Subang Jaya", [1, 3]),
 ("f6dc58442", "Mimi", "cat", "Tabby patches on white", "Petaling Jaya", [1, 4]),
 ("89f229ee8", "Hitam", "dog", "Black with white chest and paws", "Klang", [1, 2]),
 ("35ce89b5c", "Putih", "dog", "White puppy, one cream ear", "Shah Alam", [1, 2]),
 ("b41d5c9c4", "Oyen", "cat", "White with ginger back and tail", "Ampang", [1, 5]),
 ("924373704", "Koko", "dog", "White with brown ears", "Cheras", [2, 5]),
 ("021c24928", "Kopi", "dog", "Black with a thin white chest line", "Kajang", [1, 3]),
 ("2fe763187", "Roti", "dog", "Ginger and white, black collar", "Puchong", [1, 2]),
 ("237343008", "Max", "dog", "Black and tan, tall ears", "Rawang", [1, 2]),
 ("802a18435", "Bruno", "dog", "Long black and tan coat", "Seremban", [1, 3]),
 ("c55f2f503", "Susu", "dog", "Cream coat, red collar", "Bangi", [1, 4]),
 ("be3247b2c", "Abu", "dog", "Black and tan puppy", "Kepong", [1, 2]),
 ("3e3743dc7", "Cempaka", "cat", "Black and gold tortoiseshell", "Ipoh", [1, 5]),
 ("3ddfb6f66", "Dodol", "cat", "Dark tortoiseshell, white toes", "Gombak", [1, 2]),
 ("630fe24e7", "Tompok", "cat", "Grey tabby, white nose and paws", "Bangsar", [1, 5]),
 ("ddc94666d", "Belang", "cat", "Silver tabby, fluffy tail", "Melaka", [1, 2]),
 ("aa1add776", "Kapas", "cat", "All white kitten", "Setapak", [1, 2]),
 ("95e69fe79", "Kelabu", "cat", "Smoky grey, red collar", "Kuantan", [1, 3]),
 ("3c273e42f", "Coklat", "cat", "Brown with dark face and tail", "Johor Bahru", [1, 2]),
 ("2ff35ef73", "Rimau", "cat", "Silver tabby with bold stripes", "Taiping", [1, 2]),
]
# id, photo, label, what the pet says when you point at it
SAMPLES = [("f6dc58442", 3, "Cat by a wall", ["New wall. Same me.", "Do I look familiar?"]), ("89f229ee8", 3, "Dog on a blue mat", ["This mat is mine now.", "Can we go home yet?"]),
 ("b41d5c9c4", 4, "White and ginger cat", ["Five more minutes…", "Zzz. Is it dinner?"]), ("35ce89b5c", 3, "Puppy after a treat", ["I can stand. Treat, please.", "Look, no paws!"]), ("14e788800", 1, "Puppy no one has reported", ["Nobody has reported me yet.", "Do you know my human?"]),
 ("35ce89b5c", 4, "A photo we miss", [])]  # the last one is a real mistake, linked from "Where it can be wrong"

# The sample pet for the guided tour: a visitor adds it, reports it missing, and finds it with the last photo.
TOUR = ("d768c4324", "Halia", "cat", "Ginger stripes, white chin and chest", "Damansara", [1, 3, 4], 2)

zpath, cutter, src = sys.argv[1:4]
root = pathlib.Path(__file__).parent.parent / "web" / "public"; demo, models = root / "demo", root / "models"
demo.mkdir(exist_ok=True); models.mkdir(exist_ok=True); z = zipfile.ZipFile(zpath); res = json.load(open(f"{src}/results.json"))
assert {p[0] for p in PETS} | {s[0] for s in SAMPLES} | {TOUR[0]} <= set(np.load(f"{src}/test_pets.npy")), "a demo pet is not in the test group"
find, model = (ort.InferenceSession(m, providers=["CPUExecutionProvider"]) for m in (cutter, f"{src}/photo-check.onnx"))

def save(pid, k, prefix=""):
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(z.read(f"petfinder-adoption-prediction/train_images/{pid}-{k}.jpg")))).convert("RGB")
    im.thumbnail((960, 960)); name = f"{prefix}{pid}-{k}.jpg"; im.save(demo / name, quality=86); return name

def outline(name): im = Image.open(demo / name).convert("RGB"); return im, find.run(None, {find.get_inputs()[0].name: cut_input(im)[None]})[0][0, 0]
def vector(name): c, m, _ = crop(*outline(name)); return model.run(None, {"photo": model_input(c, m)[None]})[0][0]

pets, vectors, V = [], [], []
for pid, name, kind, about, area, photos in PETS:
    files = [save(pid, k) for k in photos]
    pets.append(dict(id=pid, name=name, kind=kind, about=about, area=area, photos=[f"/demo/{f}" for f in files], lost=True))
    for f in files: vectors.append(dict(pet=pid, photo=f"/demo/{f}")); V.append(vector(f))
V = np.array(V, np.float32); V.tofile(demo / "gallery.bin"); [shutil.copy(f"{src}/{f}", demo / f) for f in ("crowd.bin", "find-me.json")]; shutil.copy(f"{src}/photo-check.onnx", models / "photo-check.onnx"); shutil.copy(cutter, models / "find-animal.onnx")
json.dump(dict(dim=V.shape[1], cuts={k: res["cuts"][n] for k, n in (("dog", "Dogs"), ("cat", "Cats"))}, lead={k: res["lead"][n] for k, n in (("dog", "Dogs"), ("cat", "Cats"))}, pets=pets, vectors=vectors), open(demo / "pets.json", "w"))

samples, check, by = [], [], {p["id"]: p for p in pets}
for n, (pid, k, label, says) in enumerate(SAMPLES):
    f = save(pid, k, "sample-"); v = vector(f); s = V @ v; best = {}
    for x, y in zip(vectors, s): best[x["pet"]] = max(best.get(x["pet"], -1), float(y))
    top = sorted(best.items(), key=lambda x: -x[1])[:3]; check.append(dict(file=f, vector=[round(float(x), 5) for x in v])); samples.append(dict(photo=f"/demo/{f}", label=label, says=says, miss=not says, answer=by[pid]["name"] if pid in by else None))
    print(label, "right pet first:", top[0][0] == pid, [round(t[1], 3) for t in top])
    if n == 0:  # the step-by-step story on "How it works" uses this photo and its real numbers
        im, m = outline(f); m = (m - m.min()) / np.ptp(m); a = Image.fromarray((np.clip((m - .35) / .3, 0, 1) * 255).astype(np.uint8)).resize(im.size, Image.BICUBIC); im.putalpha(a); im.crop(a.getbbox()).save(demo / "story-cut.webp", quality=88)
        json.dump(dict(photo=f"/demo/{f}", cut="/demo/story-cut.webp", name=by[pid]["name"], bars=[round(float(x), 2) for x in np.abs(v) / np.abs(v).max()], list=[dict(name=by[p]["name"], photo=by[p]["photos"][0], score=round(max(0, t), 2)) for p, t in top]), open(demo / "story.json", "w"))
pid, name, kind, about, area, photos, found = TOUR
files, f = [save(pid, k, "tour-") for k in photos], save(pid, found, "tour-"); v = vector(f); mine, other = max(float(vector(x) @ v) for x in files), float((V @ v).max())
need = [c for c in res["cuts"]["Cats" if kind == "cat" else "Dogs"] if c["pets"] >= 100][0]["strong"]  # still clear with 100 stored pets of this kind
print("tour:", name, round(mine, 3), "closest other pet", round(other, 3), "needs", round(need, 3)); assert mine >= need and mine - other > .1, "the tour pet is not a clear match"
json.dump(dict(name=name, kind=kind, about=about, area=area, photos=[f"/demo/{x}" for x in files], found=f"/demo/{f}"), open(demo / "tour.json", "w"))
json.dump(samples, open(demo / "samples.json", "w")); json.dump(check, open(demo / "parity.json", "w"))
R = res["report"]; steps = [("Colour only", "Colour only"), ("Ready-made model", "Ready-made model"), ("Our photo check", "Website file")]
json.dump(dict(rows=[dict(kind=n, pets=R[n]["Website file"]["pets"], steps=[dict(label=l, **{k: R[n][s][k] for k in ("top5", "low", "high")}) for l, s in steps]) for n in ("Cats", "Dogs")], note="The background was hidden, so only the animal counts. Many photos of one pet were taken on the same day, so real searches will be harder."), open(demo / "results.json", "w"))
