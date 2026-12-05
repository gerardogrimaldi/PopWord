# PopWord

A hangman-style word game in **English and Spanish**. A little kid floats on 6 balloons:
every wrong letter pops one. Words start short and get longer every level; a hint button shows
a letter when you're stuck. How far can you go?

Play online: https://gerardogrimaldi.com/PopWord/

## Run it

```bash
npm install
npm run dev      # local server
npm run build    # production build in dist/
npm run sim      # checks the word lists and runs balance players
```

## How it's built

- TypeScript + Vite, plain DOM + SVG + CSS animations.
- `src/core/words.ts`: the word lists (about 250 per language, 12 categories each).
- `src/core/game.ts`: the rules (accents matched for you, Ñ is its own key).
- `tools/check.ts`: every word must use keys on the keyboard, no duplicates, sane lengths.

See `docs/DESIGN.md`.
