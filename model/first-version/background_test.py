"""Is the photo check looking at the pet, or at the place? Same unseen pets, scored on whole photo, pet only, background only.

python background_test.py <competition.zip> <model.onnx> <u2netp.onnx> <folder with emb*.npz, head.npz> <1 dogs | 2 cats> [pets]
"""
import glob, io, json, pathlib, sys, zipfile
import numpy as np, onnxruntime as ort
from PIL import Image
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from embed import MEAN, STD

zpath, model, cutter, src, species = sys.argv[1:6]; species = int(species); limit = int(sys.argv[6]) if len(sys.argv) > 6 else 300
opt = ort.SessionOptions(); opt.intra_op_num_threads = 4
dino, cut = (ort.InferenceSession(m, opt, providers=["CPUExecutionProvider"]) for m in (model, cutter))
D = [np.load(f) for f in sorted(glob.glob(f"{src}/emb*.npz"))]; pet, photo, kind, H = (np.concatenate([d[k] for d in D]) for k in ("pet", "photo", "type", "H"))
head = np.load(f"{src}/head.npz"); W = head["W"]; rng = np.random.default_rng(3); z = zipfile.ZipFile(zpath)

pairs = []
for p in rng.permutation(np.unique(pet[(kind == species) & np.isin(pet, head["test_pets"])])):
    i = rng.permutation(np.where(pet == p)[0]); far = [j for j in i[1:] if (H[j] != H[i[0]]).sum() > 10]
    if far: pairs.append((p, photo[i[0]], photo[far[0]]))
    if len(pairs) == limit: break

def three(p, k):
    im = Image.open(io.BytesIO(z.read(f"petfinder-adoption-prediction/train_images/{p}-{k}.jpg"))).convert("RGB")
    a = np.asarray(im.resize((224, 224), Image.BICUBIC), np.float32) / 255
    b = np.asarray(im.resize((320, 320), Image.BILINEAR), np.float32) / 255; b = ((b / b.max() - MEAN) / STD).transpose(2, 0, 1)[None]
    m = cut.run(None, {cut.get_inputs()[0].name: b})[0][0, 0]; m = (m - m.min()) / (np.ptp(m) + 1e-6)
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((224, 224)), np.float32)[..., None] / 255; m = (m > .5).astype(np.float32)
    x = np.stack([a, a * m + .5 * (1 - m), a * (1 - m) + .5 * m]); o = dino.run(None, {dino.get_inputs()[0].name: ((x - MEAN) / STD).transpose(0, 3, 1, 2)})[0]
    f = np.concatenate([o[:, 0], o[:, 1:].mean(1)], 1); f /= np.linalg.norm(f, axis=1, keepdims=True); v = f @ W.T
    return v / np.linalg.norm(v, axis=1, keepdims=True), m.mean()

Q, G, area = [], [], []
for p, i, j in pairs:
    q, a1 = three(p, i); g, a2 = three(p, j); Q.append(q); G.append(g); area += [a1, a2]
Q, G, area = np.array(Q), np.array(G), np.array(area).reshape(-1, 2); ok = ((area > .05) & (area < .9)).all(1)
print({1: "Dogs", 2: "Cats"}[species], "pets", len(pairs), "with a usable cut-out", int(ok.sum()), "| one stored photo per pet")
Q, G = Q[ok], G[ok]; n = len(Q); saved = {"pets": n}
for name, k in (("whole photo", 0), ("pet only", 1), ("background only", 2)):
    S = Q[:, k] @ G[:, k].T; r = 1 + (S > np.diag(S)[:, None]).sum(1); saved[name] = round(float(np.mean(r <= 5)), 2); print(f"  {name:16s} first {np.mean(r == 1):.2f}  top five {np.mean(r <= 5):.2f}")
json.dump(saved, open(f"{src}/background{species}.json", "w"))
print(f"  chance           first {1 / n:.3f}  top five {5 / n:.3f}")
