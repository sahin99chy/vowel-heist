// Unit-test the Word Ladder rules in node (no browser): the pick mix, the word check,
// the one-letter rule, the scoring, a full climb, the bad steps, and giving up.
import { createLadder, currentWord, differsByOne, giveUpLadder, isRealWord, LADDERS, ladderBasePoints, ladderPoints, pickLadders, stepLadder } from './game/src/ladder.js';
import { createRandom } from './game/src/random.js';

const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
};

check('12 ladders defined', LADDERS.length === 12, `got ${LADDERS.length}`);
check('ladder pars are 3, 4 or 5', LADDERS.every((l) => [3, 4, 5].includes(l.par)));
check('every ladder path is a valid climb', LADDERS.every((l) => {
  if (l.path[0] !== l.start || l.path[l.path.length - 1] !== l.target) return false;
  if (l.path.length - 1 !== l.par) return false;
  for (let i = 1; i < l.path.length; i += 1) {
    if (!differsByOne(l.path[i - 1], l.path[i])) return false;
    if (!isRealWord(l.path[i])) return false;
  }
  return true;
}));

// The pick: 10 ladders, 4 par-3 + 3 par-4 + 3 par-5, no repeats, different each seed.
for (const seed of [1, 7, 42]) {
  const picked = pickLadders(createRandom(seed));
  check(`pick seed ${seed} has 10 ladders`, picked.length === 10, `got ${picked.length}`);
  check(`pick seed ${seed} is 4/3/3 by par`, picked.filter((l) => l.par === 3).length === 4 && picked.filter((l) => l.par === 4).length === 3 && picked.filter((l) => l.par === 5).length === 3);
  check(`pick seed ${seed} has no repeats`, new Set(picked.map((l) => `${l.start}>${l.target}`)).size === 10);
}
const p1 = pickLadders(createRandom(1)).map((l) => l.start + l.target).join(',');
const p2 = pickLadders(createRandom(2)).map((l) => l.start + l.target).join(',');
check('different seeds give a different order', p1 !== p2);

// The word check.
check('BEAT is a real word', isRealWord('BEAT') === true);
check('BAXL is not a real word', isRealWord('BAXL') === false);
check('ZQZQ is not a real word', isRealWord('ZQZQ') === false);
check('WARM is a real word', isRealWord('WARM') === true);
check('a 5-letter word is not a ladder word', isRealWord('APPLE') === false);

// The one-letter rule.
check('BALL and BALD differ by one', differsByOne('BALL', 'BALD') === true);
check('BALL and BOLD differ by two', differsByOne('BALL', 'BOLD') === false);
check('BALL and BALL differ by none', differsByOne('BALL', 'BALL') === false);
check('BALL and BALLS differ in length', differsByOne('BALL', 'BALLS') === false);

// The scoring.
check('base par 3 is 160', ladderBasePoints(3) === 160);
check('base par 5 is 200', ladderBasePoints(5) === 200);
check('perfect par 3 is 210', ladderPoints(3, 3) === 210);
check('perfect par 5 is 250', ladderPoints(5, 5) === 250);
check('par 3 in 5 steps is 140', ladderPoints(3, 5) === 140);
check('par 3 in 20 steps floors at 0', ladderPoints(3, 20) === 0);

// A full climb: BALL -> BALD -> BOLD -> COLD (par 3, perfect).
const ladder = LADDERS.find((l) => l.start === 'BALL' && l.target === 'COLD');
const state = createLadder(ladder);
check('starts on BALL', currentWord(state) === 'BALL');
check('starts with 0 steps', state.steps === 0);
let r = stepLadder(state, 'bald');
check('climb to BALD', r.ok && r.outcome === 'climbed' && currentWord(state) === 'BALD' && state.steps === 1, r.message);
r = stepLadder(state, 'BOLD');
check('climb to BOLD', r.ok && r.outcome === 'climbed' && state.steps === 2, r.message);
r = stepLadder(state, 'COLD');
check('climb to COLD solves it', r.ok && r.outcome === 'solved' && state.solved && state.points === 210, r.message);
check('perfect climb message', r.message.includes('perfect climb'));

// The bad steps, on a fresh ladder.
const s2 = createLadder(ladder);
r = stepLadder(s2, 'APPLE');
check('a 5-letter step is rejected', !r.ok && r.outcome === 'invalid' && s2.steps === 0, r.message);
r = stepLadder(s2, 'BAXL');
check('a non-word step is rejected', !r.ok && r.outcome === 'invalid' && s2.steps === 0, r.message);
r = stepLadder(s2, 'BOLD');
check('a two-letter change is rejected', !r.ok && r.outcome === 'invalid' && s2.steps === 0, r.message);
stepLadder(s2, 'BALD');
r = stepLadder(s2, 'BALL');
check('climbing back to the start is rejected', !r.ok && r.outcome === 'invalid' && s2.steps === 1, r.message);
r = stepLadder(s2, '');
check('an empty step is rejected', !r.ok && r.outcome === 'empty' && s2.steps === 1, r.message);

// Giving up reveals the shortest climb.
const s3 = createLadder(ladder);
const g = giveUpLadder(s3, ladder);
check('giving up ends the ladder at 0 points', s3.over && s3.gaveUp && s3.points === 0, g.message);
check('give-up message shows the shortest climb', g.message.includes('BALL → BALD → BOLD → COLD'), g.message);

if (failures.length > 0) {
  console.log(`\n${failures.length} FAILURES: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('\nLADDER RULES VERIFIED');
