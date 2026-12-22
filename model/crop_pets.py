"""Find the animal in every photo and save a 256x256 crop of it with its outline.

python crop_pets.py <competition.zip> <u2netp.onnx> <output folder>
Runs on the graphics card (onnxruntime-directml) when there is one. Work is saved in blocks, so it can be restarted.
"""
import io, pathlib, sys, time, zipfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np, onnxruntime as ort, pandas as pd
from PIL import Image, ImageOps

MEAN = np.array([.485, .456, .406], np.float32); STD = np.array([.229, .224, .225], np.float32)
SIZE, BLOCK = 256, 2048

def cut_input(im):
    """320x320 input of the cut-out model. The website prepares photos the same way."""
    b = np.asarray(im.resize((320, 320), Image.BILINEAR), np.float32) / 255
    return ((b / max(b.max(), 1e-6) - MEAN) / STD).transpose(2, 0, 1)

def crop(im, m):
    """Square around the animal with a small margin. If no clear animal is found, keep the whole photo."""
    m = (m - m.min()) / (np.ptp(m) + 1e-6); on = m > .5; w, h = im.size
    if not .02 < on.mean() < .95: return im.resize((SIZE, SIZE), Image.BICUBIC), np.full((SIZE, SIZE), 255, np.uint8), False
    ys, xs = np.where(on); x0, x1 = np.quantile(xs, [.005, .995]) / 320 * w; y0, y1 = np.quantile(ys, [.005, .995]) / 320 * h
    side = max(x1 - x0, y1 - y0) * 1.12; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    box = (cx - side / 2, cy - side / 2, cx + side / 2, cy + side / 2); mask = Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR)
    take = lambda i, fill: i.transform((SIZE, SIZE), Image.EXTENT, box, Image.BICUBIC if fill else Image.BILINEAR, fillcolor=fill)
    # shrink first, so large photos do not get jagged
    k = max(1, int(side // (SIZE * 1.5)))
    if k > 1: im = im.reduce(k); mask = mask.reduce(k); box = tuple(v / k for v in box)
    return take(im, (128, 128, 128)), np.asarray(take(mask, 0)), True

def rows_of(z):
    out = []
    for part, per in (("train", 6), ("test", 6)):
        d = pd.read_csv(io.BytesIO(z.read(f"petfinder-adoption-prediction/{part}/{part}.csv"))); d = d[(d.Quantity == 1) & (d.PhotoAmt >= 2)]
        have = {n.split("/")[-1] for n in z.namelist() if f"/{part}_images/" in n}
        for r in d.itertuples():
            ph = [k for k in range(1, int(r.PhotoAmt) + 1) if f"{r.PetID}-{k}.jpg" in have]
            if len(ph) < 2: continue
            four = {ph[int(i)] for i in np.linspace(0, len(ph) - 1, min(4, len(ph)))}  # same photos as first-version/embed.py, so results compare
            pick = sorted(four | {ph[int(i)] for i in np.linspace(0, len(ph) - 1, min(per, len(ph)))})
            out += [(part, r.PetID, k, r.Type, r.RescuerID, int(k in four and r.PhotoAmt >= 3)) for k in pick]
    return out

def main(zip_path, model, out):
    out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True); z = zipfile.ZipFile(zip_path); rows = rows_of(z); print(len(rows), "photos", len({r[1] for r in rows}), "pets", flush=True)
    s = ort.InferenceSession(model, providers=["DmlExecutionProvider", "CPUExecutionProvider"]); name = s.get_inputs()[0].name; print(s.get_providers()[0], flush=True)
    def load(raw):
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB"); g = np.asarray(im.convert("L").resize((9, 8), Image.BILINEAR), np.int16)
        return im, cut_input(im), (g[:, 1:] > g[:, :-1]).ravel()
    t = time.time(); done = 0
    with ThreadPoolExecutor(6) as pool:
        for b in range(0, len(rows), BLOCK):
            f = out / f"block{b // BLOCK:03d}.npz"; part = rows[b:b + BLOCK]
            if f.exists(): continue
            P, M, H, ok = [], [], [], []
            for i in range(0, len(part), 16):
                raws = [z.read(f"petfinder-adoption-prediction/{r[0]}_images/{r[1]}-{r[2]}.jpg") for r in part[i:i + 16]]; got = list(pool.map(load, raws))
                masks = [s.run(None, {name: g[1][None]})[0][0, 0] for g in got]
                for (c, m, k), g in zip(pool.map(crop, [g[0] for g in got], masks), got): P.append(np.asarray(c, np.uint8)); M.append(m); ok.append(k); H.append(g[2])
            c = list(zip(*part)); np.savez(f, P=np.stack(P), M=np.stack(M), H=np.array(H), ok=np.array(ok), part=np.array(c[0]), pet=np.array(c[1]), photo=np.array(c[2]), type=np.array(c[3]), rescuer=np.array(c[4]), core=np.array(c[5]))
            done += len(part); print(b + len(part), f"{done / (time.time() - t):.0f}/s", f"animal found {np.mean(ok):.2f}", flush=True)

if __name__ == "__main__": main(*sys.argv[1:4])
