// The rules of VOWEL HEIST, with no DOM in them: the same rules the terminal game used.
// Someone stole all the vowels from the dictionary. Each round shows a real word with its
// vowels hidden (C _ M P _ T _ R) plus a clue; type the full word to recover it.
import { EASY, MEDIUM, HARD } from './words.js';
import { createRandom, shuffle } from './random.js';

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export const WRONG_GUESS_PENALTY = 15;
export const HINT_COST = 10;
export const CLASSIC_ROUNDS = 10;
export const CLASSIC_MAX_WRONG = 3;
export const CLASSIC_MAX_HINTS = 2;
export const LIGHTNING_SECONDS = 60;
export const LIGHTNING_MAX_WRONG = 2;
export const LIGHTNING_MAX_HINTS = 1;
export const LIGHTNING_STREAK_CAP = 50;
export const DAILY_WORDS = 5;
export const CHAIN_ROUNDS = 10;
export const CHAIN_BONUS_PER_LINK = 10;
export const SCRAMBLE_ROUNDS = 10;

export function isVowel(letter) {
  return VOWELS.has(letter);
}

/** The positions of the vowels in a word, left to right. */
export function vowelPositions(word) {
  const positions = [];
  for (let i = 0; i < word.length; i += 1) {
    if (isVowel(word[i])) positions.push(i);
  }
  return positions;
}

/** The word as tiles: each letter, or null where a stolen vowel is still hidden. */
export function skeletonTiles(word, revealed) {
  return [...word].map((letter, i) => (isVowel(letter) && !revealed.has(i) ? null : letter));
}

/** A wrong vowel: any vowel except the one given. Fake Vowels mode shows these. */
export function fakeVowel(letter, rand) {
  const others = ['A', 'E', 'I', 'O', 'U'].filter((v) => v !== letter);
  return others[Math.floor(rand() * others.length)];
}

/**
 * The word as shown in Fake Vowels mode: consonants as they are, each vowel replaced by a
 * wrong vowel until it is revealed, when the true vowel shows. `swapped` maps each vowel
 * position to the fake letter shown there; it is fixed when the round is created.
 */
export function swapTiles(word, revealed, swapped) {
  return [...word].map((letter, i) => {
    if (!isVowel(letter)) return { letter, fake: false };
    if (revealed.has(i)) return { letter, fake: false };
    return { letter: swapped.get(i), fake: true };
  });
}

/**
 * Scramble mode: the word's letters shuffled into a jumble. The jumble is never the word
 * itself and never starts with the word's first letter, so the answer cannot be read off.
 * Fisher-Yates with the game's own random source, retried until both conditions hold.
 */
export function scrambleLetters(word, rand) {
  const letters = [...word];
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const shuffled = [...letters];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const jumbled = shuffled.join('');
    if (jumbled !== word && jumbled[0] !== word[0]) return jumbled;
  }
  // Fallback: a rotation always differs from the word and from its first letter.
  return word.slice(1) + word[0];
}

/** The answer row in Scramble mode: revealed letters shown, the rest blank. */
export function answerTiles(word, revealed) {
  return [...word].map((letter, i) => (revealed.has(i) ? letter : null));
}

/** Points for a word before penalties and bonuses: 40 + 10 per letter. */
export function basePoints(word) {
  return 40 + 10 * word.length;
}

/** Streak bonus: +10 per consecutive correct answer before this one. */
export function streakBonus(streakBefore) {
  return 10 * streakBefore;
}

/** Chain bonus: +10 per link already in the chain before this word. */
export function chainBonus(chainBefore) {
  return CHAIN_BONUS_PER_LINK * chainBefore;
}

/** The rank a final score earns, from Vowel Victim up to Dictionary Legend. */
export function rankFor(score) {
  if (score >= 1500) return 'Dictionary Legend';
  if (score >= 1200) return 'Grand Vowel Master';
  if (score >= 900) return 'Master Word Detective';
  if (score >= 600) return 'Vowel Hunter';
  if (score >= 300) return 'Word Sleuth';
  if (score >= 100) return 'Rookie Recoverer';
  return 'Vowel Victim';
}

/** Classic: 3 short, 4 medium, 3 long words, no repeats. Fake Vowels uses the same pick. */
export function pickClassicWords(rand) {
  const picked = [];
  for (const entry of shuffle(EASY, rand).slice(0, 3)) picked.push({ entry, band: 'easy' });
  for (const entry of shuffle(MEDIUM, rand).slice(0, 4)) picked.push({ entry, band: 'medium' });
  for (const entry of shuffle(HARD, rand).slice(0, 3)) picked.push({ entry, band: 'hard' });
  return picked;
}

