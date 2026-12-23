# %% [markdown]
# # Pulang: find a lost pet from one photo
#
# *Pulang* is Malay for "come home". Someone finds a pet and takes one photo. The website compares it with missing pets and shows the closest ones, or says there is no good match. Pet owners pay about RM10 a month to keep their own pet findable, and that money helps feed and treat rescue animals.
#
# **Live site:** https://pulang-pets.vercel.app  |  **Code:** https://github.com/yuan05-afk/pulang
#
# This notebook tests **the exact model file the website runs**, on pets from rescuers it never saw in training. It runs on Kaggle's free CPU, because the product itself needs no model server: the check runs on the visitor's phone.
#
# | Question | Section |
# | --- | --- |
# | Which data, and is the test fair? | 1, 2 |
# | Is the model better than simple methods? | 3 |
# | Does it look at the animal or at the room? | 4 |
# | What happens as more pets are stored? | 5 |
# | When may the site say "very close match"? | 6 |
# | Where does it fail? | 7 |
# | Try it on a photo, speed and size | 8 |
# | How was it trained? | 9 |
# | How much money could it raise? | 10 |

# %%
import os, pathlib, subprocess, sys
REPO, COMMIT = "https://github.com/yuan05-afk/pulang.git", "@COMMIT@"
CODE = pathlib.Path(os.environ.get("PULANG_CODE", "pulang"))
if not CODE.exists():
    subprocess.run(["git", "clone", "-q", REPO, str(CODE)], check=True); subprocess.run(["git", "-C", str(CODE), "checkout", "-q", COMMIT], check=True)
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", "onnxruntime==1.28.0"], check=True)
sys.path.insert(0, str(CODE / "model"))

import io, json, runpy, time, zipfile
from concurrent.futures import ThreadPoolExecutor
import matplotlib.pyplot as plt, numpy as np, onnxruntime as ort, pandas as pd, torch
from IPython.display import Markdown, display
from PIL import Image, ImageOps
from common import KINDS, Photos, model_input, ranks, summary   # the same code that trained and tested the model
from crop_pets import crop, cut_input, rows_of

INK, TEXT, GREY, GREEN = "#111111", "#555b60", "#b4b9be", "#5b9332"
plt.rcParams.update({"font.size": 11, "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": "#c9cdd1", "axes.labelcolor": TEXT, "xtick.color": TEXT, "ytick.color": INK, "axes.titlelocation": "left", "axes.titleweight": "bold", "figure.dpi": 110})
print("numpy", np.__version__, "| pandas", pd.__version__, "| onnxruntime", ort.__version__, "| torch", torch.__version__, "|", os.cpu_count(), "processors")

# %% [markdown]
# ## 1. The data, and what we use
#
# The model has one job: tell whether two photos show **the same animal**. The Adoption Prediction data can teach that, because two photos of one single-pet listing show one animal. So we use listings of **one** pet with **two or more** photos.
#
# We do not use the Pawpularity photos (they are not linked to a pet) or the adoption speed (it says nothing about identity). Breed, colour and age are used only in the comparison in section 3 and the error report in section 7. The PetFinder.my website was never read or queried.

# %%
class Files:
    """Reads the competition files from Kaggle's folder, or from the downloaded zip."""
    def __init__(s):
        places = [pathlib.Path(p) for p in (os.environ.get("PULANG_DATA", ""), "/kaggle/input/competitions/petfinder-ai-fur-good", "/kaggle/input/petfinder-ai-fur-good") if p]
        s.at = next(p for p in places if p.exists()); s.zip = zipfile.ZipFile(s.at) if s.at.is_file() else None
    def read(s, name): return s.zip.read(name) if s.zip else (s.at / name).read_bytes()
    def namelist(s):
        if s.zip: return s.zip.namelist()
        return [f"petfinder-adoption-prediction/{p}_images/{f.name}" for p in ("train", "test") for f in os.scandir(s.at / f"petfinder-adoption-prediction/{p}_images")]

