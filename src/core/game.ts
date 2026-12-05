import { WORDS } from './words.ts';
import type { Category, Lang } from './words.ts';

/** balloons at the start, and the most you can hold */
export const MAX_BALLOONS = 6;
/** balloons you get back for every word you solve */
export const REFILL = 2;

/**
 * The key that fills a letter: accents and diaeresis are dropped (Á → A, Ü → U),
 * but Ñ stays its own letter, like on a Spanish keyboard.
 */
export function baseLetter(ch: string): string {
  const up = ch.toUpperCase();
  if (up === 'Ñ') return 'Ñ';
  return up.normalize('NFD').replace(/\p{M}/gu, ''); // drop accent marks
}

/**
 * Which word lengths can come up: [shortest, longest] letters.
 * Short words are the hardest in hangman (few letters to find), so they come later.
 */
export function lengthBand(streak: number): [number, number] {
  if (streak < 4) return [6, 9];
  if (streak < 8) return [5, 9];
  if (streak < 12) return [4, 10];
  return [3, 12];
}

export interface Pick {
  word: string;
  category: Category;
}

/** a word for this streak that hasn't come up yet this run */
export function pickWord(lang: Lang, streak: number, used: Set<string>, rng: () => number): Pick {
  const [lo, hi] = lengthBand(streak);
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
  streak = 0;
  score = 0;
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
    const p = pickWord(this.lang, this.streak, this.used, this.rng);
    this.used.add(p.word);
    this.word = p.word;
    this.category = p.category;
    this.shown = [...p.word].map(() => false);
    this.tried.clear();
    this.misses = 0;
    this.status = 'playing';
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
    this.lastPoints = 10 + this.word.length * 5 + (this.misses === 0 ? 25 : 0);
    this.score += this.lastPoints;
    this.balloons = Math.min(MAX_BALLOONS, this.balloons + REFILL);
  }
}
