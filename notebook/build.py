"""Turn pulang.py into the Kaggle notebook. python build.py <output folder> [commit of the public repo to use]"""
import json, pathlib, re, subprocess, sys
here = pathlib.Path(__file__).parent; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
commit = sys.argv[2] if len(sys.argv) > 2 else subprocess.run(["git", "-C", str(here), "rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()
cells = []
for n, part in enumerate(re.split(r"^# %%", (here / "pulang.py").read_text(encoding="utf-8").replace("@COMMIT@", commit), flags=re.M)[1:]):
    head, body = part.split("\n", 1); words = "[markdown]" in head; body = body.strip("\n")
    if words: body = "\n".join(re.sub(r"^# ?", "", l) for l in body.split("\n"))
    cells.append(dict(cell_type="markdown" if words else "code", id=f"cell-{n:02d}", metadata={}, source=body.splitlines(True), **({} if words else dict(execution_count=None, outputs=[]))))
json.dump(dict(cells=cells, metadata=dict(kernelspec=dict(display_name="Python 3", language="python", name="python3"), language_info=dict(name="python")), nbformat=4, nbformat_minor=5), open(out / "pulang.ipynb", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump(dict(id="yuanmariano/pulang-find-a-lost-pet-from-one-photo", title="Pulang: find a lost pet from one photo", code_file="pulang.ipynb", language="python", kernel_type="notebook", is_private=False, enable_gpu=False, enable_internet=True, competition_sources=["petfinder-ai-fur-good"], dataset_sources=[], kernel_sources=[], model_sources=[]), open(out / "kernel-metadata.json", "w"), indent=1)
print(len(cells), "cells, commit", commit)
