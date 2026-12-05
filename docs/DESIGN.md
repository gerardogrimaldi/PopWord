# PopWord — design notes

## Decisions (2026-12-05)
- Hangman-style letter puzzle, cute instead of grim: a kid floating on balloons.
- Words keep coming, one after another (no levels). Score = words solved in a row.
- Pick English or Español on the first screen (remembered). Menus and words switch together.
- Name: PopWord.

## Rules (src/core/game.ts)
- 6 balloons at the start. A wrong letter pops one; the kid floats a little lower.
- Solving a word gives 2 balloons back (max 6). The last balloon pops → the kid drops onto the
  grass and the run ends.
- Each word shows its category (🐾 Animal, 🍎 Food / Comida…).
- Accents are matched for you: pressing O fills Ó. Ñ is its own key on the Spanish keyboard.
- Points per word: 10 + 5 per letter, +25 with no mistakes.
- Word length by streak: 6–9 letters first, then 5–9, 4–10, and 3–12 after 12 words.
  Short words come later on purpose: they are the hardest in hangman.
- A word never repeats within a run.

## Words (src/core/words.ts)
12 categories per language, about 250 words each. Spanish leans Rioplatense where words differ
(heladera, colectivo, campera, subte, mozo). `npm run sim` checks every list.

## Ideas for later
- Daily word, the same for everyone, with a share button.
- A hint button (reveal one letter, costs a balloon).
- More categories and harder packs; sounds.
- A learning mode: hint in one language, answer in the other.
