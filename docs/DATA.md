# Data, models and rights

The [MIT licence](../LICENSE) covers the code in this repository. Everything below keeps its own terms.

| What | Source | Terms | Where it is |
| --- | --- | --- | --- |
| Photos used for training and testing | [PetFinder.my AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data) on Kaggle: Adoption Prediction and Pawpularity | Competition use only, non-commercial | **Not in this repository.** Download it from Kaggle after accepting the rules |
| 20 demo pets and 6 sample photos | A small part of the same dataset, from the test group | The host allows a limited number of photos in a public demo, with credit. They may not be offered as a download | The live site only, from a private store. Names, areas and stories are made up |
| Photo check, `web/public/models/photo-check.onnx` | Ours. Retrained from [DINOv2-small](https://github.com/facebookresearch/dinov2) (Apache-2.0) on the competition photos | Shared so the entry can be checked and rerun. Because the training photos are non-commercial, ask PetFinder.my before any commercial use | In this repository |
| Animal finder, `web/public/models/find-animal.onnx` | u2netp from [U²-Net](https://github.com/xuebinqin/U-2-Net) (Apache-2.0), in the format published by [rembg](https://github.com/danielgatis/rembg) | Apache-2.0, unchanged | In this repository |
| Large pet pictures on the site | Pexels and Unsplash | Free to use. [Credits](../web/public/pets/CREDITS.md) | In this repository |
| Pets in the README pictures | Commander, photographed by the White House | Public domain, from [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Commander_(dog)). His listing here is only an example | `docs/images/` |

The PetFinder.my website and app were never scraped or queried.

## What visitors share

- **The photo you check never leaves your device.** The site sends 192 numbers made from it, plus your internet address, which is used to limit repeated requests and kept as a scrambled code for up to about a day.
- **Without an account,** pets you add stay in your browser.
- **With an account,** your email, your pets' details and small copies of their photos are stored in a Neon database in Singapore. Pets you have not reported missing are visible only to you. A missing pet's name, details and photo are shown to someone only when their photo looks similar.
- **Removing a pet** deletes its photos and numbers from the database.
