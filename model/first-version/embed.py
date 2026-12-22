"""Turn listing photos into fingerprints with the same ONNX file the website uses.

python embed.py <competition.zip> <model.onnx> <out.npz> [max photos per pet] [part] [parts] [u2netp.onnx]
With the last file, the background is replaced by grey first, so only the animal is compared.
Reads images straight from the zip. Only single-pet listings with 3 or more photos are used.
"""
import io, os, sys, time, zipfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np, onnxruntime as ort, pandas as pd
from PIL import Image

MEAN = np.array([.485, .456, .406], np.float32); STD = np.array([.229, .224, .225], np.float32)

BATCH = 8  # small batches keep memory low

def prepare(raw):
    """Whole photo squeezed to 224x224, so no part of the pet is cut off. The website does the same."""
    im = Image.open(io.BytesIO(raw)).convert("RGB")
    small = im.resize((224, 224), Image.BICUBIC)
    a = np.asarray(small, np.float32) / 255
    grey = np.asarray(im.convert("L").resize((9, 8), Image.BILINEAR), np.int16)
    hsv = np.asarray(small.convert("HSV")); h = np.concatenate([np.histogram(hsv[..., c], 16, (0, 256))[0] for c in range(3)])
    return ((a - MEAN) / STD).transpose(2, 0, 1), (grey[:, 1:] > grey[:, :-1]).ravel(), np.sqrt(h / h.sum()).astype(np.float32)

def only_pet(x, cut):
    """x: prepared photos. The cut-out model wants 320x320 with the same colour scaling."""
    out = x.copy(); used = 0
    for i, a in enumerate(x):
        rgb = np.clip((a.transpose(1, 2, 0) * STD + MEAN) * 255, 0, 255).astype(np.uint8)
        b = np.asarray(Image.fromarray(rgb).resize((320, 320), Image.BILINEAR), np.float32) / 255
        m = cut.run(None, {cut.get_inputs()[0].name: ((b / max(b.max(), 1e-6) - MEAN) / STD).transpose(2, 0, 1)[None]})[0][0, 0]
        m = (m - m.min()) / (np.ptp(m) + 1e-6); m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((224, 224))) > 127
        if .05 < m.mean() < .9: out[i] = np.where(m, a, ((.5 - MEAN) / STD)[:, None, None]); used += 1
    return out, used

def main(zip_path, model, out, per_pet=4, part=0, parts=1, cutter=None):
    z = zipfile.ZipFile(zip_path); names = {n.split("/")[-1]: n for n in z.namelist() if "/train_images/" in n and n.endswith(".jpg")}
    root = next(n for n in z.namelist() if n.endswith("train/train.csv")); d = pd.read_csv(io.BytesIO(z.read(root)))
    d = d[(d.Quantity == 1) & (d.PhotoAmt >= 3)].iloc[part::parts]
    rows = []
    for r in d.itertuples():
        ph = [k for k in range(1, int(r.PhotoAmt) + 1) if f"{r.PetID}-{k}.jpg" in names]
        pick = sorted({ph[int(i)] for i in np.linspace(0, len(ph) - 1, min(per_pet, len(ph)))}) if ph else []
        rows += [(r.PetID, k, r.Type, r.RescuerID, r.Color1, r.Color2, r.Breed1, r.Age) for k in pick]
    print(len(d), "pets", len(rows), "photos", flush=True)
    opt = ort.SessionOptions(); opt.enable_cpu_mem_arena = False; opt.intra_op_num_threads = int(os.environ.get("THREADS", 3))
    s = ort.InferenceSession(model, opt, providers=["CPUExecutionProvider"]); name = s.get_inputs()[0].name
    cut = ort.InferenceSession(cutter, opt, providers=["CPUExecutionProvider"]) if cutter else None; cuts = 0
    F, H, C, keep, t = [], [], [], [], time.time()
    def load(row):
        try: return row, prepare(raw[row])
        except Exception as e: return row, None
    with ThreadPoolExecutor(2) as pool:
        for i in range(0, len(rows), BATCH):
            batch = rows[i:i + BATCH]; raw = {row: z.read(names[f"{row[0]}-{row[1]}.jpg"]) for row in batch}
            got = [(r, p) for r, p in pool.map(load, batch) if p is not None]
            x = np.stack([p[0] for _, p in got])
            if cut: x, used = only_pet(x, cut); cuts += used
            o = s.run(None, {name: x})[0]
            F.append(np.concatenate([o[:, 0], o[:, 1:].mean(1)], 1).astype(np.float32))
            for r, p in got: keep.append(r); H.append(p[1]); C.append(p[2])
            if i % 1600 == 0: print(i, round(time.time() - t), "s", flush=True)
    F = np.concatenate(F); F /= np.linalg.norm(F, axis=1, keepdims=True)
    cols = list(zip(*keep))
    np.savez(out, F=F, H=np.array(H), C=np.array(C), pet=np.array(cols[0]), photo=np.array(cols[1]), type=np.array(cols[2]), rescuer=np.array(cols[3]), color1=np.array(cols[4]), color2=np.array(cols[5]), breed=np.array(cols[6]), age=np.array(cols[7]))
    print("done", F.shape, round(time.time() - t), "s, skipped", len(rows) - len(keep), "background removed", cuts)

if __name__ == "__main__": main(*sys.argv[1:4], *(int(x) for x in sys.argv[4:7]), *sys.argv[7:8])
