import { WORDS } from './words.ts';
import type { Category, Lang } from './words.ts';

/** balloons at the start, and the most you can hold */
export const MAX_BALLOONS = 6;
/** balloons you get back for every word you solve (a new level refills them all) */
export const REFILL = 1;
/** words to solve on each level */
export const WORDS_PER_LEVEL = 3;
/** hints you get on a word (they don't carry over): 2, or 3 for long words */
export function hintsFor(word: string): number {
  return word.length >= 7 ? 3 : 2;
}

/**
 * The key that fills a letter: accents and diaeresis are dropped (Á → A, Ü → U),
 * but Ñ stays its own letter, like on a Spanish keyboard.
 */
export function baseLetter(ch: string): string {
  const up = ch.toUpperCase();
  if (up === 'Ñ') return 'Ñ';
  return up.normalize('NFD').replace(/\p{M}/gu, ''); // drop accent marks
}

/** word lengths on each level: [shortest, longest] letters; short words first, then longer */
export const LEVEL_BANDS: [number, number][] = [
  [3, 4], [4, 4], [4, 5], [5, 5], [5, 6], [6, 6], [6, 7], [7, 7], [7, 8], [8, 9], [9, 12],
];

export function lengthBand(level: number): [number, number] {
  return LEVEL_BANDS[Math.min(level, LEVEL_BANDS.length) - 1];
}

export interface Pick {
  word: string;
  category: Category;
}

/** a word for this level that hasn't come up yet this run */
export function pickWord(lang: Lang, level: number, used: Set<string>, rng: () => number): Pick {
  const [lo, hi] = lengthBand(level);
  const all: Pick[] = [];
  for (const category of WORDS[lang]) for (const word of category.words) all.push({ word, category });
  let pool = all.filter((p) => !used.has(p.word) && p.word.length >= lo && p.word.length <= hi);
  if (pool.length === 0) pool = all.filter((p) => !used.has(p.word));
  if (pool.length === 0) {
    used.clear();
    pool = all;
  }
  return pool[Math.floor(rng() * pool.length)];
}

export type GuessResult = 'hit' | 'miss' | 'used' | 'ignored';

export class Game {
  readonly lang: Lang;
  readonly rng: () => number;
  balloons = MAX_BALLOONS;
  /** words solved this run */
  streak = 0;
  score = 0;
  level = 1;
  /** words solved on the current level */
  levelWords = 0;
  /** the last solved word finished a level */
  leveledUp = false;
  hints = 0;
  /** a hint was used on this word (no "perfect" bonus) */
  hinted = false;
  status: 'playing' | 'solved' | 'over' = 'playing';
  word = '';
  category!: Category;
  /** which positions are showing */
  shown: boolean[] = [];
  /** keys pressed for this word */
  tried = new Set<string>();
  misses = 0;
  /** points the last solved word gave */
  lastPoints = 0;
  private used = new Set<string>();

  constructor(lang: Lang, rng: () => number = Math.random) {
    this.lang = lang;
    this.rng = rng;
    this.nextWord();
  }

  nextWord(): void {
    const p = pickWord(this.lang, this.level, this.used, this.rng);
    this.used.add(p.word);
    this.word = p.word;
    this.category = p.category;
    this.shown = [...p.word].map(() => false);
    this.tried.clear();
    this.misses = 0;
    this.hinted = false;
    this.hints = hintsFor(p.word);
    this.status = 'playing';
  }

  /** spend a hint: shows one letter that is still hidden (every copy of it). Returns that letter. */
  useHint(): string | null {
    if (this.status !== 'playing' || this.hints <= 0) return null;
    const hidden = [...new Set([...this.word].filter((_, i) => !this.shown[i]).map(baseLetter))];
    if (hidden.length === 0) return null;
    const k = hidden[Math.floor(this.rng() * hidden.length)];
    this.hints--;
    this.hinted = true;
    this.guess(k);
    return k;
  }

  /** press a letter key */
  guess(key: string): GuessResult {
    if (this.status !== 'playing') return 'ignored';
    const k = baseLetter(key);
    if (!/^[A-ZÑ]$/.test(k)) return 'ignored';
    if (this.tried.has(k)) return 'used';
    this.tried.add(k);
    let hit = false;
    [...this.word].forEach((ch, i) => {
      if (baseLetter(ch) === k) {
        this.shown[i] = true;
        hit = true;
      }
    });
    if (hit) {
      if (this.shown.every(Boolean)) this.solve();
      return 'hit';
    }
    this.misses++;
    this.balloons--;
    if (this.balloons <= 0) {
      this.balloons = 0;
      this.status = 'over';
      this.shown = this.shown.map(() => true);
    }
    return 'miss';
  }

  private solve(): void {
    this.status = 'solved';
    this.streak++;
    // longer words and fewer mistakes are worth more
    this.lastPoints = 10 + this.word.length * 5 + (this.misses === 0 && !this.hinted ? 25 : 0);
    this.score += this.lastPoints;
    this.levelWords++;
    this.leveledUp = this.levelWords >= WORDS_PER_LEVEL;
    if (this.leveledUp) {
      // new level: longer words, and every balloon comes back
      this.level++;
      this.levelWords = 0;
      this.balloons = MAX_BALLOONS;
    } else {
      this.balloons = Math.min(MAX_BALLOONS, this.balloons + REFILL);
    }
  }
}