files = Files(); table = lambda name: pd.read_csv(io.BytesIO(files.read(f"petfinder-adoption-prediction/{name}")))
rows = pd.DataFrame(rows_of(files), columns=["part", "pet", "photo", "kind", "rescuer", "core"]); info = table("train/train.csv").set_index("PetID")
listed = pd.concat([table("train/train.csv"), table("test/test.csv")])
display(pd.DataFrame({"pets or listings": [len(listed), int((listed.Quantity > 1).sum()), int(((listed.Quantity == 1) & (listed.PhotoAmt < 2)).sum()), rows.pet.nunique()], "photos": [int(listed.PhotoAmt.sum()), int(listed.PhotoAmt[listed.Quantity > 1].sum()), int(listed.PhotoAmt[(listed.Quantity == 1) & (listed.PhotoAmt < 2)].sum()), len(rows)]},
    index=["All listings", "Left out: several pets in one listing", "Left out: fewer than two photos", "Used (at most 6 photos for each pet)"]))

# %% [markdown]
# ## 2. A fair test
#
# One rescuer often photographs many pets in the same room. If a rescuer were in both training and test, the model could win by recognising the sofa. So **every rescuer is in one group only**: 70% training, 15% for choosing settings, 15% test.
#
# The task copies the product. One photo of each test pet plays the finder's photo. It searches the *other* photos of all test pets. Near-identical photos and pets listed twice are left out, so the model can't win by finding a copy.

# %%
main = ((rows.part == "train") & (rows.core == 1)).to_numpy(); names = np.unique(rows.rescuer[main].to_numpy(str)); np.random.default_rng(0).shuffle(names)
a, b = int(.7 * len(names)), int(.85 * len(names)); where = {**dict.fromkeys(names[:a], "train"), **dict.fromkeys(names[a:b], "val"), **dict.fromkeys(names[b:], "test")}
rows["split"] = [where.get(r, "train") for r in rows.rescuer]
groups = rows.groupby("split").agg(rescuers=("rescuer", "nunique"), pets=("pet", "nunique"), photos=("photo", "size")).loc[["train", "val", "test"]]; groups.index = ["Training", "Choosing", "Test"]; display(groups)
seen = [set(rows.rescuer[rows.split == s]) for s in ("train", "val", "test")]; assert not (seen[0] & seen[1] or seen[0] & seen[2] or seen[1] & seen[2]); print("No rescuer is in two groups.")

held = rows[main & (rows.split != "train")].reset_index(drop=True); FEW = int(os.environ.get("PULANG_FEW", 0))
if FEW: held = held[held.pet.isin(held.groupby(["split", "kind"]).pet.unique().explode().groupby(level=[0, 1]).head(FEW))].reset_index(drop=True)  # quick trial only

# %% [markdown]
# Every photo goes through the same two steps as on the website. A small model (u2netp) finds the animal, and the picture is cropped around it.

# %%
one = ort.SessionOptions(); one.intra_op_num_threads = 1  # one photo on each processor core is faster than sharing all cores
cutter = ort.InferenceSession(str(CODE / "web/public/models/find-animal.onnx"), one, providers=["CPUExecutionProvider"]); t0 = time.time()
def open_photo(raw): return ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
def find_animal(im): return crop(im, cutter.run(None, {cutter.get_inputs()[0].name: cut_input(im)[None]})[0][0, 0])
def prepare(r):
    im = open_photo(files.read(f"petfinder-adoption-prediction/{r.part}_images/{r.pet}-{r.photo}.jpg")); g = np.asarray(im.convert("L").resize((9, 8), Image.BILINEAR), np.int16)
    c, m, ok = find_animal(im); return np.dstack([np.asarray(c, np.uint8), m]), (g[:, 1:] > g[:, :-1]).ravel(), ok
done = []
with ThreadPoolExecutor(1 if files.zip else os.cpu_count()) as pool:
    for d in pool.map(prepare, held.itertuples()):
        done.append(d)
        if len(done) % 2000 == 0: print(f"{len(done):,} photos, {(time.time() - t0) / 60:.0f} minutes", flush=True)
