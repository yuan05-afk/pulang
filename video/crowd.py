"""The 467 dogs that the find-me check compares with, as one picture for the film (24 in a row, in the order of the check).
python crowd.py <crops folder> <held-out-vectors.npz> <out.webp>"""
import pathlib, sys, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "model")); from common import Photos
D = Photos(sys.argv[1]); i = np.where(D.main & (D.split != "train"))[0]; z = np.load(sys.argv[2]); pet, kind, split = z["pet"], z["kind"], z["split"]; assert (D.pet[i] == pet).all(); r = np.random.default_rng(5)
I = np.where((split == "val") & (kind == 1))[0]; one = np.array([r.choice(I[pet[I] == k]) for k in np.unique(pet[I])]); print(len(one), "dogs"); assert len(one) == 467
def full(p):
    """Cuts off the plain grey edges and keeps the square in the middle."""
    real = (np.abs(p.astype(int) - 128).max(2) > 6); y, x = (np.where(real.mean(a) > .25)[0] for a in (1, 0)); p = p[y[0]:y[-1] + 1, x[0]:x[-1] + 1]; h, w = p.shape[:2]; m = min(h, w); return Image.fromarray(p[(h - m) // 2:(h + m) // 2, (w - m) // 2:(w + m) // 2])
T, W = 96, 88; out = Image.new("RGB", (24 * T, 20 * T), "#eef0f2"); mask = Image.new("L", (W * 4, W * 4), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, W * 4 - 1, W * 4 - 1), 80, fill=255); mask = mask.resize((W, W), Image.LANCZOS)
for n, p in enumerate(D.pixels(i[one])): out.paste(full(p[..., :3]).resize((W, W), Image.LANCZOS), (n % 24 * T + 4, n // 24 * T + 4), mask)
out.save(sys.argv[3], quality=86)
