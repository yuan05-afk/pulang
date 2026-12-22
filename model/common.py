"""Shared by training, testing and the demo builder: the photos, the rescuer split, the search task and the scores."""
import glob, os
import numpy as np
from PIL import Image

MEAN = np.array([.485, .456, .406], np.float32); STD = np.array([.229, .224, .225], np.float32)
KINDS = ((1, "Dogs"), (2, "Cats")); SIZES = [10, 25, 50, 100, 200, 350]  # more stored pets means better chance lookalikes, so cut-offs depend on this

def model_input(crop, mask):
    """What the model sees: a 224x224 crop of the animal on plain grey. web/src/lib/worker.ts does the same."""
    x = np.asarray(crop.resize((224, 224), Image.BILINEAR), np.float32) / 255; m = (np.asarray(Image.fromarray(mask).resize((224, 224), Image.BILINEAR)) > 127)[..., None]
    return ((np.where(m, x, .5) - MEAN) / STD).transpose(2, 0, 1).astype(np.float32)

class Photos:
    def __init__(s, src):
        files = sorted(glob.glob(f"{src}/block*.npz")); parts = [{k: z[k] for k in ("H", "ok", "part", "pet", "photo", "type", "rescuer", "core")} for z in map(np.load, files)]
        s.H, s.ok, s.part, s.pet, s.photo, s.kind, s.rescuer, core = (np.concatenate([p[k] for p in parts]) for k in ("H", "ok", "part", "pet", "photo", "type", "rescuer", "core")); s.n = len(s.pet)
        if not os.path.exists(f"{src}/done"):  # one flat file, read from disk piece by piece, keeps memory low
            big = np.lib.format.open_memmap(f"{src}/all.npy", "w+", np.uint8, (s.n, 256, 256, 4)); at = 0
            for f in files: z = np.load(f); P, M = z["P"], z["M"]; big[at:at + len(P), ..., :3] = P; big[at:at + len(P), ..., 3] = M; at += len(P)
            big.flush(); del big; open(f"{src}/done", "w").close()
        s.X = np.load(f"{src}/all.npy", mmap_mode="r"); s.main = (s.part == "train") & (core == 1)
        names = np.unique(s.rescuer[s.main]); np.random.default_rng(0).shuffle(names); a, b = int(.7 * len(names)), int(.85 * len(names))
        where = dict(zip(names, ["train"] * a + ["val"] * (b - a) + ["test"] * (len(names) - b))); s.split = np.array([where.get(r, "train") for r in s.rescuer])
    def pixels(s, i): i = np.asarray(i); o = np.argsort(i); x = np.empty((len(i), 256, 256, 4), np.uint8); x[o] = s.X[i[o]]; return x
    def task(s, which, species):
        """One photo of each pet searches the other photos of all pets. Copies of the search photo, and pets listed twice, are left out."""
        r = np.random.default_rng(1); idx = np.where(s.main & (s.split == which) & (s.kind == species))[0]; q, g = [], []
        for k in np.unique(s.pet[idx]):
            i = idx[s.pet[idx] == k]; c = r.choice(i); rest = [j for j in i if j != c and (s.H[j] != s.H[c]).sum() > 10]
            if rest: q.append(c); g += rest
        q, g = np.array(q), np.array(g); d = (s.H[q][:, None] != s.H[g][None]).sum(2); other = s.pet[q][:, None] != s.pet[g][None]
        twice = list(set(s.pet[q][((d <= 4) & other).any(1)])); return q[~np.isin(s.pet[q], twice)], g[~np.isin(s.pet[g], twice)]
    def per_pet(s, S, q, g):
        """Best score of every search photo against every pet, and which column is the right pet."""
        u, at = np.unique(s.pet[g], return_inverse=True); M = np.full((len(q), len(u)), -9., np.float32); np.maximum.at(M.T, at, S.T); return M, np.searchsorted(u, s.pet[q])

def ranks(M, t): return 1 + (M > M[np.arange(len(t)), t][:, None]).sum(1)
def summary(r):
    b = [np.mean(r[j] <= 5) for j in np.random.default_rng(0).integers(0, len(r), (1000, len(r)))]
    return dict(pets=len(r), top1=round(float(np.mean(r == 1)), 4), top5=round(float(np.mean(r <= 5)), 4), low=round(float(np.quantile(b, .025)), 4), high=round(float(np.quantile(b, .975)), 4))
def tops(M, t, k, rounds=20):
    """Best score a stranger gets when k pets are stored and the right one is not among them."""
    M = M.copy(); M[np.arange(len(t)), t] = np.nan; r = np.random.default_rng(7); return np.concatenate([np.nanmax(M[:, r.choice(M.shape[1], min(k, M.shape[1]), replace=False)], 1) for _ in range(rounds)])