D = object.__new__(Photos); D.X, D.H, D.ok = (np.array([d[k] for d in done]) for k in range(3)); del done
D.pet, D.kind, D.rescuer, D.split = (held[k].to_numpy(t) for k, t in (("pet", str), ("kind", int), ("rescuer", str), ("split", str))); D.n = len(held); D.main = np.ones(D.n, bool)
print(f"{D.n:,} photos in {(time.time() - t0) / 60:.1f} minutes. A clear animal was found in {D.ok.mean():.0%}; the others keep the whole photo.")

# %%
pick = [np.where((D.split == "test") & (D.kind == k))[0][j] for k in (2, 1) for j in (0, 9, 20)]; fig, ax = plt.subplots(1, 6, figsize=(12, 2.4))
for x, i in zip(ax, pick): x.imshow(np.where(D.X[i][..., 3:] > 127, D.X[i][..., :3], 128)); x.axis("off")
fig.suptitle("What the model sees: the animal, with the room hidden", x=.125, ha="left", weight="bold"); plt.show()

# %% [markdown]
# ## 3. Is the model better than simple methods?
#
# - **Main breed and colour:** a normal search form, where the finder picks the same breed and main colour as the rescuer did.
# - **Perfect form:** both breeds, three colours, sex and fur length, all typed exactly as the rescuer typed them. No finder could do this. It shows the most a form could ever give. Ties are shared fairly in both forms.
# - **Colour only:** compares the colours of the animal.
# - **Ready-made model:** DINOv2-small, not retrained.
# - **Our photo check:** the file on the website. DINOv2-small, retrained by us and made four times smaller.

# %%
from transformers import Dinov2Model
site = ort.InferenceSession(str(CODE / "web/public/models/photo-check.onnx"), providers=["CPUExecutionProvider"]); ready = Dinov2Model.from_pretrained("facebook/dinov2-small").eval()
unit = lambda v: v / (np.linalg.norm(v, axis=1, keepdims=True) + 1e-6)
def ours(x): return site.run(None, {site.get_inputs()[0].name: x})[0]
def plain(x):
    with torch.no_grad(): h = ready(torch.from_numpy(x)).last_hidden_state; return unit(torch.cat([h[:, 0], h[:, 1:].mean(1)], 1).numpy())
def colours(i): p = D.X[i]; c = p[p[..., 3] > 127][:, :3] // 43; return np.bincount(c @ np.array([36, 6, 1]), minlength=216) ** .5
def vectors(idx, model, hide=True):
    out = []
    for k in range(0, len(idx), 16): out.append(model(np.stack([model_input(Image.fromarray(D.X[i][..., :3]), D.X[i][..., 3] if hide else np.full((256, 256), 255, np.uint8)) for i in idx[k:k + 16]])))
    return np.concatenate(out)

def search(which, species, make):
    """Best score of every finder photo against every stored pet, and which column is the right pet."""
    q, g = D.task(which, species); i = np.unique(np.concatenate([q, g])); at = np.full(D.n, -1); at[i] = np.arange(len(i)); E = make(i); return D.per_pet(E[at[q]] @ E[at[g]].T, q, g)

FACTS = ["Breed1", "Breed2", "Color1", "Color2", "Color3", "Gender", "FurLength"]
def form_filter(species, facts):
    q, g = D.task("test", species); u = np.unique(D.pet[g]); F = info.loc[u, facts].to_numpy(); Q = info.loc[D.pet[q], facts].to_numpy(); S = (Q[:, None] == F[None]).sum(2); s = S[np.arange(len(q)), np.searchsorted(u, D.pet[q])]
    better, same = (S > s[:, None]).sum(1), (S == s[:, None]).sum(1); chance = lambda k: np.clip((k - better) / same, 0, 1); b = [chance(5)[r].mean() for r in np.random.default_rng(0).integers(0, len(q), (1000, len(q)))]
    return dict(pets=len(q), top1=chance(1).mean(), top5=chance(5).mean(), low=np.quantile(b, .025), high=np.quantile(b, .975))

