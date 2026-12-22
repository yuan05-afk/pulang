"""Train the small matching head and test it on pets and rescuers it has never seen.

python train_and_test.py <folder with emb*.npz> <output folder>
Rescuers are split 70/15/15. The head learns on the first part, cut-offs come from the second, results from the third.
"""
import glob, json, sys
import numpy as np, torch

src, out = sys.argv[1:3]
parts = [np.load(f) for f in sorted(glob.glob(f"{src}/emb*.npz"))]
D = {k: np.concatenate([p[k] for p in parts]) for k in parts[0].files}
F, H, C, pet, rescuer, kind = D["F"], D["H"], D["C"], D["pet"], D["rescuer"], D["type"]
torch.manual_seed(0); rng = np.random.default_rng(0)

names = np.unique(rescuer); rng.shuffle(names); a, b = int(.7 * len(names)), int(.85 * len(names))
part_of = dict(zip(names, ["train"] * a + ["val"] * (b - a) + ["test"] * (len(names) - b)))
split = np.array([part_of[r] for r in rescuer])

def train():
    m = split == "train"; X = torch.tensor(F[m]); y = torch.tensor(np.unique(pet[m], return_inverse=True)[1])
    groups = [torch.where(y == k)[0] for k in range(int(y.max()) + 1)]; groups = [g for g in groups if len(g) > 1]
    W = torch.nn.Linear(F.shape[1], 192, bias=False); opt = torch.optim.AdamW(W.parameters(), 1e-3, weight_decay=.05)
    for _ in range(900):
        i = torch.cat([groups[k] for k in torch.randperm(len(groups))[:160]]); t = y[i]
        z = torch.nn.functional.normalize(W(torch.nn.functional.dropout(X[i], .2)), dim=1)
        s = z @ z.T / .07; s.fill_diagonal_(-1e9)
        pos = (t[:, None] == t[None]) & ~torch.eye(len(i), dtype=bool)
        loss = -(torch.log_softmax(s, 1) * pos).sum(1) / pos.sum(1)
        opt.zero_grad(); loss.mean().backward(); opt.step()
    return W.weight.detach().numpy()

W = train(); G = F @ W.T; G /= np.linalg.norm(G, axis=1, keepdims=True)
apart = lambda q, g: (H[q][:, None] != H[g][None]).sum(2)

def task(which, species):
    """One photo of each pet searches the other photos of all pets. Copies of the search photo are removed."""
    r = np.random.default_rng(1); idx = np.where((split == which) & (kind == species))[0]; qi, gi = [], []
    for k in np.unique(pet[idx]):
        i = idx[pet[idx] == k]; q = r.choice(i); rest = [j for j in i if j != q and (H[j] != H[q]).sum() > 10]
        if rest: qi.append(q); gi += rest
    qi, gi = np.array(qi), np.array(gi); d = apart(qi, gi); other = pet[qi][:, None] != pet[gi][None]
    twice = set(pet[qi][((d <= 4) & other).any(1)])  # same photo under two listings: not a fair test
    keep = ~np.isin(pet[qi], list(twice)); qi = qi[keep]; gi = gi[~np.isin(pet[gi], list(twice))]
    return qi, gi, len(twice)

def per_pet(S, gi):
    u, at = np.unique(pet[gi], return_inverse=True); M = np.full((len(S), len(u)), -9., np.float32)
    np.maximum.at(M.T, at, S.T); return u, M

def measure(qi, gi, S, cut=None):
    u, M = per_pet(S, gi); t = np.searchsorted(u, pet[qi]); n = len(qi); true = M[np.arange(n), t]
    rank = 1 + (M > true[:, None]).sum(1); X = M.copy(); X[np.arange(n), t] = -9; false_top = X.max(1)
    home = {k: rescuer[gi][pet[gi] == k][0] for k in u}; same = np.array([home[k] for k in u])[None] == rescuer[qi][:, None]
    mates = np.where(same, M, -9); mates[np.arange(n), t] = -9; has = (mates > -9).any(1)
    boot = [np.mean(rank[i] <= 5) for i in rng.integers(0, n, (1000, n))]
    res = dict(pets=n, top1=np.mean(rank == 1), top5=np.mean(rank <= 5), low=np.quantile(boot, .025), high=np.quantile(boot, .975),
               beats_same_rescuer=np.mean(true[has] > mates[has].max(1)), same_rescuer_searches=int(has.sum()))
    if cut: res |= dict(found_strong=np.mean((rank == 1) & (true >= cut["strong"])), wrong_strong=np.mean(false_top >= cut["strong"]),
                        found_shown=np.mean((rank <= 5) & (true >= cut["min"])), nothing_shown_when_absent=np.mean(false_top < cut["min"]))
    return {k: round(float(v), 4) for k, v in res.items()}, false_top, rank

SIZES = [10, 25, 50, 100, 200, 350]  # the more pets stored, the higher the best stranger scores, so cut-offs depend on this

def strangers(qi, gi, S):
    """Best score of every search photo against every other pet; its own pet is left out."""
    u, M = per_pet(S, gi); M[np.arange(len(qi)), np.searchsorted(u, pet[qi])] = np.nan; return M

def tops(M, k, rounds=20):
    r = np.random.default_rng(7); return np.concatenate([np.nanmax(M[:, r.choice(M.shape[1], k, replace=False)], 1) for _ in range(rounds)])

report = {}; cuts = {}
for s, name in ((1, "Dogs"), (2, "Cats")):  # one pair of cut-offs per kind, because lookalike dogs score higher than lookalike cats
    q, g, _ = task("val", s); M = strangers(q, g, G[q] @ G[g].T)
    cuts[name] = [dict(pets=k, strong=float(np.quantile(t := tops(M, k), .95)), min=float(np.quantile(t, .8))) for k in SIZES]
for s, name in ((1, "Dogs"), (2, "Cats")):
    qi, gi, twice = task("test", s); report[name] = {"listed_twice_removed": twice, "gallery_photos": len(gi)}
    for label, S in (("random", rng.random((len(qi), len(gi)))), ("colour", C[qi] @ C[gi].T), ("photo copy check", 1 - apart(qi, gi) / 64), ("DINOv2 alone", F[qi] @ F[gi].T), ("DINOv2 + head", G[qi] @ G[gi].T)):
        if label == "DINOv2 + head":
            M = strangers(qi, gi, S); report[name]["false alarms by pets stored"] = {c["pets"]: round(float(np.mean(tops(M, c["pets"]) >= c["strong"])), 3) for c in cuts[name]}; print(name, "false very close matches by pets stored", report[name]["false alarms by pets stored"])
        r, _, rank = measure(qi, gi, S.astype(np.float32), cuts[name][-1] if label == "DINOv2 + head" else None); report[name][label] = r; print(name, label, r, flush=True)
print("cut-offs from validation", cuts, "photos", {k: int((split == k).sum()) for k in ("train", "val", "test")})
json.dump(dict(cuts=cuts, report=report), open(f"{out}/results.json", "w"), indent=1)
np.savez(f"{out}/head.npz", W=W.astype(np.float32), test_pets=np.unique(pet[split == "test"]), )
