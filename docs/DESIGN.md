# PopWord — design notes

## Decisions (2026-12-05)
- Hangman-style letter puzzle, cute instead of grim: a kid floating on balloons.
- Words keep coming, one after another (no levels). Score = words solved in a row.
- Pick English or Español on the first screen (remembered). Menus and words switch together.
- Name: PopWord.

## Rules (src/core/game.ts)
- 6 balloons at the start. A wrong letter pops one; the kid floats a little lower.
- **Levels:** 3 words per level. Level 1 has 3–4 letter words, and every level the words get a
  step longer (4, 4–5, 5, 5–6 … up to 9–12 letters).
- Solving a word gives 1 balloon back; finishing a level refills all 6.
- **Hint button** (top bar): shows one hidden letter. 2 hints on every word (3 on words of 7+ letters); they don't carry over.
  It glows when you're down to 2 balloons. A hinted word doesn't get the "perfect" bonus.
- The last balloon pops → the kid hops, spins and falls off the bottom of the screen.
- Each word shows its category (🐾 Animal, 🍎 Food / Comida…).
- Accents are matched for you: pressing O fills Ó. Ñ is its own key on the Spanish keyboard.
- Points per word: 10 + 5 per letter, +25 with no mistakes and no hint.
- A word never repeats within a run. Best (level, words, score) is saved per language.

## Scene
Night sky with a glowing moon, twinkling stars, a shooting star, outlined clouds, layered hills
with tree silhouettes and a little lit house, grass blades, flowers and fireflies. The kid has a
red scarf flapping in the wind, a star shirt, shorts and sneakers.

## Words (src/core/words.ts)
12 categories per language, about 250 words each. Spanish leans Rioplatense where words differ
(heladera, colectivo, campera, subte, mozo). `npm run sim` checks every list.

## Ideas for later
- Daily word, the same for everyone, with a share button.
- More categories and harder packs; sounds.
- A learning mode: hint in one language, answer in the other.
