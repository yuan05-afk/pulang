"""Retrain the photo check itself on cropped animals, with the background removed or swapped so it cannot help.

python train_model.py <crops folder> <output folder> [epochs] [name] [weights to continue from]
With weights to continue from, every second batch is made of lookalikes: pets that model finds hard to tell apart.
Same rescuer split as first-version/train_and_test.py: 70% training, 15% for choosing, 15% test. Photos from the competition's second
photo folder are added to training only, and never if their rescuer or one of their photos is in the other two parts.
The best epoch is chosen on the middle part. export_model.py scores the test part.
"""
import json, pathlib, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np, torch, torch.nn.functional as T
from transformers import Dinov2Model
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import KINDS, Photos, ranks, summary

src, out = sys.argv[1:3]; epochs = int(sys.argv[3]) if len(sys.argv) > 3 else 12; tag = sys.argv[4] if len(sys.argv) > 4 else "model"; earlier = sys.argv[5] if len(sys.argv) > 5 else None
torch.manual_seed(0); rng = np.random.default_rng(0); dev = "cuda"; torch.backends.cuda.matmul.allow_tf32 = True
torch.cuda.set_per_process_memory_fraction(.9)  # stop with an error instead of spilling into normal memory, which is many times slower
FROZEN, PIECE = 5, 45  # the first layers see edges and textures and stay as they are; photos go through 45 at a time

D = Photos(src); N, pet, rescuer, kind, H, split = D.n, D.pet, D.rescuer, D.kind, D.H, D.split

# the same photo in two listings: join them in training, and keep them out of training if the other copy is held out
bits = torch.tensor(H, dtype=torch.float32, device=dev) * 2 - 1; near = []
for i in range(0, N, 2048): m = bits[i:i + 2048] @ bits.T; r, c = torch.where(m >= 56); near.append(torch.stack([r + i, c, m[r, c].long()], 1).cpu().numpy())
near = np.concatenate(near); near = near[near[:, 0] < near[:, 1]]; near = near[pet[near[:, 0]] != pet[near[:, 1]]]; close = near[near[:, 2] >= 60, :2]; near = near[:, :2]; del bits
held = split != "train"; leak = {pet[i] for p in near for i, j in (p, p[::-1]) if not held[i] and held[j]}
root = {p: p for p in np.unique(pet)}
def find(p):
    while root[p] != p: root[p] = root[root[p]]; p = root[p]
    return p
for i, j in close:
    if not held[i] and not held[j]: root[find(pet[i])] = find(pet[j])
use = ~held & ~np.isin(pet, list(leak)); same = np.array([find(p) for p in pet])
groups = {}
for i in np.where(use)[0]: groups.setdefault(same[i], []).append(i)
groups = {k: np.array(v) for k, v in groups.items() if len(v) > 1}; ids = np.array(list(groups)); of = {k: (rescuer[groups[k][0]], kind[groups[k][0]]) for k in ids}
by = {}
for k in ids: by.setdefault(of[k], []).append(k)
print(f"{N} photos; training on {sum(map(len, groups.values()))} photos of {len(ids)} pets; left out as copies of held-out photos: {len(leak)} pets", flush=True)

class Net(torch.nn.Module):
    def __init__(s, base="facebook/dinov2-small", dim=192):
        super().__init__(); s.body = Dinov2Model.from_pretrained(base); s.head = torch.nn.Linear(2 * s.body.config.hidden_size, dim, bias=False)
    def start(s, x):
        h = s.body.embeddings(x)
        for l in s.body.encoder.layer[:FROZEN]: h = l(h); h = h[0] if isinstance(h, tuple) else h
        return h
    def finish(s, h):
        for l in s.body.encoder.layer[FROZEN:]: h = l(h); h = h[0] if isinstance(h, tuple) else h
        h = s.body.layernorm(h); return T.normalize(s.head(T.normalize(torch.cat([h[:, 0], h[:, 1:].mean(1)], 1), dim=1)), dim=1)
    def forward(s, x): return s.finish(s.start(x))

mean, std = (torch.tensor(v, device=dev).view(1, 3, 1, 1) for v in ([.485, .456, .406], [.229, .224, .225]))
def fetch(i): return torch.from_numpy(D.pixels(i)).to(dev).permute(0, 3, 1, 2).float() / 255
def plain(x, hide=True): x = T.interpolate(x, 224, mode="bilinear", antialias=True, align_corners=False); m = (x[:, 3:] > .5).float(); return ((x[:, :3] * m + .5 * (1 - m) if hide else x[:, :3]) - mean) / std

