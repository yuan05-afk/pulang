# Pulang: find a lost pet from one photo

**Found a pet? One photo shows the closest missing pets. Owners pay for us to keep watch, and that pays for rescue animals.**

*Pulang* is Malay for "come home".

- **Try it:** https://pulang-pets.vercel.app/#/pets?try (a guided try-out with a sample pet, no account needed)
- **Video (1:44):** https://youtu.be/8E8XsUU4p9o
- **Notebook:** https://www.kaggle.com/code/yuanmariano/pulang-find-a-lost-pet-from-one-photo
- **Code:** https://github.com/yuan05-afk/pulang

## The problem

A lost pet's photo is posted in many groups. The person who finds the pet may never see any of them. Meanwhile rescuers depend on one-time appeals, and food and vet bills arrive every month.

Pulang joins the two. Owners pay for something they want, a pet that can be found, and that money goes to rescue animals.

## Who pays, and why

| | What they do | What they get |
| --- | --- | --- |
| **Owner** | Pays about RM10 a month | A check that their pet can be found *before* it is lost, and an automatic search if it is |
| **Finder** | Takes one photo, free | The likeliest missing pets. If there are none, the photo can wait for its owner |
| **Local clinic or shop** | Would pay about RM1 for each real found photo (simulated) | A useful place to be seen |
| **Rescuer** | Cares for the animals | Monthly money for food, vet care and vaccines |

Finding a pet is always free: checking a photo, reporting a pet missing, looking through found photos and making a poster. Members pay for work done for them. After a RM1 payment fee, RM9 is left. Six members could feed a shelter dog for a month, and 14 could neuter a stray cat, at prices published by Malaysian rescuers.

For PetFinder.my this is a new kind of member: someone who already has a pet. The money would go from the owner to a payment provider, to PetFinder.my, and on to the chosen care.

## Test it in one minute

**No pet with you?** Press **Try it with a sample pet**. A guide takes you from the owner, to the find-me check, to the finder, to the membership that pays for care. It uses the real model, on photos it never trained on.

**With your own photos:**

1. In **My pets**, add a photo of any dog or cat and press **Report missing**.
2. In **Check a photo**, upload a *different* photo of the same animal.
3. Then try a stranger. If nothing is close, the site says so, and you can leave the photo for its owner.

**See it fail too.** On **Check a photo**, press **No photo? Use ours**. We know who each sample pet is, so the site says when the model is right and when it is wrong.

The first check downloads about 29 MB.

## The model

**The decision it makes:** which missing pets to show, in what order, and when to show none.

**Data.** Two photos in a one-pet listing show the same animal. That gave us 43,086 photos of 10,855 pets from the Adoption Prediction data. Pawpularity, adoption speed and text say nothing about identity, so we left them out.

**Method.** A small model (u2netp) finds the animal and hides the room. DINOv2-small, retrained by us, turns the animal into 192 numbers, and similar numbers mean similar animals. We first trained on all pets, then on pairs the model kept confusing.

**A fair test.** One rescuer often photographs many pets in the same room, so a random split would let a model win by recognising the sofa. Every rescuer is in one group only: 70% training, 15% for choosing settings, 15% test. Near-identical photos were removed.

| Right pet in the first five | Dogs (694 pets) | Cats (483 pets) |
| --- | --- | --- |
| Main breed and colour, as on a search form | 30% | 39% |
| Colours in the photo | 43% | 34% |
| DINOv2, not retrained | 80% | 62% |
| **Our photo check** | **89%** (86 to 91) | **83%** (80 to 86) |
| *A perfect form, copied word for word from the listing* | *75%* | *92%* |

No finder could fill in that last form, but it beats us on cats. Asking one or two easy questions beside the photo is therefore our next step.

The public notebook repeats these tests on Kaggle. Its numbers are within about three points of the ones here.

**The paid feature is a model result too.** The find-me check asks whether each of a pet's photos looks more like its other photos than like about 400 other pets. It then names the weakest photo. We set its levels on one group and tested them on another:

| Right pet in the first five | Rated hard to find | Rated easy to find |
| --- | --- | --- |
| Dogs | 80% (74 to 86) | 93% (90 to 96) |
| Cats | 74% (67 to 81) | 91% (87 to 95) |

More photos help too: dogs went from 80% with one saved photo to 90% with three, and cats from 71% to 82%.

**When it may say "very close". False hope is the worst mistake here. That label needs a high score *and* a clear lead over every other pet. In the hardest case, the right pet is not stored but its closest double is. The usual limit would then call the wrong pet "very close" for 64% of dogs and 60% of cats. Our rule brings that to 11% and 9%. The price is that only 48% of right dogs and 39% of right cats earn the label; others can still appear as "similar". Our target for wrong labels is 5%, so this still needs work.

**Limits.** Many photos of one pet were taken on the same day, so a pet lost for months will be harder. Lookalikes are the main weakness, and plain brown dogs did worst (79%). The test measures finding the right photo, not reunions or donations.

## The product

- **Private by design.** The check runs on the visitor's device. Only 192 numbers are sent, unless the finder chooses to leave the photo.
- **The owner decides.** Results show the two photos side by side. Only the owner can confirm.
- **Hard to misuse.** Sharing a found photo needs an account, and only owners missing a similar pet see it. Sponsors pay nothing for a repeated photo, or after three a day from one person. Searches are limited.
- **Labelled.** Payments, sponsors, messages to owners and the 20 demo pets' lost reports are simulated. Automatic search works while the site is open; no emails are sent yet.
- **Real accounts.** An emailed code signs an owner in, so a missing pet can be found from any device.

It uses React and TypeScript, ONNX Runtime in the browser, Neon Postgres, and Vercel in Singapore.

## Money and running cost

**No real money has moved, and payments are simulated.** This is a forecast from published figures, using 200,000 combinations of price, paying share (0.5% to 2.6%) and other inputs. Low and high are the 10% and 90% points.

| Each month, per 1,000 active users | Low | Middle | High |
| --- | --- | --- | --- |
| Raised: memberships, gifts, sponsors | RM127 | **RM187** | RM257 |
| Payment fees | RM12 | RM19 | RM27 |
| **Left for care, 1,000 users in total** | RM7 | **RM60** | RM124 |
| **Left for care, 10,000 users in total** | RM98 | **RM151** | RM215 |

What it costs to run each month:

| Cost per 1,000 active users | 1,000 users in total | 10,000 users in total |
| --- | --- | --- |
| Hosting and database | RM107 | RM16 |
| **Model inference** | **RM0** | **RM0** |

Inference costs us nothing because there is no model server: the visitor's phone does the work. The price is the 29 MB download, which is counted in hosting. Hosting has a fixed fee of US$20 a month, so a small site keeps little. The middle forecast covers its costs from about 590 users. Wages, tax and PetFinder.my's own share are not included.

The least certain number is how many users will pay. We did not raise the forecast for the new member features, because no owner has tested them yet.

## What we would do next

1. Ask the finder one or two easy questions, such as fur length, and use them beside the photo.
2. Collect photos of the same pets months apart, with their owners' permission.
3. Run a small trial with one rescue group and count real payments and reunions.

## Credits

Photos and listings: PetFinder.my Adoption Prediction dataset. Models: DINOv2 and U²-Net (Apache-2.0). Other photo credits are in the repository. Code: MIT. AI tools, including Claude Code, helped write the code and text, and the video's voice is AI (Kokoro).

*Pulang is a hackathon entry and is not run by PetFinder.my.*