METHODS = {"Colour only": lambda i: unit(np.array([colours(j) for j in i])), "Ready-made model": lambda i: vectors(i, plain), "Our photo check": lambda i: vectors(i, ours)}; S, R = {}, {}; t0 = time.time()
for k, n in KINDS:
    R[n] = {"Main breed and colour": form_filter(k, ["Breed1", "Color1"]), "Perfect form": form_filter(k, FACTS)}
    for m, f in METHODS.items(): S[n, m] = search("test", k, f); R[n][m] = summary(ranks(*S[n, m]))
result = pd.concat({n: pd.DataFrame(R[n]).T for n in R}); print(f"{(time.time() - t0) / 60:.1f} minutes")
show = result.assign(**{"right pet first": result.top1.map("{:.1%}".format), "right pet in the first five": [f"{r.top5:.1%}  [{r.low:.0%} to {r.high:.0%}]" for r in result.itertuples()], "pets": result.pets.astype(int)})[["pets", "right pet first", "right pet in the first five"]]; display(show)

# %%
fig, axes = plt.subplots(1, 2, figsize=(12, 3.5), sharex=True)
for ax, n in zip(axes, R):
    m = list(R[n]); v = np.array([R[n][k]["top5"] for k in m]); e = np.array([[R[n][k]["top5"] - R[n][k]["low"], R[n][k]["high"] - R[n][k]["top5"]] for k in m]).T
    ax.barh(m, v, height=.55, color=[GREEN if k == "Our photo check" else GREY for k in m]); ax.errorbar(v, m, xerr=np.clip(e, 0, 1), fmt="none", ecolor=INK, elinewidth=1.2, capsize=3); ax.invert_yaxis()
    for y, (x, hi) in enumerate(zip(v, v + e[1])): ax.text(hi + .02, y, f"{x:.0%}", va="center", color=INK, weight="bold" if m[y] == "Our photo check" else "normal")
    ax.set_title(f"{n} ({R[n]['Our photo check']['pets']} pets to choose from)"); ax.set_xlim(0, 1.1); ax.set_xticks([0, .25, .5, .75, 1], ["0%", "25%", "50%", "75%", "100%"]); ax.tick_params(left=False)
fig.supxlabel("Right pet in the first five. Lines show 95% intervals.", color=TEXT, fontsize=11); plt.tight_layout(); plt.show()

# %% [markdown]
# **How to read this.** From a photo alone, our check beats the realistic form, the colours and the ready-made model for both species. It also beats the perfect form for dogs. **For cats the perfect form is better.** That is not a fair fight, since the "finder" there copies the rescuer's own words, but it is useful: sex, fur length and a second colour hold information that our cat model misses. Asking the finder one or two easy questions next to the photo is the clearest next improvement. The website does not do that yet.
#
# **Why these numbers can differ a little from our writeup.** The writeup and the code repository report our own test on a Windows laptop. This notebook repeats it on Kaggle with the same model file, but with other versions of Python's image and number libraries. The results land within about three points: for example 82% here and 83% there for cats.
#
# ## 4. Does it look at the animal, or at the room?
#
# Many photos of one pet were taken in one place, so a model can look clever by matching the wall. Our first version did that: with the room hidden, its cat score fell far. That is why the website hides the room, and why training swaps the backgrounds. Here the same file is tested both ways. A small gap means the room adds little.

# %%
room = {}
for k, n in KINDS: S[n, "room"] = search("test", k, lambda i: vectors(i, ours, hide=False)); room[n] = dict(zip(("room hidden (the website)", "room left in"), (R[n]["Our photo check"]["top5"], summary(ranks(*S[n, "room"]))["top5"])))
display(pd.DataFrame(room).T.rename_axis("Right pet in the first five").map("{:.1%}".format))