def augment(x):
    n = len(x); r = lambda lo, hi, *s: torch.rand(n, *s, device=dev) * (hi - lo) + lo
    s, t = r(.62, 1.05), r(-.26, .26); th = torch.stack([torch.stack([s * t.cos(), -s * t.sin() * r(.9, 1.1), r(-1, 1) * (1.05 - s) * .8], 1), torch.stack([s * t.sin() * r(.9, 1.1), s * t.cos() * r(.85, 1.15), r(-1, 1) * (1.05 - s) * .8], 1)], 1)
    x = T.grid_sample(x, T.affine_grid(th, (n, 4, 224, 224), align_corners=False), align_corners=False, padding_mode="zeros"); c, m = x[:, :3], (x[:, 3:] > .5).float()
    c = c * r(.65, 1.35, 1, 1, 1) * r(.88, 1.12, 3, 1, 1); g = c.mean((2, 3), keepdim=True); c = (c - g) * r(.7, 1.3, 1, 1, 1) + g; l = c.mean(1, keepdim=True); c = ((c - l) * r(.6, 1.3, 1, 1, 1) + l).clamp(0, 1)
    soft = T.interpolate(T.interpolate(c, 72, mode="bilinear", antialias=True), 224, mode="bilinear"); c = torch.where(r(0, 1, 1, 1, 1) < .25, soft, c)
    pick = r(0, 1, 1, 1, 1); other = c.roll(1, 0).flip(3) if n > 1 else c
    back = torch.where(pick < .55, torch.full_like(c, .5), torch.where(pick < .75, other, torch.where(pick < .88, r(0, 1, 3, 1, 1).expand_as(c), c)))
    return (c * m + back * (1 - m) - mean) / std

