# Data, models and rights

The [MIT licence](../LICENSE) covers the code in this repository. Everything below keeps its own terms.

| What | Source | Terms | Where it is |
| --- | --- | --- | --- |
| Photos used for training and testing | [PetFinder.my AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data) on Kaggle: the Adoption Prediction part | Competition use only, non-commercial | **Not in this repository.** Download it from Kaggle after accepting the rules |
| 20 demo pets, 6 sample photos, and 4 photos of the sample cat in the guide | A small part of the same dataset, from the test group | The host allows a limited number of photos in a public demo, with credit. They may not be offered as a download | The live site only, from a private store. Names, areas and stories are made up |
| Photo check, `web/public/models/photo-check.onnx` | Ours. Retrained from [DINOv2-small](https://github.com/facebookresearch/dinov2) (Apache-2.0) on the competition photos | Shared so the entry can be checked and rerun. Because the training photos are non-commercial, ask PetFinder.my before any commercial use | In this repository |
| Crowd for the find-me check: 862 lists of 192 numbers | Made by our model from one photo each of 862 dataset pets. It holds no photos | Same as the photo check | The live site only |
| Animal finder, `web/public/models/find-animal.onnx` | u2netp from [U²-Net](https://github.com/xuebinqin/U-2-Net) (Apache-2.0), in the format published by [rembg](https://github.com/danielgatis/rembg) | Apache-2.0, unchanged | In this repository |
| Large pet pictures on the site | Pexels and Unsplash | Free to use. [Credits](../web/public/pets/CREDITS.md) | In this repository |
| Pets in the README pictures | Commander, photographed by the White House | Public domain, from [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Commander_(dog)). His listing here is only an example | `docs/images/` |

The PetFinder.my website and app were never scraped or queried.

## Which parts of the dataset we used

The starter data is optional. We used the part that can teach a model whether two photos show the same animal.

| Part | Used? | Why |
| --- | --- | --- |
| Adoption Prediction photos, listings of one pet with two or more photos | **Yes:** 43,086 photos of 10,855 pets. Of these, 32,437 photos of 8,057 pets trained the model | Two photos of one listing are the "same animal" examples |
| Pet type, rescuer, number of pets and photos in the listing | Yes | To pick the listings, and to keep each rescuer in one group only |
| Listings of several pets together (4,342) or with fewer than two photos (3,768) | No | Nothing says which photo shows which animal, or there is nothing to compare |
| Breed, age, colour, health, fee, descriptions, sentiment, image metadata, adoption speed | No | They do not help tell one animal from another in a photo |
| Pawpularity photos and scores | No | They measure how popular a photo is, and photos are not linked to a pet |

Kaggle's own test folder has no use as a test here, so its photos only add training pets. Our test group is 1,427 pets from 397 rescuers the model never saw; 1,207 of them had at least three photos and were the source of the scores.

## What visitors share

- **The photo you check stays on your device,** unless you choose to leave it for its owner. The site sends 192 numbers made from it, plus your internet address, which is used to limit repeated requests and kept as a scrambled code for up to about a day.
- **Without an account,** pets you add stay in your browser.
- **With an account,** your email, your pets' details and small copies of their photos are stored in a Neon database in Singapore. Pets you have not reported missing are visible only to you. A missing pet's name, details and photo are shown to someone only when their photo looks similar.
- **If you leave a photo of a found pet** while signed in, a small copy, its numbers, the area you type and the date are stored for up to 30 days. Only owners missing a similar pet see it. You can take it back until you leave the page.
- **A phone number typed for a poster** is drawn on the picture in your browser. It is not stored or sent.
- **Removing a pet** deletes its photos and numbers from the database.
