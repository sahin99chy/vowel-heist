// Word Ladder: a different kind of wordplay. Each ladder gives a start word and a target
// word (both 4 letters, both common words). Change exactly one letter per step, and every
// step must be a real English word, until you reach the target. Par is the shortest
// climb; solving in exactly par steps is a perfect climb. The 12 ladders were picked
// from the dictionary so every word on a shortest path is a common word (top-10000
// frequency) — a player can actually find the way. Each ladder's `path` is one shortest
// climb, shown when the player gives up.
import { FOUR_LETTER_WORDS } from './four-letter-words.js';
import { shuffle } from './random.js';

export const LADDER_ROUNDS = 10;
export const LADDER_PERFECT_BONUS = 50;
export const LADDER_EXTRA_STEP_COST = 10;

export const LADDERS = [
  { start: 'BALL', target: 'COLD', par: 3, path: ['BALL', 'BALD', 'BOLD', 'COLD'] },
  { start: 'BEAR', target: 'LEAF', par: 3, path: ['BEAR', 'DEAR', 'DEAF', 'LEAF'] },
  { start: 'BOOK', target: 'ROOF', par: 3, path: ['BOOK', 'BOOM', 'ROOM', 'ROOF'] },
  { start: 'CAKE', target: 'LOVE', par: 3, path: ['CAKE', 'CAVE', 'COVE', 'LOVE'] },
  { start: 'COLD', target: 'WARM', par: 4, path: ['COLD', 'CORD', 'WORD', 'WARD', 'WARM'] },
  { start: 'BELL', target: 'HAND', par: 4, path: ['BELL', 'BALL', 'BALD', 'BAND', 'HAND'] },
  { start: 'BEAR', target: 'FOOT', par: 4, path: ['BEAR', 'BEAT', 'BOAT', 'BOOT', 'FOOT'] },
  { start: 'BEAR', target: 'FLAG', par: 4, path: ['BEAR', 'FEAR', 'FEAT', 'FLAT', 'FLAG'] },
  { start: 'BALL', target: 'KING', par: 5, path: ['BALL', 'BALD', 'BAND', 'BIND', 'KIND', 'KING'] },
  { start: 'BEAN', target: 'ROOF', par: 5, path: ['BEAN', 'BEAT', 'BOAT', 'BOOT', 'ROOT', 'ROOF'] },
  { start: 'BALL', target: 'WING', par: 5, path: ['BALL', 'WALL', 'WILL', 'WILD', 'WIND', 'WING'] },
  { start: 'BEAR', target: 'SAND', par: 5, path: ['BEAR', 'BEAT', 'SEAT', 'SENT', 'SEND', 'SAND'] },
];

/** The 4-letter words as a set, built once from the packed string. */
const FOUR_SET = new Set();
for (let i = 0; i < FOUR_LETTER_WORDS.length; i += 4) {
  FOUR_SET.add(FOUR_LETTER_WORDS.slice(i, i + 4));
}

/** Is this a real 4-letter English word? */
export function isRealWord(word) {
  return word.length === 4 && FOUR_SET.has(word);
}

/** Do the two words differ by exactly one letter? */
export function differsByOne(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) diff += 1;
  }
  return diff === 1;
}

/** Base points for a ladder: 100 + 20 per par step, so a longer climb is worth more. */
export function ladderBasePoints(par) {
  return 100 + 20 * par;
}

/** Points for finishing a ladder in `steps` steps: base, +50 for a perfect climb
 * (exactly par steps), -10 per step over par, never below zero. */
export function ladderPoints(par, steps) {
  const base = ladderBasePoints(par);
  const perfect = steps === par ? LADDER_PERFECT_BONUS : 0;
  const extra = LADDER_EXTRA_STEP_COST * Math.max(0, steps - par);
  return Math.max(0, base + perfect - extra);
}