# %% [markdown]
# **How to read this.** For dogs the room adds only about 2 points. **For cats it adds about 8**, so with the room left in, this test would look better. We do not claim that higher number: many photos of one cat were taken in one place, and a finder's photo is taken somewhere else. Some of the gap may also come from cut-outs that lose part of the cat. This test can't separate the two, so the website hides the room and we report the lower result.
#
# ## 5. What happens as more pets are stored?
#
# More pets means more lookalikes. Here each photo searches random lists of different sizes that always contain the right pet.

# %%
fig, axes = plt.subplots(1, 2, figsize=(12, 3.4), sharey=True); rng = np.random.default_rng(1)
for ax, (_, n) in zip(axes, KINDS):
    N = S[n, "Our photo check"][0].shape[1]; sizes = [k for k in (10, 25, 50, 100, 200, 350) if k < N] + [N]
    for m, c in (("Ready-made model", "#8b9196"), ("Our photo check", GREEN)):
        better = ranks(*S[n, m]) - 1; y = [np.mean(rng.hypergeometric(better, N - 1 - better, k - 1, (200, len(better))) < 5) for k in sizes]
        ax.plot(sizes, y, color=c, lw=2, marker="o", ms=6, mec="white"); ax.text(sizes[-1] * 1.05, y[-1], f"{m}\n{y[-1]:.0%}", color=INK, va="center", fontsize=10)
    ax.set_xscale("log"); ax.set_xticks(sizes, [str(s) for s in sizes]); ax.minorticks_off(); ax.set_xlim(9, N * 3.2); ax.set_ylim(.5, 1.02); ax.set_yticks([.5, .6, .7, .8, .9, 1], ["50%", "60%", "70%", "80%", "90%", "100%"]); ax.grid(axis="y", color="#eceef0"); ax.set_axisbelow(True); ax.set_title(n); ax.set_xlabel("Pets stored")
axes[0].set_ylabel("Right pet in the first five"); plt.tight_layout(); plt.show()

# %% [markdown]
# A real list would be narrowed by area and date first, so a finder's photo would normally meet tens or hundreds of missing pets, not thousands. We have not measured lists larger than the test group.

# %% [markdown]
# ## 6. When may the site say "very close match"?
#
# A wrong "very close match" gives false hope, so this matters as much as the ranking. The hard case is a stranger whose **closest double is on the list**. The rule needs a high score *and* a clear lead over every other pet. Both limits are chosen on the choosing group. The test group only reports how well they hold.

# %%
work = pathlib.Path("limits"); work.mkdir(exist_ok=True); kept = {}
for k, n in KINDS:
    kept[f"{n} val"], kept[f"{n} val right"] = search("val", k, METHODS["Our photo check"]); kept[f"{n} test"], kept[f"{n} test right"] = S[n, "Our photo check"]
np.savez(work / "scores.npz", **kept); json.dump(dict(report={n: {} for n in R}), open(work / "results.json", "w"))
subprocess.run([sys.executable, str(CODE / "model/set_limits.py"), str(work)], check=True, capture_output=True); L = json.load(open(work / "results.json")); T = {n: L["report"][n]["limits, on the test part"] for n in R}
words = {"right_pet_shown": "Right pet stored: it is shown", "very_close_and_right": "Right pet stored: it is called very close", "nothing_shown_when_absent": "Right pet not stored: nothing is shown", "very_close_but_wrong_short_list_with_a_double": "Wrong pet called very close: its double and ten others stored", "very_close_but_wrong_every_pet_stored": "Wrong pet called very close: every pet stored"}
display(pd.DataFrame({n: {w: f"{T[n][k]:.0%}" for k, w in words.items()} for n in R}).rename_axis("On the test group")); print("Limits:", {n: dict(score=round(L["cuts"][n][-1]["strong"], 3), lead=L["lead"][n]) for n in R})

