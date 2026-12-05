// Vowel Thief's run state: the rules of the game with no screen attached. A run is ten
// words that climb the length ladder 4,4,5,5,6,6,7,7,8,9; each word arrives as a
// consonant skeleton and the player restores its vowels in order against a shrinking
// clock. main.js renders this state and feeds it guesses; the screenshot scenes stage
// it directly, so what the camera sees is the game's own state, drawn by its own code.

import { WORDS, vowelsOf } from './words.js';

export const WORDS_PER_RUN = 10;
export const MAX_HEARTS = 3;
export const LENGTH_LADDER = [4, 4, 5, 5, 6, 6, 7, 7, 8, 9];
export const TIME_LADDER = [12, 12, 11, 11, 10, 10, 9, 9, 8, 8];
export const POINTS_PER_VOWEL = 10;
export const MAX_COMBO = 5;

/** Small seeded RNG (mulberry32): the same seed always deals the same run. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deal a run: one word per ladder rung, drawn without repeats from the bank. */
export function dealRun(rng) {
  const used = new Set();
  return LENGTH_LADDER.map((length) => {
    const pool = WORDS.filter((e) => e.w.length === length && !used.has(e.w));
    const pick = pool[Math.floor(rng() * pool.length)];
    used.add(pick.w);
    return pick;
  });
}

export function createGame(seed) {
  const rng = makeRng(seed);
  return {
    phase: 'title', // title | playing | solved | revealed | over
    paused: false,
    run: dealRun(rng),
    wordIndex: 0,
    filled: 0, // vowels restored in the current word
    score: 0,
    combo: 1, // multiplier the next correct vowel earns
    bestCombo: 1,
    hearts: MAX_HEARTS,
    solved: 0,
    presses: 0,
    correctPresses: 0,
    timeLeft: TIME_LADDER[0],
    lastGain: 0, // points the last solve paid, for the celebration popup
    lastWordScore: 0,
  };
}

export function currentWord(game) {
  return game.run[game.wordIndex];
}

export function currentVowels(game) {
  return vowelsOf(currentWord(game).w);
}

export function timeLimit(game) {
  return TIME_LADDER[game.wordIndex];
}

/** Start word `index` fresh: no vowels restored, a full clock. */
function beginWord(game, index) {
  game.wordIndex = index;
  game.filled = 0;
  game.timeLeft = TIME_LADDER[index];
  game.phase = 'playing';
}

/** Move to the next word, or end the run when the words or hearts run out. */
export function advance(game) {
  if (game.hearts <= 0 || game.wordIndex + 1 >= WORDS_PER_RUN) {
    game.phase = 'over';
    return 'over';
  }
  beginWord(game, game.wordIndex + 1);
  return 'next';
}

/**
 * One vowel guess. Returns 'correct' | 'solved' | 'wrong' | 'ignored'.
 * A correct vowel pays POINTS_PER_VOWEL × combo; solving a word adds a speed bonus of
 * 2 × seconds left × combo, then raises the combo. A wrong guess costs a heart and
 * breaks the combo back to ×1.
 */
export function guess(game, letter) {
  if (game.phase !== 'playing' || game.paused) return 'ignored';
  const vowels = currentVowels(game);
  game.presses++;
  if (letter === vowels[game.filled]) {
    game.correctPresses++;
    game.score += POINTS_PER_VOWEL * game.combo;
    game.filled++;
    if (game.filled >= vowels.length) {
      const bonus = Math.round(game.timeLeft) * 2 * game.combo;
      game.lastWordScore = vowels.length * POINTS_PER_VOWEL * game.combo + bonus;
      game.lastGain = game.lastWordScore;
      game.score += bonus;
      game.solved++;
      game.bestCombo = Math.max(game.bestCombo, game.combo);
      game.combo = Math.min(MAX_COMBO, game.combo + 1);
      game.phase = 'solved';
      return 'solved';
    }
    return 'correct';
  }
  game.hearts--;
  game.combo = 1;
  return 'wrong';
}

/** The clock reaches zero: the word is revealed, a heart is lost, the combo breaks. */
export function timeout(game) {
  if (game.phase !== 'playing') return;
  game.hearts--;
  game.combo = 1;
  game.phase = 'revealed';
}

/** Tick the per-word clock; returns true when it just ran out. */
export function tick(game, dtSeconds) {
  if (game.phase !== 'playing' || game.paused) return false;
  game.timeLeft = Math.max(0, game.timeLeft - dtSeconds);
  if (game.timeLeft <= 0) {
    timeout(game);
    return true;
  }
  return false;
}

/** Accuracy as a whole percent of vowel presses that were right. */
export function accuracy(game) {
  if (game.presses === 0) return 100;
  return Math.round((game.correctPresses / game.presses) * 100);
}

export function startRun(game) {
  const fresh = createGame((Math.random() * 1e9) >>> 0);
  Object.assign(game, fresh, { phase: 'playing' });
}