/** Daily: 2 short, 2 medium, 1 long word, seeded by the date, so everyone plays the same set. */
export function pickDailyWords(dateKey) {
  const seed = Number.parseInt(dateKey.replace(/-/g, ''), 10);
  const rand = createRandom(seed);
  const picked = [];
  for (const entry of shuffle(EASY, rand).slice(0, 2)) picked.push({ entry, band: 'easy' });
  for (const entry of shuffle(MEDIUM, rand).slice(0, 2)) picked.push({ entry, band: 'medium' });
  for (const entry of shuffle(HARD, rand).slice(0, 1)) picked.push({ entry, band: 'hard' });
  return picked;
}

/** The whole bank as one pool, with each word's band attached. */
export function allWords() {
  const pool = [];
  for (const entry of EASY) pool.push({ entry, band: 'easy' });
  for (const entry of MEDIUM) pool.push({ entry, band: 'medium' });
  for (const entry of HARD) pool.push({ entry, band: 'hard' });
  return pool;
}

/** Lightning: the whole bank, shuffled once per game. */
export function pickLightningPool(rand) {
  return shuffle(allWords(), rand);
}

/**
 * Word Chain: 10 words, each one starting with the last letter of the word before it.
 * The first word is any word in the bank; after that the pick is limited to words
 * starting with the required letter, excluding words already used. If no word starts
 * with the required letter, any unused word is picked instead and the chain carries on
 * from its last letter. `chained` says the word was picked by the chain rule, and
 * `required` names the letter it had to start with (null on a free pick).
 */
export function pickChainWords(rand) {
  const pool = allWords();
  const byFirst = new Map();
  for (const item of pool) {
    const first = item.entry.word[0];
    if (!byFirst.has(first)) byFirst.set(first, []);
    byFirst.get(first).push(item);
  }
  const used = new Set();
  const picked = [];
  let current = null;
  for (let i = 0; i < CHAIN_ROUNDS; i += 1) {
    let required = null;
    let candidates;
    if (current === null) {
      candidates = pool;
    } else {
      required = current.entry.word[current.entry.word.length - 1];
      candidates = (byFirst.get(required) ?? []).filter((item) => !used.has(item.entry.word));
      if (candidates.length === 0) {
        candidates = pool.filter((item) => !used.has(item.entry.word));
        required = null;
      }
    }
    const item = candidates[Math.floor(rand() * candidates.length)];
    used.add(item.entry.word);
    picked.push({ entry: item.entry, band: item.band, chained: required !== null, required });
    current = item;
  }
  return picked;
}

/** Today's date as YYYY-MM-DD, in the player's own time zone. */
export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ---------------------------------------------------------------------------
// One round: the word, what the player has done to it, and what it is worth.
// ---------------------------------------------------------------------------

export function createRound(entry, band, maxWrong, maxHints, opts = {}) {
  const round = {
    entry,
    band,
    word: entry.word,
    revealed: new Set(),
    wrongGuesses: 0,
    hintsUsed: 0,
    guesses: [],
    maxWrong,
    maxHints,
    over: false,
    solved: false,
    gaveUp: false,
    timedOut: false,
    points: 0,
    // Fake Vowels mode: each vowel position shows a wrong vowel until it is revealed.
    swap: opts.swap === true,
    swapped: new Map(),
    // Word Chain mode: the word was picked because it starts with `required`.
    chained: opts.chained === true,
    required: opts.required ?? null,
    // Scramble mode: the word's letters shown jumbled; `scrambled` is the current jumble.
    scramble: opts.scramble === true,
    scrambled: '',
  };
  if (round.swap) {
    const rand = opts.rand ?? Math.random;
    for (const pos of vowelPositions(round.word)) {
      round.swapped.set(pos, fakeVowel(round.word[pos], rand));
    }
  }
  if (round.scramble) {
    const rand = opts.rand ?? Math.random;
    round.scrambled = scrambleLetters(round.word, rand);
  }
  return round;
}

/** Re-jumble the letters of a Scramble round: a new shuffle, still never the word itself. */
export function reshuffleRound(round, rand) {
  if (!round.scramble) return;
  round.scrambled = scrambleLetters(round.word, rand ?? Math.random);
}

/** Reveal the next stolen vowel. Costs 10 points, and a round allows only so many.
 * In Scramble mode there are no hidden vowels: a hint reveals the next letter of the
 * answer instead, shown in the answer row under the jumble. */