# %%
fig, axes = plt.subplots(1, 2, figsize=(12, 3.2), sharex=True); bins = np.linspace(.3, 1, 36)
for ax, n in zip(axes, R):
    M, t = S[n, "Our photo check"]; i = np.arange(len(t)); true = M[i, t]; other = M.copy(); other[i, t] = -1
    ax.hist(other.max(1), bins, color=GREY, label="Closest wrong pet"); ax.hist(true, bins, histtype="step", color=GREEN, lw=2.2, label="Right pet"); s = L["cuts"][n][-1]["strong"]; ax.axvline(s, color=INK, lw=1.2, ls="--"); ax.text(s + .008, ax.get_ylim()[1] * .97, "score needed for\n“very close”", va="top", fontsize=9, color=INK)
    ax.set_title(n); ax.set_xlabel("Score"); ax.set_ylabel("Photos"); ax.legend(frameon=False, loc="upper left", fontsize=10)
plt.tight_layout(); plt.show()

# %% [markdown]
# The two groups overlap. No single limit can separate them, which is why the site shows up to five pets, asks people to compare the markings, and lets only the owner confirm. We aimed for at most 5% wrong "very close" results. On the choosing group the limits meet that; on new rescuers the error is higher, so this still needs work.

# %% [markdown]
# ## 7. Where does it fail?
#
# The listing details show which pets are hard. Lines are 95% intervals. Many groups are compared here, so read small differences with care.

# %%
colour = table("color_labels.csv").set_index("ColorID").ColorName; breed = table("breed_labels.csv").set_index("BreedID").BreedName
def wilson(k, n, z=1.96): p = k / n; mid = (p + z * z / 2 / n) / (1 + z * z / n); half = z / (1 + z * z / n) * np.sqrt(p * (1 - p) / n + z * z / 4 / n / n); return mid - half, mid + half
fig, axes = plt.subplots(1, 2, figsize=(12, 6)); cases = {}
for ax, (k, n) in zip(axes, KINDS):
    q, g = D.task("test", k); d = info.loc[D.pet[q]].copy(); d["rank"] = ranks(*S[n, "Our photo check"]); d["q"] = q; d["stored"] = pd.Series(D.pet[g]).value_counts().loc[D.pet[q]].to_numpy(); d["ok"] = d["rank"] <= 5; cases[n] = d; one = d.Color2 == 0
    G = {f"One colour: {colour[c].lower()}": one & (d.Color1 == c) for c in d.Color1[one].value_counts().index[:4]} | {"Two or more colours": ~one, "Up to 3 months old": d.Age <= 3, "4 to 12 months": (d.Age > 3) & (d.Age <= 12), "Older than a year": d.Age > 12, "One other photo stored": d.stored == 1, "Two or more stored": d.stored > 1, "No clear animal found": ~D.ok[q]}
    G = {t: m for t, m in G.items() if m.sum() >= 15}
    for y, (t, m) in enumerate(G.items()): p = d.ok[m].mean(); lo, hi = wilson(d.ok[m].sum(), m.sum()); ax.plot([lo, hi], [y, y], color=GREY, lw=3, solid_capstyle="round"); ax.plot(p, y, "o", color=GREEN, ms=9, mec="white"); ax.text(1.03, y, f"{p:.0%}   {int(m.sum())} pets", va="center", fontsize=10, color=INK)
    ax.set_yticks(range(len(G)), list(G)); ax.invert_yaxis(); ax.axvline(d.ok.mean(), color=INK, lw=1, ls=":"); ax.set_xlim(.4, 1.0); ax.set_xticks([.4, .6, .8, 1], ["40%", "60%", "80%", "100%"]); ax.set_title(f"{n}: right pet in the first five"); ax.tick_params(left=False)
plt.tight_layout(w_pad=7); plt.show()

# %% [markdown]
# **How to read this.** Dogs of one plain brown colour are the clearest weak group: about 79%, against 89% for all dogs. Age makes little difference. For cats, the groups of one colour are too small to rank.
#
# Some misses, picked at random and not chosen by hand. Left: the finder's photo. Middle: the pet the model put first. Right: the right pet.

