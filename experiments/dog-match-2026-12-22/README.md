# Dog matching test, 2026-12-22

Question: can a small pretrained image model find the same dog among 400 it has never seen?

- Data: [DogFaceNet](https://github.com/GuillaumeMougeot/DogFaceNet) release `DogFaceNet_Dataset_224_1.zip`. The repo is MIT; rights to the photos themselves are not confirmed, so use them for this test only.
- Method: one search photo per dog, up to three stored photos per dog, near-duplicates of the search photo removed. The small head was trained on 422 other dogs.
- Run: `python 1_embed.py <zip>` and then `python 2_score.py` in the same folder. Needs torch, transformers, pillow and imagehash. About 4 minutes on a laptop CPU.

Limits: cropped, aligned faces; dogs only; 400 dogs; time between photos unknown. Colour alone finds 34% first time, which suggests many photos share a setting. Expect lower results on real photos.