/**
 * Pick 10 ladders for a game: all 4 par-3 ladders, 3 of the 4 par-4 ladders and 3 of
 * the 4 par-5 ladders, shuffled together, so every game has the same difficulty mix
 * (4 easy, 3 medium, 3 hard) in a different order.
 */
export function pickLadders(rand) {
  const byPar = { 3: [], 4: [], 5: [] };
  for (const ladder of LADDERS) byPar[ladder.par].push(ladder);
  const picked = [
    ...shuffle(byPar[3], rand).slice(0, 4),
    ...shuffle(byPar[4], rand).slice(0, 3),
    ...shuffle(byPar[5], rand).slice(0, 3),
  ];
  return shuffle(picked, rand);
}

// ---------------------------------------------------------------------------
// One ladder: the start, the target, the path climbed so far, and the score.
// ---------------------------------------------------------------------------

export function createLadder(ladder) {
  return {
    start: ladder.start,
    target: ladder.target,
    par: ladder.par,
    path: [ladder.start],
    steps: 0,
    over: false,
    solved: false,
    gaveUp: false,
    points: 0,
    attempts: [],
  };
}

/** The word the player is standing on: the last rung of the path. */
export function currentWord(ladderState) {
  return ladderState.path[ladderState.path.length - 1];
}

/**
 * Try to climb one rung. The step must be 4 letters, a real word, exactly one letter
 * different from where the player stands, and not already on the ladder. A bad step is
 * rejected with a reason and costs nothing; a good step climbs. Reaching the target
 * solves the ladder.
 */
export function stepLadder(ladderState, raw) {
  const word = raw.trim().toUpperCase();
  const current = currentWord(ladderState);
  if (word === '') {
    return { ok: false, outcome: 'empty', message: 'Type a word to climb, or Give up. An empty answer costs nothing.' };
  }
  if (!/^[A-Z]+$/.test(word)) {
    return { ok: false, outcome: 'invalid', message: `"${raw.trim()}" is not a word. Use letters only.` };
  }
  if (word.length !== 4) {
    return { ok: false, outcome: 'invalid', message: `A ladder word has 4 letters, and "${word}" has ${word.length}.` };
  }
  if (!differsByOne(word, current)) {
    return { ok: false, outcome: 'invalid', message: `Change exactly one letter from ${current}. "${word}" changes more than one.` };
  }
  if (!isRealWord(word)) {
    return { ok: false, outcome: 'invalid', message: `"${word}" is not in the dictionary. Try another word.` };
  }
  if (ladderState.path.includes(word)) {
    return { ok: false, outcome: 'invalid', message: `"${word}" is already on the ladder. Climb somewhere new.` };
  }
  ladderState.path.push(word);
  ladderState.steps += 1;
  ladderState.attempts.push({ text: word, correct: true });
  if (word === ladderState.target) {
    ladderState.over = true;
    ladderState.solved = true;
    ladderState.points = ladderPoints(ladderState.par, ladderState.steps);
    const perfect = ladderState.steps === ladderState.par;
    return {
      ok: true,
      outcome: 'solved',
      points: ladderState.points,
      message: `Climbed! ${ladderState.path.join(' → ')} in ${ladderState.steps} step${ladderState.steps === 1 ? '' : 's'} (par ${ladderState.par})${perfect ? ' — a perfect climb!' : ''} +${ladderState.points} points.`,
    };
  }
  const left = ladderState.par - ladderState.steps;
  return {
    ok: true,
    outcome: 'climbed',
    message: left > 0
      ? `Climbed to ${word}. ${left} step${left === 1 ? '' : 's'} to par.`
      : `Climbed to ${word}. Over par now — every extra step costs 10 points.`,
  };
}

/** Give up on the ladder: 0 points, and the shortest climb is revealed. */
export function giveUpLadder(ladderState, ladder) {
  ladderState.over = true;
  ladderState.gaveUp = true;
  return {
    ok: true,
    message: `Gave up. The shortest climb was ${ladder.path.join(' → ')} (${ladder.par} steps).`,
  };
}
