// Verify the VOWEL HEIST word bank: counts, uniqueness, lengths, vowels, clues,
// and membership in the 370k-word dictionary (words_alpha.txt, work-dir copy).
import { readFileSync } from 'node:fs';
import { EASY, MEDIUM, HARD } from './game/src/words.js';

const dict = new Set(readFileSync('./words_alpha.txt', 'utf8').split('\n').map((w) => w.trim().toUpperCase()).filter(Boolean));
const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
};

const bands = [['easy', EASY, 4, 5], ['medium', MEDIUM, 6, 7], ['hard', HARD, 8, 10]];
const allWords = [];
const allClues = [];
for (const [name, list, min, max] of bands) {
  check(`${name} band has 120 words`, list.length === 120, `got ${list.length}`);
  const words = list.map((e) => e.word);
  check(`${name} words unique`, new Set(words).size === words.length);
  check(`${name} words ${min}-${max} letters`, words.every((w) => w.length >= min && w.length <= max));
  check(`${name} words A-Z only`, words.every((w) => /^[A-Z]+$/.test(w)));
  check(`${name} words have a vowel`, words.every((w) => /[AEIOU]/.test(w)));
  check(`${name} clues non-empty`, list.every((e) => typeof e.clue === 'string' && e.clue.trim().length > 0));
  const missing = words.filter((w) => !dict.has(w));
  check(`${name} words all in dictionary`, missing.length === 0, missing.join(', '));
  allWords.push(...words);
  allClues.push(...list.map((e) => e.clue));
}
check('360 words total', allWords.length === 360, `got ${allWords.length}`);
check('no word in two bands', new Set(allWords).size === allWords.length);
check('clues all unique', new Set(allClues).size === allClues.length);
check('no clue gives the word away', allWords.every((w, i) => !new RegExp(`\\b${w.toLowerCase()}\\b`).test(allClues[i].toLowerCase())));
if (failures.length > 0) {
  console.log(`\n${failures.length} FAILURES: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('\nWORD BANK VERIFIED: 360 words (120/120/120)');
