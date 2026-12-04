// Unit checks for the Word Search rules (game/src/search.js): placement, line cells,
// finding words forwards and backwards, hints, points, and determinism.
import { createRandom } from './game/src/random.js';
import { pickClassicWords } from './game/src/game.js';
import {
  SEARCH_GRID, SEARCH_HINT_COST, SEARCH_MAX_HINTS, SEARCH_WORDS, SEARCH_WRONG_COST,
  createSearch, findWord, lineCells, searchHintCell, searchPoints, wordOnCells,
} from './game/src/search.js';

const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
};

check('search points: 4 letters is 80', searchPoints('BALL') === 80);
check('search points: 10 letters is 140', searchPoints('FLASHLIGHT') === 140);
check('search constants', SEARCH_WORDS === 10 && SEARCH_GRID === 12 && SEARCH_MAX_HINTS === 3 && SEARCH_HINT_COST === 10 && SEARCH_WRONG_COST === 10);

// --- lineCells: the geometry of a pick. ---
check('line across', JSON.stringify(lineCells([2, 3], [2, 6])) === JSON.stringify([[2, 3], [2, 4], [2, 5], [2, 6]]));
check('line down', JSON.stringify(lineCells([1, 5], [4, 5])) === JSON.stringify([[1, 5], [2, 5], [3, 5], [4, 5]]));
check('line diagonal down-right', JSON.stringify(lineCells([0, 0], [2, 2])) === JSON.stringify([[0, 0], [1, 1], [2, 2]]));
check('line diagonal up-left', JSON.stringify(lineCells([3, 3], [1, 1])) === JSON.stringify([[3, 3], [2, 2], [1, 1]]));
check('line backwards', JSON.stringify(lineCells([2, 6], [2, 3])) === JSON.stringify([[2, 6], [2, 5], [2, 4], [2, 3]]));
check('single cell is its own line', JSON.stringify(lineCells([4, 4], [4, 4])) === JSON.stringify([[4, 4]]));
check('non-straight line is null', lineCells([0, 0], [1, 2]) === null);
check('knight move is null', lineCells([0, 0], [2, 1]) === null);

// --- Placement: every word is really in the grid, forwards or backwards. ---
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1], [0, -1], [-1, 0], [-1, 1], [-1, -1]];
function lettersAlong(state, cells) {
  return cells.map(([r, c]) => state.grid[r][c]).join('');
}
for (const seed of [1, 7, 42, 12345, 999]) {
  const picked = pickClassicWords(createRandom(seed));
  const state = createSearch(picked, createRandom(seed));
  check(`seed ${seed} hides 10 words`, state.words.length === 10, `got ${state.words.length}`);
  check(`seed ${seed} grid is 12x12`, state.grid.length === 12 && state.grid.every((row) => row.length === 12));
  check(`seed ${seed} grid is fully filled`, state.grid.flat().every((ch) => /^[A-Z]$/.test(ch)));
  let placedOk = true;
  let cellsOk = true;
  for (const word of state.words) {
    if (lettersAlong(state, word.cells) !== word.word) placedOk = false;
    if (word.cells.length !== word.word.length) cellsOk = false;
    // The cells run in a straight line in one of the eight directions.
    const [r0, c0] = word.cells[0];
    const [r1, c1] = word.cells[1];
    if (!DIRS.some(([dr, dc]) => dr === r1 - r0 && dc === c1 - c0)) cellsOk = false;
  }
  check(`seed ${seed} every word's cells spell the word`, placedOk);
  check(`seed ${seed} every word's cells run straight`, cellsOk);
  const words = state.words.map((w) => w.word);
  check(`seed ${seed} no repeats`, new Set(words).size === words.length);
  // A placed word is found by its own cells, and again backwards.
  const first = state.words[0];
  check(`seed ${seed} wordOnCells finds the first word`, wordOnCells(state, first.cells) === first);
  check(`seed ${seed} wordOnCells finds it backwards`, wordOnCells(state, [...first.cells].reverse()) === first);
  // A short line that cannot be a word finds nothing.
  check(`seed ${seed} a two-cell line finds nothing`, wordOnCells(state, [[0, 0], [0, 1]]) === null);
  // Determinism: the same seed hides the same words in the same cells.
  const again = createSearch(picked, createRandom(seed));
  const same = JSON.stringify(state.grid) === JSON.stringify(again.grid)
    && JSON.stringify(state.words.map((w) => w.cells)) === JSON.stringify(again.words.map((w) => w.cells));
  check(`seed ${seed} same seed gives the same grid`, same);
}

// --- Finding, hints, and the end of the search. ---
const picked = pickClassicWords(createRandom(3));
const state = createSearch(picked, createRandom(3));
const first = state.words[0];
const points = findWord(state, first);
check('findWord pays base points', points === 40 + 10 * first.word.length, `got ${points} for ${first.word}`);
check('findWord marks the word found', first.found === true && state.foundCount === 1);
check('wordOnCells ignores a found word', wordOnCells(state, first.cells) === null);
const hint = searchHintCell(state);
check('hint names the next unfound word', hint !== null && hint.word === state.words[1].word, hint ? hint.word : 'null');
check('hint cell is the word first letter', hint !== null && state.grid[hint.cell[0]][hint.cell[1]] === hint.word[0]);
for (const word of state.words.slice(1)) findWord(state, word);
check('finding all ten ends the search', state.over === true && state.foundCount === 10);
check('hint is null when every word is found', searchHintCell(state) === null);

// --- A word search built from every band mix still places: 20 seeds, no throws. ---
let placed20 = 0;
for (let seed = 1; seed <= 20; seed += 1) {
  const p = pickClassicWords(createRandom(seed * 13));
  createSearch(p, createRandom(seed * 13));
  placed20 += 1;
}
check('20 seeds place without throwing', placed20 === 20);

if (failures.length > 0) {
  console.log(`\n${failures.length} FAILURES: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('\nSEARCH RULES VERIFIED');
