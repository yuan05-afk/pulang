# Photo check

Finds the animal in a photo, hides the background, and turns the animal into 192 numbers. Photos of one pet get similar numbers. The website runs the same two files in the browser.

```sh
pip install -r requirements.txt     # torch with CUDA for training; onnxruntime-directml or onnxruntime for cropping
# u2netp.onnx: the small cut-out model from the rembg project (Apache-2.0)
python crop_pets.py <competition.zip> u2netp.onnx work/crops        # 43,086 photos, about 18 minutes on an RTX 3050 laptop
python train_model.py work/crops work/run1 5 model                  # keeps the best pass, judged on the middle group. 33 minutes
python train_model.py work/crops work/run2 3 look work/run1/model.pt # practises on lookalikes. 20 minutes
python export_model.py work/crops work/run2/look.pt work/export    # photo-check.onnx and results.json, tests the exported file itself
python set_limits.py work/export                                     # when the site may say "very close match"
python find_me_check.py work/crops work/export/photo-check.onnx work/export  # crowd.bin and find-me.json, for the members' check
python build_demo.py <competition.zip> u2netp.onnx work/export      # fills web/public/demo and web/public/models
```

- **Base model:** DINOv2-small (Apache-2.0), retrained by us on crops of single-pet listings.
- **Split:** by rescuer, 70% training, 15% choosing (best epoch, cut-offs), 15% test. The competition's second photo folder is used for training only. Pets that share a photo with a held-out pet are left out of training.
- **Background:** hidden in every score. In training it is grey, swapped with another photo's, one colour, or left in, so the model learns to ignore it.
- **Target:** "same listing" stands in for "same animal". It says nothing about reunions or donations. Many photos of one listing were taken on the same day.
- **"Very close match"** needs a high score and a clear lead over every other pet. Both limits are set on the choosing group, with each photo's closest double always stored, so that at most 1 stranger in 20 passes.
- **The find-me check** compares a pet's own photos with a crowd from the choosing group, one photo of each pet. The levels are thirds of that group. The test group reports how often a stranger's photo found pets at each level: [results](results/find-me.json).
- **Photos are not in git.** Competition photos may appear in the demo with credit, but not as a download. See [data and rights](../docs/DATA.md).

`first-version/` holds the first model (22 December 2026): a small trained layer on an unchanged DINOv2. It is kept because it is one of the baselines.
