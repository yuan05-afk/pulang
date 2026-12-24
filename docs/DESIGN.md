# Pulang design guide

Calm page, one green, and pets that talk back.

## Colour
- Page `#eef0f2`, cards white, text black, second text `#555b60`, one black panel per page at most.
- **One accent:** meadow green `#c5e0a4` (`#b1d18b` for its hill, `#2c5418` for text on white). It means "pet found", "chosen" or "in progress". Never add a second accent.
- The colour on a page comes from the animals. Never place colour bars or swatches beside photos.

## Type
Host Grotesk, weight 500 for headings and 400 for text.

| Use | Size |
|---|---|
| Page title | 40 to 80 px, line height .99, spacing -.04em |
| Section title | 32 to 54 px |
| Small title | 22 px |
| Lead | 19 px, grey |
| Text | 17 px |
| Note | 15 px, grey |

## Photos
- Large pet pictures are cut-outs from licence-free, high-resolution originals (`web/public/pets/CREDITS.md`). Show them at or below their real size. Never enlarge a dataset photo into a hero.
- Dataset photos stay small, square and rounded (22 px), cropped near the top so faces stay in view.
- Pets sit on an edge: heads rise out of the meadow, paws hang over a card.

## Motion
Borrowed from yuanmariano.dev: panels stack while scrolling, words settle in, a light beam passes over a photo being checked, and switches slide.
- Pointing at or tapping a pet makes it lean towards you and say one short, kind line, word by word. Bubbles stay on the screen and are hidden from screen readers.
- Motion shows what happened: the receipt prints, the photo you chose travels to the result, the plus turns.
- Only move `transform`, `opacity`, `scale` and `clip-path`. With reduced motion, everything appears at once.

## Words
Plain, short, kind. The pets joke; the page never jokes about a lost pet. Say clearly when something is simulated.

## Feedback
Every action answers, where the person is looking.
- New here: a dark bar at the bottom (`Guide`) with one step at a time. It says what to press, marks that button in green, and can press it for you. It opens only when asked and can be closed at any step. Results of our own photos are marked right or wrong, a visitor's never are.
- Something finished: one short white message (`notify`) with a green tick. Top on laptops, bottom on phones (top while the guide is open). It says what changed and, when useful, what to do next. It leaves after 7 seconds and never covers a form.
- Something failed: the reason and the next step. Next to the field if there is one, otherwise in a message that stays until it is closed.
- Something is slow: the button says what it is doing, and long downloads show a percentage.

## Money
- Say what is free before saying what costs. Finding a pet is always free, and no page suggests a pet is held back.
- Say who pays, how much, and what is left for rescue animals on the first screen of the home page.
- Show what money buys in things, not only in ringgit, and link the price source.
- A paid check shows how it did in our test next to its result ("91 of 100 cats at this level"). Levels use black bars, and green only for the best one.
- Every payment, gift and sponsor says "simulated" or "made-up" beside it.