export function useHint(round) {
  if (round.over) return { ok: false, message: 'This round is over.' };
  if (round.hintsUsed >= round.maxHints) return { ok: false, message: 'No hints left for this round.' };
  if (round.scramble) {
    const next = [...round.word].findIndex((_, pos) => !round.revealed.has(pos));
    if (next === -1) return { ok: false, message: 'Every letter is already revealed.' };
    round.revealed.add(next);
    round.hintsUsed += 1;
    return {
      ok: true,
      message: `A letter is revealed: the letter at position ${next + 1} is "${round.word[next]}". (-10 points)`,
    };
  }
  const next = vowelPositions(round.word).find((pos) => !round.revealed.has(pos));
  if (next === undefined) return { ok: false, message: 'Every vowel is already revealed.' };
  round.revealed.add(next);
  round.hintsUsed += 1;
  return {
    ok: true,
    message: `A vowel is recovered: the letter at position ${next + 1} is "${round.word[next]}". (-10 points)`,
  };
}

/**
 * Try a guess. `scoring` holds the streak before this round, an optional cap on the streak
 * bonus (Lightning), an optional speed bonus in points (Lightning's seconds left), and an
 * optional chain bonus in points (Word Chain's links so far).
 */
export function guessWord(round, raw, scoring) {
  const answer = raw.trim().toUpperCase();
  if (answer === '') {
    return { ok: false, outcome: 'empty', message: 'Type a guess, or use Hint, Skip or Quit. An empty answer costs nothing.' };
  }
  if (answer === round.word) {
    const bonus = scoring.streakBonusCap !== undefined
      ? Math.min(streakBonus(scoring.streakBefore), scoring.streakBonusCap)
      : streakBonus(scoring.streakBefore);
    const timeBonus = scoring.timeBonus ?? 0;
    const chainBonusPoints = scoring.chainBonus ?? 0;
    const points = basePoints(round.word) + bonus + timeBonus + chainBonusPoints
      - WRONG_GUESS_PENALTY * round.wrongGuesses - HINT_COST * round.hintsUsed;
    round.over = true;
    round.solved = true;
    round.points = points;
    round.guesses.push({ text: raw.trim(), correct: true });
    // The word is recovered: every vowel shows, so the player sees the whole word
    // during the pause before the next round. In Scramble mode the whole answer row
    // fills in instead, since no letters were hidden.
    if (round.scramble) {
      for (let i = 0; i < round.word.length; i += 1) round.revealed.add(i);
    } else {
      for (const pos of vowelPositions(round.word)) round.revealed.add(pos);
    }
    const parts = [`Recovered! ${round.word} — ${round.entry.clue}.`, `+${points} points (base ${basePoints(round.word)}`];
    if (bonus > 0) parts[1] += ` + streak bonus ${bonus}`;
    if (timeBonus > 0) parts[1] += ` + speed bonus ${timeBonus}`;
    if (chainBonusPoints > 0) parts[1] += ` + chain bonus ${chainBonusPoints}`;
    if (round.wrongGuesses > 0) parts[1] += ` - ${WRONG_GUESS_PENALTY * round.wrongGuesses} for wrong guesses`;
    if (round.hintsUsed > 0) parts[1] += ` - ${HINT_COST * round.hintsUsed} for hints`;
    parts[1] += ')';
    return { ok: true, outcome: 'solved', points, message: parts.join(' ') };
  }
  round.wrongGuesses += 1;
  round.guesses.push({ text: raw.trim(), correct: false });
  if (round.wrongGuesses >= round.maxWrong) {
    round.over = true;
    return {
      ok: true,
      outcome: 'failed',
      message: `${round.maxWrong} wrong ${round.maxWrong === 1 ? 'guess' : 'guesses'}. The word was ${round.word}. The vowels stay stolen this time.`,
    };
  }
  const left = round.maxWrong - round.wrongGuesses;
  return {
    ok: true,
    outcome: 'wrong',
    message: `Not quite. "${raw.trim()}" is not the word. ${left} ${left === 1 ? 'try' : 'tries'} left (-15 points if you solve it).`,
  };
}

/** Give up on the round: 0 points, and the answer is revealed. */
export function skipRound(round) {
  round.over = true;
  round.gaveUp = true;
  return { ok: true, message: `Gave up. The word was ${round.word}.` };
}

/** The clock ran out mid-round: 0 points, and the answer is revealed. */
export function timeOutRound(round) {
  round.over = true;
  round.timedOut = true;
  return { ok: true, message: `Time's up! The word was ${round.word}.` };
}
