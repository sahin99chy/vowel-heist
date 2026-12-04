// Word Search: a different kind of wordplay. Ten words from the bank are hidden in a
// 12x12 grid of letters, running across, down or diagonally, forwards or backwards.
// Click the first letter of a word, then its last letter, to circle it. A hint marks
// the first letter of a word you have not found yet. A wrong pick costs 10 points,
// and finding a word is worth the same base as recovering one: 40 + 10 per letter.
import { shuffle } from './random.js';

export const SEARCH_WORDS = 10;
export const SEARCH_GRID = 12;
export const SEARCH_MAX_HINTS = 3;
export const SEARCH_HINT_COST = 10;
export const SEARCH_WRONG_COST = 10;

// The eight directions a hidden word can run: across, down, diagonal, and backwards.
const DIRECTIONS = [
  [0, 1], [1, 0], [1, 1], [1, -1],
  [0, -1], [-1, 0], [-1, 1], [-1, -1],
];

/** Points for finding a word: the same base as a recovered word, 40 + 10 per letter. */
export function searchPoints(word) {
  return 40 + 10 * word.length;
}

/** The cells a word would take from (row, col) in direction (dr, dc), or null if it runs off the grid. */
function cellsFor(word, row, col, dr, dc, size) {
  const cells = [];
  for (let i = 0; i < word.length; i += 1) {
    const r = row + dr * i;
    const c = col + dc * i;
    if (r < 0 || r >= size || c < 0 || c >= size) return null;
    cells.push([r, c]);
  }
  return cells;
}

/** Can the word sit on these cells: every cell empty, or already holding the same letter? */
function fits(grid, word, cells) {
  for (let i = 0; i < word.length; i += 1) {
    const [r, c] = cells[i];
    const here = grid[r][c];
    if (here !== null && here !== word[i]) return false;
  }
  return true;
}

/**
 * Hide the picked words in a fresh grid: each word is tried at random places and
 * directions until it fits (words may cross where the letters agree), then the
 * empty cells are filled with random letters. `picked` is the game's pick, each
 * item {entry, band}. Returns the grid and the placed words, each with its cells.
 */
export function createSearch(picked, rand) {
  const size = SEARCH_GRID;
  const grid = Array.from({ length: size }, () => Array.from({ length: size }, () => null));
  const placed = [];
  for (const item of picked) {
    const word = item.entry.word;
    let cells = null;
    for (let attempt = 0; attempt < 300 && cells === null; attempt += 1) {
      const row = Math.floor(rand() * size);
      const col = Math.floor(rand() * size);
      const [dr, dc] = DIRECTIONS[Math.floor(rand() * DIRECTIONS.length)];
      const trial = cellsFor(word, row, col, dr, dc, size);
      if (trial !== null && fits(grid, word, trial)) cells = trial;
    }
    if (cells === null) {
      // A long word on a crowded grid can fail every random try; fall back to the
      // first place that fits, scanning every cell and direction in order.
      outer: for (let row = 0; row < size; row += 1) {
        for (let col = 0; col < size; col += 1) {
          for (const [dr, dc] of DIRECTIONS) {
            const trial = cellsFor(word, row, col, dr, dc, size);
            if (trial !== null && fits(grid, word, trial)) { cells = trial; break outer; }
          }
        }
      }
    }
    if (cells === null) throw new Error(`Word Search: could not place ${word}`);
    for (let i = 0; i < word.length; i += 1) {
      const [r, c] = cells[i];
      grid[r][c] = word[i];
    }
    placed.push({ word, clue: item.entry.clue, band: item.band, cells, found: false });
  }
  // Fill the gaps with random letters.
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c] === null) grid[r][c] = letters[Math.floor(rand() * letters.length)];
    }
  }
  return {
    size,
    grid,
    words: placed,
    foundCount: 0,
    wrongPicks: 0,
    hintsUsed: 0,
    over: false,
    gaveUp: false,
    revealed: false, // give up: every word still hidden is shown, found or not
  };
}

/**
 * The cells on the straight line from start to end (across, down or diagonal), or null
 * when the two letters are not in a straight line. One cell on its own is its own line.
 */
export function lineCells(start, end) {
  const [r1, c1] = start;
  const [r2, c2] = end;
  const dr = Math.sign(r2 - r1);
  const dc = Math.sign(c2 - c1);
  const steps = Math.max(Math.abs(r2 - r1), Math.abs(c2 - c1));
  if (steps === 0) return [[r1, c1]];
  // A straight line: only one of the two moves (across or down), or both move the
  // same number of steps (diagonal). Anything else is not a line at all.
  if (!(dr === 0 || dc === 0 || Math.abs(r2 - r1) === Math.abs(c2 - c1))) return null;
  const cells = [];
  for (let i = 0; i <= steps; i += 1) cells.push([r1 + dr * i, c1 + dc * i]);
  return cells;
}

/** The word hidden on these cells, if the letters spell one of the words still unfound — forwards or backwards. */
export function wordOnCells(state, cells) {
  const letters = cells.map(([r, c]) => state.grid[r][c]).join('');
  const reversed = [...letters].reverse().join('');
  for (const word of state.words) {
    if (word.found) continue;
    if (word.word.length !== cells.length) continue;
    if (word.word === letters || word.word === reversed) return word;
  }
  return null;
}

/** Mark a word found. Returns its points. The tenth word ends the search. */
export function findWord(state, word) {
  word.found = true;
  state.foundCount += 1;
  if (state.foundCount >= state.words.length) state.over = true;
  return searchPoints(word.word);
}

/** A hint: the first letter of the first word still unfound, as a cell. Null when every word is found. */
export function searchHintCell(state) {
  const next = state.words.find((w) => !w.found);
  if (!next) return null;
  return { word: next.word, cell: next.cells[0] };
}
