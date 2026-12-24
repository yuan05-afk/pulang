# Pulang website

React, TypeScript and Vite, with three small services in `api/` that run on Vercel. Setup is in the [main README](../README.md#run-it-locally).

```sh
npm install
npm run dev           # the site and api/ together, on http://localhost:5173
npm test              # browser tests in installed Chrome and in Safari's engine (once: npx playwright install webkit). SITE=<address> tests a hosted copy
npm run build
```

| Path | Contents |
| --- | --- |
| `src/pages/` | Home, Check a photo, My pets, Membership, How it works |
| `src/lib/worker.ts` | The photo check: finds the animal, hides the background, makes 192 numbers |
| `src/lib/model.ts` | Compares the numbers with stored pets and decides what to show |
| `src/lib/findable.ts` | The find-me check for members |
| `src/lib/watch.ts` | Looks for missing pets among found photos, by itself for members |
| `src/lib/rules.ts` | What counts as a repeat, and how long a found photo is kept. The server uses the same rules |
| `src/lib/guide.tsx` | The guide for new visitors: the sample pet, and the sample photos with known answers |
| `src/lib/store.ts`, `Account.tsx` | Pets kept in the browser or in an account, and sign-in |
| `api/session.ts` | Sign-in by emailed code |
| `api/pets.ts` | Save, list, report and remove your own pets |
| `api/found.ts` | Leave, find and take back photos of found pets |
| `api/search.ts` | Compare a photo's numbers with missing pets |
| `db/schema.sql` | Database tables |
| `scripts/get-demo.mjs` | Fetches the demo photos when the site is built |

Changing the model? Change `src/lib/version.ts` too. Numbers from different versions can't be compared.