# %%
fig, axes = plt.subplots(4, 6, figsize=(12, 8.6)); rng = np.random.default_rng(5)
for side, (k, n) in enumerate(KINDS):
    d = cases[n]; M, t = S[n, "Our photo check"]; q, g = D.task("test", k); u = np.unique(D.pet[g]); miss = np.where(~d.ok.to_numpy())[0]
    for r, j in enumerate(rng.choice(miss, min(4, len(miss)), replace=False)):
        for c, (i, title) in enumerate(((q[j], "Finder's photo"), (g[D.pet[g] == u[M[j].argmax()]][0], "Put first"), (g[D.pet[g] == u[t[j]]][0], f"Right pet, place {d['rank'].iloc[j]}"))): x = axes[r, side * 3 + c]; x.imshow(D.X[i][..., :3]); x.set_title(title, fontsize=9, weight="normal")
for x in axes.flat: x.axis("off")
plt.tight_layout(); plt.show()

# %% [markdown]
# ## 8. Try it on any photo, and how fast it is
#
# `check` takes any picture and does what the website does. Add your own photo to the notebook and pass its path, or use the live site.

# %%
G = {n: D.task("test", k)[1] for k, n in KINDS}; V = {n: vectors(G[n], ours) for n in G}
def check(photo, kind="Dogs", few=5):
    im = open_photo(photo if isinstance(photo, bytes) else pathlib.Path(photo).read_bytes()); c, m, ok = find_animal(im); s = V[kind] @ ours(model_input(c, m)[None])[0]; best = pd.Series(s).groupby(D.pet[G[kind]]).agg(["max", "idxmax"]).sort_values("max", ascending=False)
    top, lead = best["max"].iloc[0], best["max"].iloc[0] - best["max"].iloc[1]; cut = L["cuts"][kind][-1]; shown = best[best["max"] >= cut["min"]][:few]
    say = "No good match yet" if not len(shown) else "Very close match" if top >= cut["strong"] and lead >= L["lead"][kind] else "Possible matches"; return im, say, [(D.X[G[kind][int(i)]][..., :3], v) for v, i in shown.to_numpy()]

d = cases["Dogs"]; r = d.iloc[int(np.where(d["rank"] == 1)[0][3])]; i = int(r.q); im, say, found = check(files.read(f"petfinder-adoption-prediction/train_images/{held.pet[i]}-{held.photo[i]}.jpg"))
fig, axes = plt.subplots(1, 6, figsize=(12, 2.6)); axes[0].imshow(ImageOps.fit(im, (256, 256))); axes[0].set_title("Photo to check", fontsize=10)
for x, (p, v) in zip(axes[1:], found): x.imshow(p); x.set_title(f"score {v:.2f}", fontsize=10, weight="normal")
for x in axes: x.axis("off")
fig.suptitle(say, x=.125, y=1.08, ha="left", weight="bold"); plt.show()

opt = ort.SessionOptions(); opt.intra_op_num_threads = 1; mb = lambda f: (CODE / f"web/public/models/{f}").stat().st_size / 1e6; time_of = {}
for f, shape in (("find-animal.onnx", (1, 3, 320, 320)), ("photo-check.onnx", (1, 3, 224, 224))):
    s = ort.InferenceSession(str(CODE / f"web/public/models/{f}"), opt, providers=["CPUExecutionProvider"]); x = np.random.default_rng(0).normal(size=shape).astype(np.float32); T0 = []
    for _ in range(12): t0 = time.perf_counter(); s.run(None, {s.get_inputs()[0].name: x}); T0.append(time.perf_counter() - t0)
    time_of[f] = {"size (MB)": round(mb(f), 1), "one processor core (ms)": round(1000 * float(np.median(T0[2:])))}
display(pd.DataFrame(time_of).T)