def batches(pets=60, each=3):
    """Half the pets are drawn at random, half come in groups from one rescuer: same room, similar animals, harder to tell apart."""
    order = rng.permutation(ids); many = [v for v in by.values() if len(v) > 2]
    for b in range(0, len(order) - pets // 2, pets // 2):
        p = list(order[b:b + pets // 2])
        while len(p) < pets: v = many[rng.integers(len(many))]; p += list(rng.choice(v, min(len(v), 6), replace=False))
        p = list(dict.fromkeys(p)); i = [rng.choice(groups[k], each, replace=len(groups[k]) < each) for k in p]; yield np.concatenate(i), np.repeat(np.arange(len(p)), each)

def lookalikes(net, size=6, near=15):
    """Endless batches of small groups that look alike. Very close pets of one rescuer are skipped: they are often one animal listed twice."""
    i = np.concatenate([groups[k] for k in ids]); own = np.repeat(np.arange(len(ids)), [len(groups[k]) for k in ids]); E = torch.tensor(embed(net, i), device=dev)
    C = T.normalize(torch.zeros(len(ids), E.shape[1], device=dev).index_add_(0, torch.tensor(own, device=dev), E), dim=1); S = C @ C.T; S.fill_diagonal_(-1)
    home = torch.tensor(np.unique([of[k][0] for k in ids], return_inverse=True)[1], device=dev); S[(home[:, None] == home[None]) & (S > .9)] = -1; best = S.topk(near, 1); hard = best.indices.cpu().numpy()
    print(f"lookalikes: the nearest other pet scores {best.values[:, 0].median().item():.2f} on average", flush=True); del E, C, S
    while True:
        p = []
        for a in rng.permutation(len(ids))[:60 // size]: p += [a, *rng.choice(hard[a], size - 1, replace=False)]
        p = list(dict.fromkeys(p)); yield np.concatenate([rng.choice(groups[ids[k]], 3, replace=len(groups[ids[k]]) < 3) for k in p]), np.repeat(np.arange(len(p)), 3)

def mixed(plain_batches, hard):
    for n, b in enumerate(plain_batches): yield next(hard) if n % 2 else b

def ahead(it):
    """Read the next photos from disk while the card is busy."""
    with ThreadPoolExecutor(1) as pool:
        load = lambda: next(((torch.from_numpy(D.pixels(i)), y) for i, y in it), None); job = pool.submit(load)
        while (b := job.result()) is not None: job = pool.submit(load); yield b

def embed(net, i, hide=True):
    o = []
    with torch.no_grad(), torch.autocast(dev, torch.float16):
        for k in range(0, len(i), 128): o.append(net(plain(fetch(i[k:k + 128]), hide)).float().cpu().numpy())
    return np.concatenate(o)

def evaluate(net, which, hide=True):
    res = {}
    for s, n in KINDS:
        q, g = D.task(which, s); i = np.unique(np.concatenate([q, g])); E = embed(net, i, hide); at = np.full(N, -1); at[i] = np.arange(len(i))
        res[n] = summary(ranks(*D.per_pet(E[at[q]] @ E[at[g]].T, q, g)))
    return res

if __name__ == "__main__":
    net = Net().to(dev); hard = None; gentle = 1.
    if earlier: net.load_state_dict(torch.load(earlier)); net.eval(); hard = lookalikes(net); gentle = .35
    for n, p in net.body.named_parameters():
        if n.startswith("embeddings") or ("layer." in n and int(n.split("layer.")[1].split(".")[0]) < FROZEN): p.requires_grad_(False)
    depth = len(net.body.encoder.layer) if hasattr(net.body.encoder, "layer") else 12
    layer = lambda n: int(n.split("layer.")[1].split(".")[0]) if "layer." in n else depth
    params = [dict(params=[p], lr=gentle * 6e-5 * .8 ** (depth - 1 - min(layer(n), depth - 1)), weight_decay=.05 if p.ndim > 1 else 0) for n, p in net.body.named_parameters() if p.requires_grad] + [dict(params=net.head.parameters(), lr=gentle * 1e-3, weight_decay=.01)]
    opt = torch.optim.AdamW(params); base = [g["lr"] for g in opt.param_groups]; per = len(ids) // 30; total = epochs * per; scale = torch.amp.GradScaler(dev); step = 0; best = (-1, None); t0 = time.time()
    slow = {k: v.detach().clone() for k, v in net.state_dict().items()}
    if earlier: net.eval(); r = evaluate(net, "val"); print(f"start: choosing part: dogs {r['Dogs']['top1']:.3f}/{r['Dogs']['top5']:.3f} cats {r['Cats']['top1']:.3f}/{r['Cats']['top5']:.3f}", flush=True)
    for e in range(epochs):
        net.train(); run = 0
        for x, y in ahead(mixed(batches(), hard) if hard else batches()):
            f = min(1, step / 150) * .5 * (1 + np.cos(np.pi * min(1, step / total)))
            for g, l in zip(opt.param_groups, base): g["lr"] = l * f
            y = torch.tensor(y, device=dev); x = augment(x.to(dev).permute(0, 3, 1, 2).float() / 255); opt.zero_grad()
            # the loss compares all photos of the batch, but memory only has to hold one piece: numbers first, then one piece at a time with its share of the gradient
            with torch.no_grad(), torch.autocast(dev, torch.float16): parts = [net.start(p) for p in x.split(PIECE)]; z = torch.cat([net.finish(p) for p in parts]).float()
            z.requires_grad_(True); s = z @ z.T / .06; eye = torch.eye(len(z), dtype=bool, device=dev); s = s.masked_fill(eye, -1e4); pos = (y[:, None] == y[None]) & ~eye
            loss = (-(torch.log_softmax(s, 1) * pos).sum(1) / pos.sum(1)).mean(); loss.backward()
            for p, g in zip(parts, z.grad.split(PIECE)):
                with torch.autocast(dev, torch.float16): v = net.finish(p)
                scale.scale((v.float() * g).sum()).backward()
            scale.unscale_(opt); torch.nn.utils.clip_grad_norm_([p for p in net.parameters() if p.requires_grad], 1.); scale.step(opt); scale.update(); step += 1; run += loss.item()
            with torch.no_grad(): d = min(.995, (step + 1) / (step + 10)); [slow[k].mul_(d).add_(v, alpha=1 - d) if v.is_floating_point() else slow[k].copy_(v) for k, v in net.state_dict().items()]
            if step in (10, 50, 200): print(f"  step {step} of {total}, loss {loss.item():.2f}, {(time.time() - t0) / step:.2f} s a step, memory {torch.cuda.max_memory_allocated() / 1e9:.1f} GB", flush=True)
        keep = {k: v.detach().clone() for k, v in net.state_dict().items()}; net.load_state_dict(slow); net.eval(); r = evaluate(net, "val"); m = (r["Dogs"]["top5"] + r["Cats"]["top5"] + r["Dogs"]["top1"] + r["Cats"]["top1"]) / 4
        print(f"epoch {e + 1} loss {run / per:.3f} choosing part: dogs {r['Dogs']['top1']:.3f}/{r['Dogs']['top5']:.3f} cats {r['Cats']['top1']:.3f}/{r['Cats']['top5']:.3f} {time.time() - t0:.0f} s", flush=True)
        if m > best[0]: best = (m, e + 1); torch.save({k: v.cpu() for k, v in slow.items()}, f"{out}/{tag}.pt")
        torch.save({k: v.cpu() for k, v in slow.items()}, f"{out}/{tag}-{e + 1}.pt")
        net.load_state_dict(keep)
    print(f"kept epoch {best[1]}")
