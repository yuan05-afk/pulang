"""The find-me check: from an owner's own photos, say how easily a stranger's photo would find the pet.

python find_me_check.py <crops folder> <photo-check.onnx> <output folder>
Each saved photo must look more like the pet's other photos than like any pet in a crowd. The gap for the weakest photo is the score.
The crowd and the two limits come from the middle group of rescuers. The test group only reports how well the levels hold.
"""
import json, os, pathlib, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import KINDS, Photos, model_input
src, model, out = sys.argv[1:4]; keep = f"{out}/held-out-vectors.npz"

if not os.path.exists(keep):
    import onnxruntime as ort
    from PIL import Image
    D = Photos(src); o = ort.SessionOptions(); o.intra_op_num_threads = 2; net = ort.InferenceSession(model, o, providers=["CPUExecutionProvider"]); i = np.where(D.main & (D.split != "train"))[0]
    job = lambda b: net.run(None, {"photo": np.stack([model_input(Image.fromarray(p[..., :3]), p[..., 3]) for p in D.pixels(b)])})[0]
    V = np.concatenate(list(ThreadPoolExecutor(3).map(job, [i[k:k + 24] for k in range(0, len(i), 24)]))); np.savez(keep, V=V, pet=D.pet[i], kind=D.kind[i], split=D.split[i], H=D.H[i])
z = np.load(keep); V, pet, kind, split, H = (z[k] for k in ("V", "pet", "kind", "split", "H")); r = np.random.default_rng(5)

def pets(which, s):
    """For each pet: one hidden photo, taken by the stranger, and up to three photos its owner saved. Copies of the hidden photo are left out."""
    rows = []; I = np.where((split == which) & (kind == s))[0]; g = np.random.default_rng(1)
    for k in np.unique(pet[I]):
        i = I[pet[I] == k]; c = g.choice(i); rest = [j for j in i if j != c and (H[j] != H[c]).sum() > 10]
        if rest: rows.append((k, c, g.permutation(rest)[:3]))
    return rows
def places(P, most, only=None):
    """Where the right pet lands when every owner saved up to `most` photos."""
    own = [p[2][:most] for p in P]; at = np.concatenate([[n] * len(o) for n, o in enumerate(own)]); S = V[[p[1] for p in P]] @ V[np.concatenate(own)].T; M = np.full((len(P), len(P)), -9.); np.maximum.at(M.T, at, S.T)
    d = 1 + (M > np.diag(M)[:, None]).sum(1); return d if only is None else d[only]
def gap(own, crowd): O = V[own] @ V[own].T; np.fill_diagonal(O, -1); return (O.max(1) - (V[own] @ crowd.T).max(1)).min()
def rate(x):
    b = [np.mean(r.choice(x, len(x))) for _ in range(1000)]; return dict(pets=len(x), rate=round(float(np.mean(x)), 3), low=round(float(np.quantile(b, .025)), 3), high=round(float(np.quantile(b, .975)), 3))

result, blob = {}, []
for s, n in KINDS:
    I = np.where((split == "val") & (kind == s))[0]; one = np.array([r.choice(I[pet[I] == k]) for k in np.unique(pet[I])]); C8 = np.clip(np.round(V[one] * 256), -127, 127).astype(np.int8); C = C8 / 256  # as the website stores it
    A = pets("val", s); g = np.array([gap(p[2], C[pet[one] != p[0]]) for p in A if len(p[2]) > 1]); limits = [float(x) for x in np.quantile(g, [1 / 3, 2 / 3])]
    T = pets("test", s); d = places(T, 3); two = np.array([len(p[2]) > 1 for p in T]); level = np.digitize([gap(p[2], C) if len(p[2]) > 1 else 0 for p in T], limits); three = np.array([len(p[2]) == 3 for p in T])
    key = n[:-1].lower(); result[key] = dict(crowd=len(one), limits=[round(x, 4) for x in limits], levels={name: dict(first_five=rate(d[two & (level == m)] <= 5), first=rate(d[two & (level == m)] == 1)) for m, name in enumerate(("hard", "fair", "easy"))},
        photos_saved={k: rate(places(T, k, three) <= 5) for k in (1, 2, 3)}); blob.append(C8); print(n, json.dumps(result[key], indent=1))
np.concatenate(blob).tofile(f"{out}/crowd.bin"); json.dump(result, open(f"{out}/find-me.json", "w"), indent=1); print("crowd file KB", os.path.getsize(f"{out}/crowd.bin") // 1024)
