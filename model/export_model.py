"""Turn the trained model into the small file the website uses, then test that exact file.

python export_model.py <crops folder> <model.pt> <output folder> [head.npz of the first version]
The scores of every photo against every pet are saved for set_limits.py, which decides when a match is good enough to show.
"""
import json, os, pathlib, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, onnxruntime as ort, torch, torch.nn.functional as T
from onnxruntime.quantization import QuantType, quantize_dynamic
crops, weights, out = sys.argv[1:4]; old = np.load(sys.argv[4]) if len(sys.argv) > 4 else None
sys.argv = [sys.argv[0], crops, out]; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from common import KINDS, ranks, summary
from train_model import D, Net, dev, fetch, plain

net = Net(); net.load_state_dict(torch.load(weights)); net.eval()
with torch.no_grad(): fixed = net.body.embeddings.interpolate_pos_encoding(torch.zeros(1, 257, net.body.config.hidden_size), 224, 224)
net.body.embeddings.interpolate_pos_encoding = lambda *_: fixed  # photos are always 224x224, so the grid is fixed too
big, small = f"{out}/full.onnx", f"{out}/photo-check.onnx"
torch.onnx.export(net, torch.zeros(1, 3, 224, 224), big, input_names=["photo"], output_names=["vector"], dynamic_axes={"photo": {0: "n"}, "vector": {0: "n"}}, opset_version=17, dynamo=False)
quantize_dynamic(big, small, weight_type=QuantType.QUInt8, op_types_to_quantize=["MatMul", "Gemm"], per_channel=True)
print("file sizes MB", round(os.path.getsize(big) / 1e6, 1), round(os.path.getsize(small) / 1e6, 1), flush=True)

opt = ort.SessionOptions(); opt.intra_op_num_threads = 2; lite = ort.InferenceSession(small, opt, providers=["CPUExecutionProvider"]); net.to(dev); fixed = fixed.to(dev); ready = Net().to(dev).eval()
def colours(x):
    o = []
    for p in x: c = p[p[..., 3] > 127][:, :3] // 43; h = np.bincount(c @ np.array([36, 6, 1]), minlength=216).astype(np.float32) ** .5; o.append(h / (np.linalg.norm(h) + 1e-6))
    return np.array(o)
def features(i):
    E = {k: [] for k in ("Colour only", "Ready-made model", "First version", "Retrained, full size", "Website file")}; pool = ThreadPoolExecutor(3); jobs = []
    for b in range(0, len(i), 48):
        x = fetch(i[b:b + 48]); v = plain(x)
        with torch.no_grad(), torch.autocast(dev, torch.float16):
            h = ready.body(v).last_hidden_state; f = T.normalize(torch.cat([h[:, 0], h[:, 1:].mean(1)], 1).float(), dim=1).cpu().numpy(); E["Retrained, full size"].append(net(v).float().cpu().numpy())
        E["Ready-made model"].append(f); E["Colour only"].append(colours(D.pixels(i[b:b + 48])))
        if old is not None: w = f @ old["W"].T; E["First version"].append(w / np.linalg.norm(w, axis=1, keepdims=True))
        jobs += [pool.submit(lambda a: lite.run(None, {"photo": a})[0], a) for a in np.array_split(v.cpu().numpy(), 3) if len(a)]
    E["Website file"] = [j.result() for j in jobs]; return {k: np.concatenate(v) for k, v in E.items() if v}
def scores(which, s): q, g = D.task(which, s); i = np.unique(np.concatenate([q, g])); at = np.full(D.n, -1); at[i] = np.arange(len(i)); return {k: D.per_pet(E[at[q]] @ E[at[g]].T, q, g) for k, E in features(i).items()}

report, kept = {}, {}
for s, n in KINDS:
    kept[n + " val"], kept[n + " val right"] = scores("val", s)["Website file"]; R = scores("test", s); kept[n + " test"], kept[n + " test right"] = R["Website file"]
    report[n] = {k: summary(ranks(*v)) for k, v in R.items()}; print(n, json.dumps(report[n], indent=1), flush=True)
json.dump(dict(report=report), open(f"{out}/results.json", "w"), indent=1); np.savez(f"{out}/scores.npz", **kept); np.save(f"{out}/test_pets.npy", np.unique(D.pet[D.main & (D.split == "test")]))
