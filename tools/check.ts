// Word list check + balance bots. Run: npm run sim
import { Game, LEVEL_BANDS, baseLetter } from '../src/core/game.ts';
import { KEYS, WORDS } from '../src/core/words.ts';
import type { Lang } from '../src/core/words.ts';
import { mulberry32 } from '../src/core/rng.ts';

let problems = 0;
const fail = (msg: string) => {
  problems++;
  console.log('  ✗ ' + msg);
};

for (const lang of ['en', 'es'] as Lang[]) {
  const keys = new Set(KEYS[lang].flat());
  const seen = new Map<string, string>();
  const lengths: Record<number, number> = {};
  let total = 0;
  for (const c of WORDS[lang]) {
    if (c.words.length < 15) fail(`${lang} ${c.label}: only ${c.words.length} words`);
    for (const word of c.words) {
      total++;
      lengths[word.length] = (lengths[word.length] ?? 0) + 1;
      if (word !== word.toUpperCase()) fail(`${lang} ${word}: not in capitals`);
      if (word.length < 3 || word.length > 12) fail(`${lang} ${word}: length ${word.length}`);
      for (const ch of word) if (!keys.has(baseLetter(ch))) fail(`${lang} ${word}: "${ch}" has no key`);
      if (seen.has(word)) fail(`${lang} ${word}: in both ${seen.get(word)} and ${c.label}`);
      seen.set(word, c.label);
    }
  }
  LEVEL_BANDS.forEach(([lo, hi], i) => {
    const n = WORDS[lang].reduce((a, c) => a + c.words.filter((wd) => wd.length >= lo && wd.length <= hi).length, 0);
    if (n < 12) fail(`${lang} level ${i + 1} (${lo}-${hi} letters): only ${n} words`);
  });
  console.log(`${lang}: ${total} words in ${WORDS[lang].length} categories · lengths ${JSON.stringify(lengths)}`);
}

// Two players: "casual" guesses common letters in order; "sharp" also uses the category
// and the letters showing to rule words out (like a person who knows a lot of words).
const ORDER: Record<Lang, string> = { en: 'EAROTISNLCUDPMHGBFYWKVXZJQ', es: 'EAOSRNIDLCTUMPBGVYQHFZJÑXKW' };

/** does this player know the word? (stable per player and word) */
function knows(seed: number, word: string, share: number): boolean {
  let h = seed;
  for (const ch of word) h = Math.imul(h ^ ch.charCodeAt(0), 2654435761);
  return ((h >>> 0) % 1000) / 1000 < share;
}

/** share = how many of the words this player knows (0 = guesses common letters only) */
function play(lang: Lang, seed: number, share: number): [number, number] {
  const sharp = share > 0;
  const g = new Game(lang, mulberry32(seed));
  let words = 0;
  let misses = 0;
  while (g.status !== 'over' && g.streak < 200) {
    if (g.status === 'solved') {
      words++;
      misses += g.misses;
      g.nextWord();
      continue;
    }
    let pick = '';
    if (sharp) {
      const missed = [...g.tried].filter((k) => ![...g.word].some((ch) => baseLetter(ch) === k));
      const cands = g.category.words.filter(
        (wd) =>
          knows(seed, wd, share) &&
          wd.length === g.word.length &&
          [...wd].every((ch, i) => (g.shown[i] ? baseLetter(ch) === baseLetter(g.word[i]) : !g.tried.has(baseLetter(ch)))) &&
          !missed.some((k) => [...wd].some((ch) => baseLetter(ch) === k)),
      );
      const count = new Map<string, number>();
      for (const wd of cands) for (const k of new Set([...wd].map(baseLetter))) if (!g.tried.has(k)) count.set(k, (count.get(k) ?? 0) + 1);
      let best = 0;
      for (const [k, n] of count) if (n > best) [best, pick] = [n, k];
    }
    if (!pick) pick = [...ORDER[lang]].find((k) => !g.tried.has(k)) ?? 'A';
    g.guess(pick);
  }
  return [g.streak, words ? misses / words : 0];
}

for (const lang of ['en', 'es'] as Lang[]) {
  for (const [name, share] of [['letters only', 0], ['knows 40%', 0.4], ['knows 60%', 0.6], ['knows 80%', 0.8]] as [string, number][]) {
    const res = Array.from({ length: 300 }, (_, i) => play(lang, 1000 + i, share));
    const runs = res.map((r) => r[0]).sort((a, b) => a - b);
    const miss = res.reduce((a, r) => a + r[1], 0) / res.length;
    console.log(`${lang} ${name.padEnd(12)}: median streak ${String(runs[150]).padStart(3)}, best ${String(runs[runs.length - 1]).padStart(3)}, ${miss.toFixed(1)} misses per solved word`);
  }
}

console.log(problems ? `\n${problems} problem(s)` : '\nall words OK');
