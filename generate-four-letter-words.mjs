// Generate the 4-letter word set for Word Ladder step validation.
// Writes game/src/four-letter-words.js: a single concatenated string of every 4-letter
// word in words_alpha.txt (all exactly 4 letters, so the set is sliced by 4). This is a
// DATA asset generated from the public dictionary, not hand-written code; the game logic
// that uses it (ladder.js) is hand-written.
import { readFileSync, writeFileSync } from 'node:fs';

const dict = readFileSync('./words_alpha.txt', 'utf8').split('\n').map((w) => w.trim().toUpperCase()).filter(Boolean);
const four = [...new Set(dict)].filter((w) => w.length === 4 && /^[A-Z]+$/.test(w)).sort();
const packed = four.join('');
const out = `// DATA, generated from words_alpha.txt (public domain word list) by
// generate-four-letter-words.mjs. Every 4-letter English word in the dictionary,
// concatenated with no separator (all exactly 4 letters, slice by 4). ${four.length}
// words, ${packed.length} characters. Used only to check whether a Word Ladder step
// is a real English word; the game logic is in ladder.js.
export const FOUR_LETTER_WORDS = "${packed}";
export const FOUR_LETTER_COUNT = ${four.length};
`;
writeFileSync('./game/src/four-letter-words.js', out);
console.log(`wrote ${four.length} words, ${packed.length} chars, file ${out.length} bytes`);
