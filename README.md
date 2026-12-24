# <img src="web/public/mark.svg" width="34" alt="" /> Pulang

**Found a pet? Take a photo. Pulang compares it with missing pets and shows the closest ones, right on your phone. Owners pay for Pulang to keep watch over their pets, and that helps pay for rescue animals.**

[![Live demo](https://img.shields.io/badge/Live_demo-pulang--pets.vercel.app-000000)](https://pulang-pets.vercel.app/)
[![Hackathon](https://img.shields.io/badge/Kaggle-PetFinder.my_AI_Fur_Good-20BEFF?logo=kaggle&logoColor=white)](https://www.kaggle.com/competitions/petfinder-ai-fur-good)
[![Licence](https://img.shields.io/badge/Code-MIT-2C5418)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PyTorch](https://img.shields.io/badge/PyTorch-DINOv2-EE4C2C?logo=pytorch&logoColor=white)](model/README.md)
[![ONNX Runtime](https://img.shields.io/badge/ONNX_Runtime-in_the_browser-005CED?logo=onnx&logoColor=white)](https://onnxruntime.ai/)
[![Neon](https://img.shields.io/badge/Neon-Postgres-00E599?logo=postgresql&logoColor=black)](https://neon.com/)
[![Vercel](https://img.shields.io/badge/Vercel-Singapore-000000?logo=vercel&logoColor=white)](https://vercel.com/)

<p align="center">
  <img src="docs/images/home-hero.jpg" width="880" alt="Pulang home page: 'Found a pet? Let's get it home.' beside a dog and a kitten sitting on a green hill" />
</p>

> **Hackathon demo.** The photo check, accounts and saved pets are real. Payments, messages to owners, sponsors and the 20 demo pets' lost reports are simulated and labelled. No money is taken. Pulang is not run by PetFinder.my.

---

## Overview

When a pet goes missing, its photo is shared in many groups and the person who finds it may never see the post. *Pulang* means "come home" in Malay. It turns the search around:

1. **Owners add photos early.** One to three photos, ready before anything goes wrong.
2. **Finders take one photo.** The photo check hides the room, looks at the animal, and puts the likeliest missing pets first. If nothing is close, it says so.
3. **The owner decides.** A match is a suggestion. Only the owner can confirm it.
4. **Memberships fund rescues.** Owners pay about RM10 a month for two things: a check of how easily their pet could be found, and an automatic search if it goes missing. About RM9 of it is left for rescue animals. Finding a pet is always free.
5. **Nothing is wasted.** If nobody has reported a found pet yet, its photo can wait for the owner. A sponsor would pay for each real one.

**Who it's for**

| | Needs |
| --- | --- |
| **The finder** | Is standing in the street with a stranger's pet. Needs an answer on a phone, with no account. |
| **The owner** | Wants the pet to be findable the moment it is lost, without giving out a phone number. |
| **The rescuer** | Needs steady monthly money for food and vet care, not one-time appeals. |

---

## Try it now

**Live demo:** [https://pulang-pets.vercel.app](https://pulang-pets.vercel.app/)

| Page | Link | What you can do |
| --- | --- | --- |
| Home | [`/`](https://pulang-pets.vercel.app/) | Meet the pets. Point at them or tap them |
| **Guided try-out** | [`/#/pets?try`](https://pulang-pets.vercel.app/#/pets?try) | No pet needed. Follow Halia, our sample cat, from owner to finder in seven steps |
| Check a photo | [`/#/check`](https://pulang-pets.vercel.app/#/check) | Use your own photo, or test ours: four missing pets, one nobody reported and one it gets wrong |
| My pets | [`/#/pets`](https://pulang-pets.vercel.app/#/pets) | Add a pet, report it missing, look through found photos, make a poster, and sign in to share the report |
| Membership | [`/#/join`](https://pulang-pets.vercel.app/#/join) | See what members get and what RM9 pays for, with a simulated payment |
| How it works | [`/#/how`](https://pulang-pets.vercel.app/#/how) | Follow one photo step by step, see the test results, and see a photo it gets wrong |

**No pet with you?** Press *Try it with a sample pet* on the home page. A guide at the bottom of the screen says what to press next, or presses it for you. It uses the real pages and the real photo check. Halia stays in your browser and is never shared.

**Test it with a new pet in one minute.** Add one photo of any dog or cat in *My pets* and press *Report missing*. Then upload a *different* photo of the same animal in *Check a photo*. No account is needed. The first check downloads about 29 MB, so give it a moment.

---

## How it works

<table>
<tr>
<td width="33%" valign="top">

**1. Find the animal**<br/>
A small model outlines the pet and hides the background, so a familiar sofa or wall can't trick the check.

</td>
<td width="33%" valign="top">

**2. Turn it into numbers**<br/>
Our retrained model turns the animal into 192 numbers. Two photos of one pet get similar numbers. This runs in the browser, and the photo is never uploaded.

</td>
<td width="33%" valign="top">

**3. Show the closest, or nothing**<br/>
The numbers are compared with every missing pet. Up to five are shown. "Very close match" needs a high score *and* a clear lead over every other pet.

</td>
</tr>
</table>

---

## Product walkthrough

Live captures from [pulang-pets.vercel.app](https://pulang-pets.vercel.app/).

<p align="center">
  <img src="docs/images/guide.jpg" width="880" alt="Membership page with the guide open at step 7 of 7, explaining that RM9 of each RM10 is left for care" /><br/>
  <sub>New visitors can follow a sample pet through the whole site. The dark bar says what to do next.</sub>
</p>

<table>
<tr>
<td width="50%" valign="top">

<strong>1. Take a photo</strong><br/>
<img src="docs/images/check.jpg" width="420" alt="Check a photo page with a large button and a dog peeking over the edge" /><br/>
<sub>One button, and sample photos for visitors without one. Clear messages for photos that are blank, too small or not a photo.</sub>

</td>
<td width="50%" valign="top">

<strong>2. See the likeliest pet</strong><br/>
<img src="docs/images/match.jpg" width="420" alt="Two photos of the German Shepherd Commander side by side, marked as a very close match" /><br/>
<sub>The two photos sit side by side, so people can compare the markings themselves. These were taken two months apart, while the dog was still growing.</sub>

</td>
</tr>
<tr>
<td width="50%" valign="top">

<strong>3. Know that your pet can be found</strong><br/>
<img src="docs/images/find-me.jpg" width="420" alt="My pets page: Commander is rated easy to find after a comparison with 467 other dogs" /><br/>
<sub>For members. The photos are compared with hundreds of other pets before anything goes wrong. If one photo is weak, the site says which.</sub>

</td>
<td width="50%" valign="top">

<strong>4. If it goes missing</strong><br/>
<img src="docs/images/my-pets.jpg" width="420" alt="Commander reported missing, with a found photo that looks like him and a poster ready to save" /><br/>
<sub>Photos left by finders are compared with your pet, and a poster is one press away. After signing in with an emailed code, a missing pet can be found from any device.</sub>

</td>
</tr>
<tr>
<td width="50%" valign="top">

<strong>5. Membership</strong><br/>
<img src="docs/images/membership.jpg" width="420" alt="Membership page with a kitten sitting on a receipt that shows how RM10 is split" /><br/>
<sub>The receipt shows the payment fee and what is left for care before anyone pays, and how many members it takes to feed a dog.</sub>

</td>
<td width="50%" valign="top">

<strong>6. How often is it right?</strong><br/>
<img src="docs/images/results.jpg" width="420" alt="Test results on How it works, comparing colour only, a ready-made model and our photo check" /><br/>
<sub>The real test results are on the site, next to a photo the check gets wrong.</sub>

</td>
</tr>
<tr>
<td colspan="2" valign="top">

<strong>7. On a phone</strong><br/>
<img src="docs/images/phone-home.jpg" width="180" alt="Home page on a phone" />
<img src="docs/images/phone-match.jpg" width="180" alt="A match on a phone" /><br/>
<sub>Built for the street, where a finder has one hand free.</sub>

</td>
</tr>
</table>

---

## Results

Tested on pets from rescuers the model had never seen. One photo of each pet searches the other photos of every pet, with the background hidden in all of them.

| How it compares | Dogs: right pet in the first five | Dogs: right pet first | Cats: right pet in the first five | Cats: right pet first |
| --- | --- | --- | --- | --- |
| Main breed and colour, as on a search form | 30% [27 to 32] | 13% | 39% [36 to 42] | 15% |
| Colour only | 43% [39 to 47] | 28% | 34% [30 to 38] | 19% |
| Ready-made model | 80% [77 to 83] | 62% | 62% [58 to 66] | 42% |
| Our first version | 84% [81 to 87] | 67% | 71% [67 to 75] | 49% |
| **Our photo check, as used on the site** | **89% [86 to 91]** | **74%** | **83% [80 to 86]** | **66%** |

Ranges in brackets are 95% intervals. The ready-made model is DINOv2-small, unchanged.

With 694 dogs and 483 cats to choose from. A *perfect* search form, with both breeds, three colours, sex and fur length copied word for word from the listing, would reach 75% for dogs and 92% for cats. No finder could fill it in, but it shows that a few easy questions could still help with cats.

**When may the site say "very close match"?** The hard case is a stranger whose closest lookalike *is* on the list. With the usual limit, the site would call that wrong pet "very close" for 64% of dogs and 60% of cats. With our stricter rule it is 11% and 9%. The price is that fewer right pets get the strongest label (48% of dogs and 39% of cats, with every test pet stored); the others can still be shown as "similar". We aimed for 5%, so this still needs work.

**What this doesn't show**

- **"Same listing" stands in for "same animal".** Many photos of one pet were taken on the same day, so real searches will be harder.
- **Lookalikes are the main weakness.** Dogs of one plain brown colour did worst: the right dog was in the first five 79% of the time, against 89% for all dogs. Pets of one litter can also look almost the same, but the data doesn't name litters, so we could not measure that.
- **It does not measure reunions or donations.** No real owner has used Pulang yet.
- **Speed:** on the development laptop, a first visit to the live site took 5 to 24 seconds to an answer in two tries, nearly all of it a 29 MB download, shown as a percentage. The files are then kept, so the next visit took 2 seconds. Further checks take about 0.8 seconds each in Chrome, and about 1.9 in Safari's engine, which uses one processor thread because its page sometimes crashed with four. Real phones have not been measured.

**The find-me check** tells a member, before the pet is lost, how easily a stranger's photo would find it. Each saved photo should look more like the pet's other photos than like any pet in a crowd of 467 dogs or 395 cats. The levels were set on one group of rescuers and tested on another:

| Level | Dogs: right pet in the first five | Cats: right pet in the first five |
| --- | --- | --- |
| Hard to find | 80% [74 to 86] | 74% [67 to 81] |
| Could be easier | 92% [88 to 95] | 80% [73 to 87] |
| Easy to find | 93% [90 to 96] | 91% [87 to 95] |
| *One photo saved, then three* | *80%, then 90%* | *71%, then 82%* |

For dogs, the two upper levels are close, so the check mostly tells hard from the rest.

How to rerun everything: [`model/README.md`](model/README.md). The [Kaggle notebook](https://www.kaggle.com/code/yuanmariano/pulang-find-a-lost-pet-from-one-photo) repeats this test from a clean start. Its numbers are within about three points of the ones here.

---

## Money

A forecast for each 1,000 monthly users, from published figures. It is not a result.

| Each month, for 1,000 monthly users | Low | Middle | High |
| --- | --- | --- | --- |
| Raised: memberships, gifts and local sponsors | RM127 | RM187 | RM257 |
| Payment fees | RM12 | RM19 | RM27 |
| Left for rescue care with 1,000 users in total | RM7 | RM60 | RM124 |
| Left for rescue care with 10,000 users in total | RM98 | RM151 | RM215 |

Hosting has a fixed fee of about RM84 a month, so it costs RM107 per 1,000 users at first and RM16 with 10,000 users. The photo check runs on the visitor's device, so there is no model server to pay for. Each line is ranked on its own, so the columns do not add up exactly. Sources and assumptions: [funding forecast](experiments/funding-forecast-2026-12-22/README.md) and [running cost](experiments/operating-cost-2026-12-23/README.md).

---

## Privacy and trust

- **The photo you check stays on your device,** unless you choose to leave it for its owner. Otherwise only its 192 numbers are sent.
- **Found photos are not public.** Leaving one needs an account. It is shown only to owners missing a similar pet, can be taken back, and is deleted after 30 days.
- **Fakes don't pay.** A sponsor would pay nothing for a repeated photo, or after three a day from one person.
- **Pets are private until reported missing.** Even then, a pet is shown only to someone whose photo looks similar.
- **Sign-in is an emailed code.** No password. The sign-in cookie can't be read by scripts.
- **Only the owner can change a pet,** and removing it deletes its photos.
- **Mistakes are shown.** The site links to a photo it gets wrong.
- **Simulated parts say so,** where they appear.

More in [data, models and rights](docs/DATA.md).

---

## Status

| Part | Status |
| --- | --- |
| Photo check in the browser | Working |
| Accounts, saved pets, shared missing reports and found photos | Working |
| Find-me check, automatic search while the site is open, posters | Working |
| Payments, gifts, sponsors, messages to owners | Simulated |
| Test on real phones and slow connections | Next |
| [Kaggle notebook](https://www.kaggle.com/code/yuanmariano/pulang-find-a-lost-pet-from-one-photo), [video](https://youtu.be/8E8XsUU4p9o) and [writeup](docs/WRITEUP.md) | Done |

**Before real use:** sign-in emails from Pulang's own address (the demo uses Neon's shared sender), a way to report misuse, alerts by email or phone when the site is closed, real payments, and a trial with a rescue group.

---

## Run it locally

Requires Node.js 22 or newer and npm.

```bash
git clone https://github.com/yuan05-afk/pulang.git
cd pulang/web
npm ci
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:5173
```

The demo pets' photos belong to the competition dataset, so they are not in this repository. [`model/README.md`](model/README.md) shows how to make them from the Kaggle download.

| Setting | For |
| --- | --- |
| `DATABASE_URL` | Neon Postgres |
| `NEON_AUTH_BASE_URL` | Sign-in by emailed code |
| `BLOB_READ_WRITE_TOKEN` | The hosted build only: the private store with the demo photos |

Without the first two, the photo check still works and tells visitors that shared reports could not be checked.

### Database

Turn on Neon Auth for the database branch, then run [`web/db/schema.sql`](web/db/schema.sql) once. Use a separate branch for testing: the account tests write to it.

### Checks

```bash
npm run build                                   # type check and production build
npm run lint
npm test                                        # browser tests on phone and desktop sizes, and in Safari's engine
SITE=https://pulang-pets.vercel.app npm test    # the same tests on the live site, except the account tests
```

### Deploy

Vercel deploys every push to `main`, in Singapore (`sin1`), with `web` as the project folder. Add the site's address to Neon Auth's trusted domains, or sign-in is refused.

---

## Tech stack

| Layer | Tools |
| --- | --- |
| Site | React 19, TypeScript, Vite, hand-written CSS |
| Photo check | ONNX Runtime Web in a web worker: u2netp to find the animal, our retrained DINOv2-small to compare it |
| Training | PyTorch, on one laptop graphics card |
| Data | Neon Postgres with pgvector, and Neon Auth, in Singapore |
| Services | Four small Vercel functions |
| Tests | Playwright |

### Repository layout

| Path | Contents |
| --- | --- |
| `web/src/` | The website and the photo check |
| `web/api/`, `web/db/` | Sign-in, saved pets, found photos, shared search, and database tables |
| `web/tests/` | Browser tests |
| `model/` | Cropping, training, testing and export |
| `model/results/` | Test results and training logs |
| `experiments/` | The first feasibility test and the funding forecast |
| `docs/` | Data and rights, design guide, images |

### Docs in this repo

- [`docs/DATA.md`](docs/DATA.md): where every photo and model comes from, and what visitors share
- [`docs/DESIGN.md`](docs/DESIGN.md): colours, type, motion and words
- [`model/README.md`](model/README.md): how to train and test the photo check
- [`web/README.md`](web/README.md): how the website is put together

---

## Built by

**Yuan Andrei C. Mariano** ([@yuan05-afk](https://github.com/yuan05-afk)): product, design and engineering, for the [PetFinder.my AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good) hackathon.

AI assistants, including Claude Code, helped write code and documentation.

<sub>Code: [MIT](LICENSE). Photos and model files keep their own terms: see [data, models and rights](docs/DATA.md).</sub>