# %% [markdown]
# ## 9. How it was trained
#
# Training took about 53 minutes on a laptop graphics card (RTX 3050), after 18 minutes of cropping. It is not repeated here. The scripts and commands are in [`model/README.md`](https://github.com/yuan05-afk/pulang/blob/main/model/README.md), and these are the saved logs.
#
# 1. **First round, 5 passes.** Photos of one pet are pulled together and other pets pushed apart. The room is made grey, swapped with another photo's, or left in, so it can't help.
# 2. **Second round, 3 passes.** Every second batch is made of pets the model found hard to tell apart.
#
# The best pass was chosen on the choosing group. The test group was looked at only for reporting. We did report it for more than one version, so treat gains of one or two points with care.

# %%
for f in sorted((CODE / "model/results").glob("*training.log")): print("==", f.name); print("\n".join(l for l in f.read_text(encoding="utf-8").splitlines() if l.startswith(("4", "epoch", "start", "kept"))), "\n")

# %% [markdown]
# ## 10. How much money could it raise, and what does it cost?
#
# **This is a forecast from published figures, not a result.** No real owner has paid. Payments in the demo are simulated and labelled. Each input is a range, and 200,000 combinations are tried. Hosting uses published prices and our measured 29 MB download. The model itself costs nothing to run, because it runs on the visitor's device. Sources: [forecast](https://github.com/yuan05-afk/pulang/tree/main/experiments/funding-forecast-2026-12-22) and [running cost](https://github.com/yuan05-afk/pulang/tree/main/experiments/operating-cost-2026-12-23).

# %%
C = runpy.run_path(str(CODE / "experiments/operating-cost-2026-12-23/cost.py")); F, host = C["F"], lambda u: sum(C["hosting"](u).values()) * C["MYR"] / u * 1000
lines = {"Owner memberships": F["members"], "Thank-you gifts after a reunion": F["gifts"], "Local sponsors": F["sponsor"], "Payment fees": -C["fees"], "Hosting, 1,000 users in total": np.full(3, -host(1000)), "Hosting, 10,000 users in total": np.full(3, -host(10000)), "Left for care, 1,000 users in total": C["left"](1000), "Left for care, 10,000 users in total": C["left"](10000)}
money = pd.DataFrame({k: np.quantile(v, [.1, .5, .9]) for k, v in lines.items()}, index=["cautious (10%)", "middle", "hopeful (90%)"]).T; display(money.map(lambda v: f"{'−' if v < 0 else ''}RM{abs(v):,.0f}").rename_axis("Each month, for every 1,000 monthly users"))
fig, ax = plt.subplots(figsize=(9, 3.8)); y = np.arange(len(money)); ax.hlines(y, money.iloc[:, 0], money.iloc[:, 2], color=[GREEN if k.startswith("Left") else GREY for k in money.index], lw=7); ax.plot(money["middle"], y, "o", color=INK, ms=7, mec="white"); ax.axvline(0, color="#c9cdd1", lw=1)
ax.set_yticks(y, money.index); ax.invert_yaxis(); ax.set_xlabel("RM a month for 1,000 monthly users. Dot: middle. Bar: 10% to 90%."); ax.set_title("Forecast"); ax.tick_params(left=False); plt.tight_layout(); plt.show()

# %% [markdown]
# Hosting has a fixed fee, so it takes more than half of the money at 1,000 users and little at 10,000.
#
# The share of users who pay matters most, and it is the least certain: we used 0.5% to 2.6%. Each line is ranked on its own, so the columns do not add up exactly.
#
# ## What this does and does not show
#
# - **"Same listing" stands in for "same animal".** Many photos of one pet were taken on the same day. A pet that has been lost for months will be harder, and we have not measured that.
# - **It measures finding the right photo.** It does not measure reunions or donations.
# - **Lookalikes remain the main weakness,** as sections 6 and 7 show.
# - **Test pets come from one country and one website.** Other places may differ.
# - **Safeguards in the product:** up to five suggestions, never a verdict; the owner confirms; no phone numbers are shown; repeated requests are limited.
#
# **Credits.** Photos and listings: PetFinder.my Adoption Prediction dataset. DINOv2 (Apache-2.0), u2netp from U²-Net (Apache-2.0). Code: MIT. AI assistants, including Claude Code, helped write code and text.
