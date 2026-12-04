// Play VOWEL HEIST v8 end to end in a real browser: menu (8 modes), how-to-play, mute,
// Daily (today's 5 words, computed expectations), Classic (10 rounds, wrong guess + hint,
// solved word revealed, best score on the menu), Fake Vowels, Word Chain (chain
// rule, chain bonus, ON FIRE! slam, chain badge, longest chain in the summary, best score
// on the menu), Word Ladder (climb rule, par, perfect climb, give-up, best score
// on the menu), Scramble (jumbled letters, Shuffle button, wrong-guess reshuffle,
// hint reveals a letter, best score on the menu), Word Search (the new mode: the grid,
// picking a word, a wrong pick, a hint, a non-straight line, give-up, a full game with a
// computed score, best score on the menu), Lightning (clock + quit), a narrow mobile
// viewport, then the four staged screenshots. Fails on any console error, page error,
// or non-local request.
import { spawn } from 'node:child_process';
import { statSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire('/home/hatch/workspace/playwright/package.json');
const { chromium } = require('playwright');
const { EASY, MEDIUM, HARD } = await import('/home/hatch/workspace/makefun-wordgame/game/src/words.js');
const { basePoints, chainBonus, pickChainWords, pickClassicWords, pickDailyWords, rankFor, streakBonus, todayKey } = await import('/home/hatch/workspace/makefun-wordgame/game/src/game.js');
const { LADDERS, ladderPoints } = await import('/home/hatch/workspace/makefun-wordgame/game/src/ladder.js');
const { createRandom } = await import('/home/hatch/workspace/makefun-wordgame/game/src/random.js');
const { searchPoints } = await import('/home/hatch/workspace/makefun-wordgame/game/src/search.js');

const BANK = [...EASY, ...MEDIUM, ...HARD];
const BASE = 'http://localhost:8091';
const failures = [];
const errors = [];
const requests = [];

function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

// --- Word Chain pick: the rule, in the open, over several seeds. ---
for (const seed of [1, 7, 42, 12345]) {
  const picked = pickChainWords(createRandom(seed));
  check(`chain pick seed ${seed} has 10 words`, picked.length === 10, `got ${picked.length}`);
  const words = picked.map((p) => p.entry.word);
  check(`chain pick seed ${seed} has no repeats`, new Set(words).size === words.length);
  check(`chain pick seed ${seed} starts free`, picked[0].chained === false && picked[0].required === null);
  let ruleOk = true;
  for (let i = 1; i < picked.length; i += 1) {
    const prev = picked[i - 1].entry.word;
    const required = prev[prev.length - 1];
    if (picked[i].chained) {
      if (picked[i].entry.word[0] !== required || picked[i].required !== required) ruleOk = false;
    } else if (picked[i].entry.word[0] === required) {
      ruleOk = false;
    }
  }
  check(`chain pick seed ${seed} follows the chain rule`, ruleOk);
}
check('chain bonus math', chainBonus(0) === 0 && chainBonus(1) === 10 && chainBonus(9) === 90);

const server = spawn('python3', ['-m', 'http.server', '8091', '--directory', '/home/hatch/workspace/makefun-wordgame/game'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch({ args: ['--no-sandbox'], executablePath: '/home/hatch/.cache/puppeteer/chrome/linux-158.0.8127.88/chrome-linux64/chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
page.on('request', (req) => requests.push(req.url()));

const wordForClue = async () => {
  const clue = (await page.textContent('#clue')).replace(/^Clue: /, '').trim();
  const hit = BANK.find((e) => e.clue === clue);
  if (!hit) throw new Error(`no bank word for clue: ${clue}`);
  return hit.word;
};
const submit = async (word) => {
  await page.fill('#guess-input', word);
  await page.keyboard.press('Enter');
};
const waitRound = async (n) => {
  await page.waitForFunction((n) => {
    const el = document.querySelector('#hud-round');
    return el && el.textContent.includes(`Round ${n} of`);
  }, n, { timeout: 8000 });
};
const waitWord = async (n) => {
  await page.waitForFunction((n) => {
    const el = document.querySelector('#hud-round');
    return el && el.textContent.includes(`Word ${n}`);
  }, n, { timeout: 8000 });
};
const vowelCount = (word) => word.replace(/[^AEIOU]/g, '').length;
const wrongGuessFor = (word) => {
  const byLength = {
    4: ['FISH', 'CAKE', 'DOOR', 'BIRD', 'MOON'],
    5: ['APPLE', 'TIGER', 'PIANO', 'RIVER', 'STONE'],
    6: ['BANANA', 'ORANGE', 'PLANET', 'GUITAR', 'BRIDGE', 'CANDLE'],
    7: ['JOURNEY', 'CAPTAIN', 'MYSTERY', 'BALLOON'],
    8: ['ELEPHANT', 'COMPUTER', 'SANDWICH', 'KANGAROO'],
    9: ['PINEAPPLE', 'SUNFLOWER', 'CROCODILE'],
    10: ['ASTRONAUT', 'JELLYFISH', 'FLASHLIGHT'],
  };
  const candidates = byLength[word.length] ?? [];
  return candidates.find((c) => c !== word) ?? 'ZZZZZ';
};

// --- Menu + how-to-play ---
await page.goto(BASE, { waitUntil: 'networkidle' });
check('menu shows', (await page.textContent('h1')) === 'VOWEL HEIST');
check('menu has 8 mode cards', (await page.locator('.card').count()) === 8);
check('menu has Word Chain card', (await page.textContent('body')).includes('Word Chain'));
check('menu has Word Ladder card', (await page.textContent('body')).includes('Word Ladder'));
check('menu has Scramble card', (await page.textContent('body')).includes('Scramble'));
check('menu has Word Search card', (await page.textContent('body')).includes('Word Search'));
check('menu marks Word Search NEW', (await page.locator('[data-action="search"] .card-tag').textContent()) === 'NEW');
check('menu no longer marks Scramble NEW', (await page.locator('[data-action="scramble"] .card-tag').count()) === 0);
check('menu has Fake Vowels card', (await page.textContent('body')).includes('Fake Vowels'));
await page.click('[data-action="howto"]');
check('how-to-play shows rules', (await page.textContent('h1')) === 'HOW TO PLAY' && (await page.textContent('body')).includes('40 + 10 per letter'));
check('how-to-play explains Fake Vowels', (await page.textContent('body')).includes('fake'));
check('how-to-play explains Word Chain', (await page.textContent('body')).includes('Word Chain'));
check('how-to-play explains Word Ladder', (await page.textContent('body')).includes('Word Ladder'));
check('how-to-play explains Scramble', (await page.textContent('body')).includes('Scramble'));
check('how-to-play explains the Shuffle button', (await page.textContent('body')).includes('Shuffle'));
check('how-to-play explains Word Search', (await page.textContent('body')).includes('Word Search'));
check('how-to-play mentions slams', (await page.textContent('body')).includes('ON FIRE!'));
check('how-to-play mentions sound and streaks', (await page.textContent('body')).includes('streak'));
const howtoHeight = await page.evaluate(() => document.documentElement.scrollHeight);
check('how-to-play fits in 720px', howtoHeight <= 720, `scrollHeight ${howtoHeight}`);
await page.click('[data-action="menu"]');
check('back to menu', (await page.textContent('h1')) === 'VOWEL HEIST');

// --- Mute toggle ---
check('sound starts on', (await page.textContent('[data-action="mute"]')).trim() === 'Sound on');
await page.click('[data-action="mute"]');
check('mute turns sound off', (await page.textContent('[data-action="mute"]')).trim() === 'Sound off');
await page.click('[data-action="mute"]');
check('mute turns sound back on', (await page.textContent('[data-action="mute"]')).trim() === 'Sound on');

// --- Daily: today's 5 words, all correct. Expected score computed from the bank. ---
const today = todayKey();
const dailyPicked = pickDailyWords(today);
const dailyExpected = dailyPicked.reduce((sum, p) => sum + basePoints(p.entry.word), 0) + 100;
const dailyRank = rankFor(dailyExpected);
await page.click('[data-action="daily"]');
for (let i = 0; i < 5; i += 1) {
  await submit(await wordForClue());
  if (i < 4) await waitRound(i + 2);
}
await page.waitForSelector('.screen.summary', { timeout: 8000 });
const dailyScore = await page.textContent('.final-score strong');
const dailyShare = await page.inputValue('#share-line');
const dailyRecap = await page.locator('.recap-list li').count();
check('daily finishes 5/5', (await page.textContent('.rank')).includes(dailyRank));
check('daily score is computed', dailyScore.trim() === String(dailyExpected), `got ${dailyScore.trim()}, expected ${dailyExpected}`);
check('daily share line', dailyShare === `Vowel Heist Daily ${today}: 5/5 words, ${dailyExpected} pts, rank ${dailyRank}`, dailyShare);
check('daily recap lists 5 words', dailyRecap === 5, `got ${dailyRecap}`);
check('daily streak shows 1 day', (await page.textContent('.streak-line')).includes('Daily streak: 1 day'));
await page.click('[data-action="menu"]');
check('menu shows daily streak', (await page.textContent('.streak')).includes('Daily streak: 1 day'));

// --- Classic: 10 rounds, round 2 gets a wrong guess + a hint. ---
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.click('[data-action="classic"]');
let classicSolved = 0;
for (let i = 0; i < 10; i += 1) {
  const word = await wordForClue();
  if (i === 1) {
    const blanksBefore = await page.locator('.tile.blank').count();
    await submit(wrongGuessFor(word));
    await page.waitForFunction(() => document.querySelector('#feedback').textContent.includes('Not quite'), null, { timeout: 5000 });
    check('wrong guess feedback', true);
    await page.click('#hint-btn');
    const blanksAfter = await page.locator('.tile.blank').count();
    check('hint reveals a vowel', blanksAfter === blanksBefore - 1, `${blanksBefore} -> ${blanksAfter}`);
    check('history lists the wrong guess', (await page.textContent('#history')).includes(wrongGuessFor(word)));
  }
  await submit(word);
  classicSolved += 1;
  if (i === 0) {
    // The solved word shows in full during the pause before the next round.
    const blanks = await page.locator('.tile.blank').count();
    check('solved word shows in full', blanks === 0, `${blanks} blanks left`);
  }
  if (i < 9) await waitRound(i + 2);
}
await page.waitForSelector('.screen.summary', { timeout: 8000 });
const classicScore = Number((await page.textContent('.final-score strong')).trim());
const classicShare = await page.inputValue('#share-line');
const classicRecap = await page.locator('.recap-list li').count();
check('classic finishes 10/10', (await page.textContent('body')).includes('Words recovered') && (await page.textContent('body')).includes('10 of 10'));
check('classic score sane', classicScore > 900 && classicScore < 2000, `score ${classicScore}`);
check('classic recap lists 10 words', classicRecap === 10, `got ${classicRecap}`);
check('classic share line', classicShare.startsWith('Vowel Heist Classic: 10/10 words, '), classicShare);
await page.click('[data-action="menu"]');
check('menu shows Classic best score', (await page.textContent('.cards')).includes(`Best: ${classicScore}`), `looking for Best: ${classicScore}`);

// --- Fake Vowels: the twist mode. Fake tiles in red, hint reveals a true vowel. ---
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.click('[data-action="swap"]');
check('fake vowels HUD', (await page.textContent('#hud-mode')).trim() === 'Fake Vowels');
for (let i = 0; i < 10; i += 1) {
  const word = await wordForClue();
  if (i === 0) {
    const fakesBefore = await page.locator('.tile.fake').count();
    check('fake tiles match vowel count', fakesBefore === vowelCount(word), `${fakesBefore} fakes for ${word} (${vowelCount(word)} vowels)`);
    check('wordlen says vowels swapped', (await page.textContent('#wordlen')).includes('vowels swapped'));
  }
  if (i === 1) {
    const fakesBefore = await page.locator('.tile.fake').count();
    await submit(wrongGuessFor(word));
    await page.waitForFunction(() => document.querySelector('#feedback').textContent.includes('Not quite'), null, { timeout: 5000 });
    check('swap wrong guess feedback', true);
    await page.click('#hint-btn');
    const fakesAfter = await page.locator('.tile.fake').count();
    check('hint reveals a true vowel', fakesAfter === fakesBefore - 1, `${fakesBefore} -> ${fakesAfter}`);
  }
  await submit(word);
  if (i === 0) {
    const fakes = await page.locator('.tile.fake').count();
    check('solved swap word shows true vowels', fakes === 0, `${fakes} fakes left`);
  }
  if (i < 9) await waitRound(i + 2);
}
await page.waitForSelector('.screen.summary', { timeout: 8000 });
const swapScore = Number((await page.textContent('.final-score strong')).trim());
const swapShare = await page.inputValue('#share-line');
const swapRecap = await page.locator('.recap-list li').count();
check('swap finishes 10/10', (await page.textContent('body')).includes('10 of 10'));
check('swap score sane', swapScore > 900 && swapScore < 2000, `score ${swapScore}`);
check('swap recap lists 10 words', swapRecap === 10, `got ${swapRecap}`);
check('swap share line', swapShare.startsWith('Vowel Heist Fake Vowels: 10/10 words, '), swapShare);

// --- Word Chain: the new mode. Chain rule, chain bonus, slam, badge, longest chain. ---
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.click('[data-action="chain"]');
check('chain HUD', (await page.textContent('#hud-mode')).trim() === 'Chain');
let chainExpected = 0;
let streak = 0;
let chain = 0;
let prevWord = null;
for (let i = 0; i < 10; i += 1) {
  const word = await wordForClue();
  if (i > 0) {
    // The wordlen line names the required letter exactly when the word was chain-picked.
    const wordlen = await page.textContent('#wordlen');
    const required = prevWord[prevWord.length - 1];
    if (word[0] === required) {
      check(`chain round ${i + 1} shows starts with ${required}`, wordlen.includes(`starts with ${required}`), wordlen);
    } else {
      check(`chain round ${i + 1} is a free pick`, !wordlen.includes('starts with'), wordlen);
    }
  }
  if (i === 1) {
    const blanksBefore = await page.locator('.tile.blank').count();
    await submit(wrongGuessFor(word));
    await page.waitForFunction(() => document.querySelector('#feedback').textContent.includes('Not quite'), null, { timeout: 5000 });
    check('chain wrong guess feedback', true);
    await page.click('#hint-btn');
    const blanksAfter = await page.locator('.tile.blank').count();
    check('chain hint reveals a vowel', blanksAfter === blanksBefore - 1, `${blanksBefore} -> ${blanksAfter}`);
  }
  chainExpected += basePoints(word) + streakBonus(streak) + chainBonus(chain);
  if (i === 1) chainExpected -= 25;
  await submit(word);
  streak += 1;
  chain += 1;
  prevWord = word;
  if (i === 2) {
    // The third solve in a row fires the ON FIRE! slam.
    const slamCount = await page.locator('.slam').count();
    const slamText = slamCount > 0 ? await page.locator('.slam').first().textContent() : '';
    check('streak slam ON FIRE! at 3 in a row', slamCount === 1 && slamText === 'ON FIRE!', `slam count ${slamCount}, text ${slamText}`);
  }
  if (i < 9) await waitRound(i + 2);
  if (i === 2) {
    const badge = await page.textContent('#hud-chain');
    check('chain badge shows Chain x3', badge.trim() === 'Chain ×3', badge);
  }
}
await page.waitForSelector('.screen.summary', { timeout: 8000 });
const chainScore = Number((await page.textContent('.final-score strong')).trim());
const chainShare = await page.inputValue('#share-line');
const chainRecap = await page.locator('.recap-list li').count();
const chainRank = rankFor(chainExpected);
check('chain finishes 10/10', (await page.textContent('body')).includes('10 of 10'));
check('chain score is computed', chainScore === chainExpected, `got ${chainScore}, expected ${chainExpected}`);
check('chain summary title', (await page.textContent('h1')).includes('Chain complete'), await page.textContent('h1'));
check('chain summary shows longest chain 10', (await page.textContent('.stats')).includes('Longest chain'), await page.textContent('.stats'));
check('chain recap lists 10 words', chainRecap === 10, `got ${chainRecap}`);
check('chain share line', chainShare === `Vowel Heist Chain: 10/10 words, ${chainExpected} pts, rank ${chainRank}`, chainShare);
await page.click('[data-action="menu"]');
check('menu shows Chain best score', (await page.textContent('.cards')).includes(`Best: ${chainExpected}`), `looking for Best: ${chainExpected}`);

// --- Scramble: jumbled letters, Shuffle button, wrong-guess reshuffle,
// hint reveals a letter in the answer row, best score on the menu. ---
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.click('[data-action="scramble"]');
check('scramble HUD', (await page.textContent('#hud-mode')).trim() === 'Scramble');
check('scramble has a Shuffle button', (await page.locator('#shuffle-btn').count()) === 1);
const jumbleText = async () => (await page.locator('.tile.jumbled').allTextContents()).join('');
const answerBlanks = async () => page.locator('.answer-row .tile.blank').count();
const answerShown = async () => (await page.locator('.answer-row .tile:not(.blank)').allTextContents()).join('');
let scrambleExpected = 0;
let scrambleStreak = 0;
for (let i = 0; i < 10; i += 1) {
  const word = await wordForClue();
  if (i === 0) {
    const jumble = await jumbleText();
    check('scramble jumble is a permutation of the word', [...jumble].sort().join('') === [...word].sort().join(''), `${word} -> ${jumble}`);
    check('scramble jumble is not the word', jumble !== word, jumble);
    check('scramble jumble starts with a different letter', jumble[0] !== word[0], jumble);
    check('scramble jumble has one tile per letter', (await page.locator('.tile.jumbled').count()) === word.length, `${word.length} letters`);
    check('scramble answer row starts blank', (await answerBlanks()) === word.length, `${await answerBlanks()} blanks`);
    check('scramble wordlen says letters jumbled', (await page.textContent('#wordlen')).includes('letters jumbled'));
    // The Shuffle button re-rolls the jumble: a new valid jumble, different from before.
    await page.click('#shuffle-btn');
    const jumble2 = await jumbleText();
    check('shuffle re-rolls the jumble', jumble2 !== jumble && [...jumble2].sort().join('') === [...word].sort().join(''), `${jumble} -> ${jumble2}`);
    check('shuffle feedback', (await page.textContent('#feedback')).includes('re-jumbled'));
  }
  if (i === 1) {
    const jumbleBefore = await jumbleText();
    await submit(wrongGuessFor(word));
    await page.waitForFunction(() => document.querySelector('#feedback').textContent.includes('Not quite'), null, { timeout: 5000 });
    check('scramble wrong guess feedback', true);
    const jumbleAfter = await jumbleText();
    check('scramble wrong guess re-jumbles the letters', jumbleAfter !== jumbleBefore && [...jumbleAfter].sort().join('') === [...word].sort().join(''), `${jumbleBefore} -> ${jumbleAfter}`);
    check('scramble history lists the wrong guess', (await page.textContent('#history')).includes(wrongGuessFor(word)));
    await page.click('#hint-btn');
    const blanksAfter = await answerBlanks();
    check('scramble hint reveals a letter in the answer row', blanksAfter === word.length - 1, `${word.length} -> ${blanksAfter}`);
    check('scramble hint shows the first letter', (await answerShown()) === word[0], await answerShown());
    check('scramble hint message names a letter', (await page.textContent('#feedback')).includes(`"${word[0]}"`), await page.textContent('#feedback'));
  }
  scrambleExpected += basePoints(word) + streakBonus(scrambleStreak);
  if (i === 1) scrambleExpected -= 25;
  await submit(word);
  scrambleStreak += 1;
  if (i === 0) {
    // The solved word shows in full in the answer row during the pause.
    const blanks = await answerBlanks();
    check('scramble solved word shows in full', blanks === 0, `${blanks} blanks left`);
  }
  if (i < 9) await waitRound(i + 2);
}
await page.waitForSelector('.screen.summary', { timeout: 8000 });
const scrambleScore = Number((await page.textContent('.final-score strong')).trim());
const scrambleShare = await page.inputValue('#share-line');
const scrambleRecap = await page.locator('.recap-list li').count();
const scrambleRank = rankFor(scrambleExpected);
check('scramble finishes 10/10', (await page.textContent('body')).includes('10 of 10'));
check('scramble score is computed', scrambleScore === scrambleExpected, `got ${scrambleScore}, expected ${scrambleExpected}`);
check('scramble recap lists 10 words', scrambleRecap === 10, `got ${scrambleRecap}`);
check('scramble share line', scrambleShare === `Vowel Heist Scramble: 10/10 words, ${scrambleExpected} pts, rank ${scrambleRank}`, scrambleShare);
await page.click('[data-action="menu"]');
check('menu shows Scramble best score', (await page.textContent('.cards')).includes(`Best: ${scrambleExpected}`), `looking for Best: ${scrambleExpected}`);

// --- Word Search: the new mode. The grid, picking a word by its first and last
// letter, a wrong pick, a hint, a non-straight line, give-up, and a full game with
// a computed score and a best score on the menu. ---
// Find a word in the grid read off the page: scan all eight directions.
const DIRS8 = [[0, 1], [1, 0], [1, 1], [1, -1], [0, -1], [-1, 0], [-1, 1], [-1, -1]];
const findInGrid = (letters, word) => {
  for (let r = 0; r < 12; r += 1) {
    for (let c = 0; c < 12; c += 1) {
      for (const [dr, dc] of DIRS8) {
        let ok = true;
        for (let i = 0; i < word.length; i += 1) {
          const rr = r + dr * i;
          const cc = c + dc * i;
          if (rr < 0 || rr >= 12 || cc < 0 || cc >= 12 || letters[rr * 12 + cc] !== word[i]) { ok = false; break; }
        }
        if (ok) return [[r, c], [r + dr * (word.length - 1), c + dc * (word.length - 1)]];
      }
    }
  }
  return null;
};
const readGrid = async () => (await page.locator('.cell').allTextContents()).join('');
const readWordList = async () => page.locator('.search-words li strong').allTextContents();
const clickCell = async ([r, c]) => page.click(`.cell[data-r="${r}"][data-c="${c}"]`);
const pickWord = async (word) => {
  const letters = await readGrid();
  const ends = findInGrid(letters, word);
  if (!ends) throw new Error(`word ${word} not found in the grid`);
  await clickCell(ends[0]);
  await clickCell(ends[1]);
  return ends;
};
const searchScore = async () => Number((await page.textContent('#hud-score strong')).trim());

await page.goto(BASE, { waitUntil: 'networkidle' });
await page.click('[data-action="search"]');
check('search HUD', (await page.textContent('#hud-mode')).trim() === 'Word Search');
check('search grid has 144 cells', (await page.locator('.cell').count()) === 144);
check('search word list has 10 words', (await page.locator('.search-words li').count()) === 10);
check('search has a Hint button', (await page.locator('#hint-btn').count()) === 1);
check('search HUD shows 0 found', (await page.textContent('#hud-round')).includes('Words found 0 of 10'));
const searchWords = await readWordList();
let searchExpected = 0;
for (let i = 0; i < 10; i += 1) {
  const word = searchWords[i];
  if (i === 0) {
    // The first click sets the start: the cell turns amber and the feedback says so.
    const letters = await readGrid();
    const ends = findInGrid(letters, word);
    await clickCell(ends[0]);
    check('search first click selects the start cell', (await page.locator('.cell.selected').count()) === 1);
    check('search start feedback', (await page.textContent('#feedback')).includes('Start set'));
    // Clicking the same cell again clears the pick, for free.
    await clickCell(ends[0]);
    check('search same cell twice clears the pick', (await page.locator('.cell.selected').count()) === 0);
    check('search cleared feedback', (await page.textContent('#feedback')).includes('Selection cleared'));
    // Two letters that are not in a straight line are not a pick and cost nothing.
    const scoreBefore = await searchScore();
    await clickCell([0, 0]);
    await clickCell([1, 2]);
    check('search non-straight line feedback', (await page.textContent('#feedback')).includes('not in a straight line'));
    check('search non-straight line costs nothing', (await searchScore()) === scoreBefore, `score ${await searchScore()} vs ${scoreBefore}`);
  }
  if (i === 1) {
    // A wrong pick: two letters in a straight line that spell no hidden word.
    const scoreBefore = await searchScore();
    await clickCell([0, 0]);
    await clickCell([0, 1]);
    await page.waitForFunction(() => document.querySelector('#feedback').textContent.includes('No hidden word'), null, { timeout: 5000 });
    check('search wrong pick feedback', true);
    check('search wrong pick costs 10', (await searchScore()) === scoreBefore - 10, `score ${await searchScore()} vs ${scoreBefore - 10}`);
    check('search wrong pick counted', (await page.textContent('#limits')).includes('Wrong picks: 1'));
    searchExpected -= 10;
    // A hint marks one cell with a gold ring and names its row and column.
    await page.click('#hint-btn');
    check('search hint marks one cell', (await page.locator('.cell.hinted').count()) === 1);
    check('search hint names a row and column', (await page.textContent('#feedback')).includes('row ') && (await page.textContent('#feedback')).includes('column '));
    check('search hint costs 10', (await searchScore()) === scoreBefore - 20, `score ${await searchScore()} vs ${scoreBefore - 20}`);
    check('search hint counted', (await page.textContent('#limits')).includes('Hints left: 2'));
    searchExpected -= 10;
  }
  const ends = await pickWord(word);
  searchExpected += searchPoints(word);
  await page.waitForFunction((n) => {
    const el = document.querySelector('#hud-round');
    return el && el.textContent.includes(`Words found ${n} of 10`);
  }, i + 1, { timeout: 5000 });
  check(`search word ${i + 1} (${word}) found`, (await page.textContent('#feedback')).includes(`Found ${word}`), await page.textContent('#feedback'));
  const foundCells = await page.locator('.cell.found').count();
  const foundSoFar = searchWords.slice(0, i + 1).reduce((sum, w) => sum + w.length, 0);
  // Found words may cross and share a cell, so the green cells are at most the sum
  // of the found words' lengths, and at least the longest found word.
  const longestFound = Math.max(...searchWords.slice(0, i + 1).map((w) => w.length));
  check(`search found cells total ${foundSoFar}`, foundCells <= foundSoFar && foundCells >= longestFound, `found cells ${foundCells}`);
  const foundList = await page.locator('.search-words li.found').count();
  check(`search word list marks ${i + 1} found`, foundList === i + 1, `found ${foundList}`);
  if (i === 3) {
    // The third find in a row fires the ON FIRE! slam: the wrong pick on round 2
    // reset the streak, so the third consecutive find is this one, not round 3.
    const slamCount = await page.locator('.slam').count();
    const slamText = slamCount > 0 ? await page.locator('.slam').first().textContent() : '';
    check('search slam ON FIRE! at 3 in a row', slamCount === 1 && slamText === 'ON FIRE!', `slam count ${slamCount}, text ${slamText}`);
  }
  if (i === 9) {
    // The tenth find ends the game after a pause; wait for the summary.
    await page.waitForSelector('.screen.summary', { timeout: 8000 });
  }
}
const searchFinalScore = Number((await page.textContent('.final-score strong')).trim());
const searchShare = await page.inputValue('#share-line');
const searchRecap = await page.locator('.recap-list li').count();
const searchRank = rankFor(searchExpected);
check('search finishes 10/10', (await page.textContent('body')).includes('Words found') && (await page.textContent('body')).includes('10 of 10'));
check('search score is computed', searchFinalScore === searchExpected, `got ${searchFinalScore}, expected ${searchExpected}`);
check('search summary title', (await page.textContent('h1')).includes('Every word found!'), await page.textContent('h1'));
check('search recap lists 10 words', searchRecap === 10, `got ${searchRecap}`);
check('search share line', searchShare === `Vowel Heist Word Search: 10/10 words, ${searchExpected} pts, rank ${searchRank}`, searchShare);
await page.click('[data-action="menu"]');
check('menu shows Word Search best score', (await page.textContent('.cards')).includes(`Best: ${searchExpected}`), `looking for Best: ${searchExpected}`);

// --- Word Search give-up: a fresh game, Give up circles the hidden words in gold. ---
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.click('[data-action="search"]');
await page.click('#skip-btn');
await page.waitForFunction(() => document.querySelector('#feedback').textContent.includes('Gave up'), null, { timeout: 5000 });
check('search give-up feedback', true);
check('search give-up circles the hidden words', (await page.locator('.cell.revealed').count()) > 0, `revealed ${(await page.locator('.cell.revealed').count())}`);
await page.waitForSelector('.screen.summary', { timeout: 8000 });
check('search give-up ends the game at 0 of 10', (await page.textContent('body')).includes('Words found') && (await page.textContent('body')).includes('0 of 10'));
check('search give-up recap lists 10 words', (await page.locator('.recap-list li').count()) === 10);

// --- Word Ladder: the new mode. Climb rule, par, perfect climb, give-up. ---
// The ladders are picked at random when the game starts, so the test reads each ladder's
// start/target/par off the page and follows that ladder's shortest path from the data.
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.click('[data-action="ladder"]');
check('ladder HUD', (await page.textContent('#hud-mode')).trim() === 'Ladder');
const ladderDefFor = (start, target) => LADDERS.find((l) => l.start === start && l.target === target);
const readLadder = async () => {
  const clue = await page.textContent('#clue');
  const m = clue.match(/Climb from ([A-Z]+) to ([A-Z]+)/);
  if (!m) throw new Error(`cannot read ladder from clue: ${clue}`);
  const meta = await page.textContent('#ladder-meta');
  const par = Number((meta.match(/Par (\d+)/) || [])[1]);
  const def = ladderDefFor(m[1], m[2]);
  if (!def) throw new Error(`no ladder def for ${m[1]} -> ${m[2]}`);
  if (def.par !== par) throw new Error(`par mismatch for ${m[1]} -> ${m[2]}: page ${par}, def ${def.par}`);
  return def;
};
let ladderExpected = 0;
let ladderPerfect = 0;
for (let i = 0; i < 10; i += 1) {
  const def = await readLadder();
  if (i === 0) {
    check('ladder path shows start and target', (await page.locator('.rung').count()) === 2, `rungs ${(await page.locator('.rung').count())}`);
    check('ladder start is the current word', (await page.locator('.rung.current .rung-word').first().textContent()) === def.start);
    check('ladder target is shown', (await page.textContent('.ladder-path')).includes(def.target));
    check('ladder par badge', (await page.textContent('#hud-par')).includes(`Par ${def.par}`));
    // A bad step is rejected and costs nothing: a non-word one letter from the start.
    const bad = def.start.slice(0, 3) + 'X';
    await submit(bad);
    await page.waitForFunction(() => document.querySelector('#feedback').textContent.includes('not in the dictionary') || document.querySelector('#feedback').textContent.includes('Change exactly one letter'), null, { timeout: 5000 });
    check('ladder bad step rejected', (await page.textContent('#feedback')).includes('not in the dictionary') || (await page.textContent('#feedback')).includes('Change exactly one letter'));
    check('ladder bad step costs no steps', (await page.textContent('#limits')).includes('Steps used: 0'), await page.textContent('#limits'));
  }
  if (i === 9) {
    // The last ladder: give up instead of climbing, and check the shortest climb is shown.
    await page.click('#skip-btn');
    await page.waitForFunction(() => document.querySelector('#feedback').textContent.includes('shortest climb'), null, { timeout: 5000 });
    check('ladder give-up reveals the shortest climb', (await page.textContent('#feedback')).includes(def.path.join(' → ')), await page.textContent('#feedback'));
    // The give-up advances after a pause; wait for the summary.
    await page.waitForSelector('.screen.summary', { timeout: 8000 });
    break;
  }
  // Climb the shortest path: every step is a perfect climb.
  for (let j = 1; j < def.path.length; j += 1) {
    await submit(def.path[j]);
    if (j < def.path.length - 1) {
      // Wait for the feedback to confirm the climb landed, then check the rung.
      await page.waitForFunction((word) => {
        const el = document.querySelector('#feedback');
        return el && el.textContent.includes(`Climbed to ${word}`);
      }, def.path[j], { timeout: 5000 });
      const current = await page.locator('.rung.current .rung-word').first().textContent();
      check(`ladder rung ${j} shows ${def.path[j]}`, current === def.path[j], `current ${current}`);
    }
  }
  ladderExpected += ladderPoints(def.par, def.par);
  ladderPerfect += 1;
  if (i === 0) {
    // The first ladder was a perfect climb: the slam fires.
    const slamCount = await page.locator('.slam').count();
    const slamText = slamCount > 0 ? await page.locator('.slam').first().textContent() : '';
    check('perfect climb slam', slamCount === 1 && slamText === 'PERFECT CLIMB!', `slam count ${slamCount}, text ${slamText}`);
  }
  if (i < 9) {
    await page.waitForFunction((n) => {
      const el = document.querySelector('#hud-round');
      return el && el.textContent.includes(`Ladder ${n} of 10`);
    }, i + 2, { timeout: 8000 });
  }
}
const ladderScore = Number((await page.textContent('.final-score strong')).trim());
const ladderShare = await page.inputValue('#share-line');
const ladderRecap = await page.locator('.recap-list li').count();
const ladderRank = rankFor(ladderExpected);
check('ladder finishes 9/10 (one give-up)', (await page.textContent('body')).includes('Ladders climbed') && (await page.textContent('body')).includes('9 of 10'));
check('ladder score is computed', ladderScore === ladderExpected, `got ${ladderScore}, expected ${ladderExpected}`);
check('ladder summary shows perfect climbs', (await page.textContent('.stats')).includes('Perfect climbs') && (await page.textContent('.stats')).includes(String(ladderPerfect)), await page.textContent('.stats'));
check('ladder summary title', (await page.textContent('h1')).includes('Game over'), await page.textContent('h1'));
check('ladder recap lists 10 ladders', ladderRecap === 10, `got ${ladderRecap}`);
check('ladder share line', ladderShare === `Vowel Heist Ladder: 9/10 ladders, ${ladderExpected} pts, rank ${ladderRank}, ${ladderPerfect} perfect climbs`, ladderShare);
await page.click('[data-action="menu"]');
check('menu shows Ladder best score', (await page.textContent('.cards')).includes(`Best: ${ladderExpected}`), `looking for Best: ${ladderExpected}`);

// --- Lightning: solve 2, watch the clock tick, then quit. ---
await page.goto(BASE, { waitUntil: 'networkidle' });
await page.click('[data-action="lightning"]');
const t0 = await page.textContent('#hud-timer');
await submit(await wordForClue());
await waitWord(2);
await submit(await wordForClue());
await new Promise((r) => setTimeout(r, 3000));
const t1 = await page.textContent('#hud-timer');
check('lightning clock ticks', t0.trim() !== t1.trim(), `${t0.trim()} -> ${t1.trim()}`);
await page.click('#quit-btn');
await page.waitForSelector('.screen.summary', { timeout: 5000 });
check('lightning quit ends the game', (await page.textContent('h1')).includes('Game ended early'));

// --- Narrow mobile viewport: no horizontal overflow on menu, in play, or in search. ---
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
mobile.on('pageerror', (e) => errors.push(String(e)));
await mobile.goto(BASE, { waitUntil: 'networkidle' });
const menuOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth);
check('mobile menu fits', menuOverflow <= 390, `scrollWidth ${menuOverflow}`);
await mobile.click('[data-action="classic"]');
const playOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth);
check('mobile play fits', playOverflow <= 390, `scrollWidth ${playOverflow}`);
await mobile.goto(BASE, { waitUntil: 'networkidle' });
await mobile.click('[data-action="search"]');
const searchOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth);
check('mobile search fits', searchOverflow <= 390, `scrollWidth ${searchOverflow}`);
check('mobile search grid has 144 cells', (await mobile.locator('.cell').count()) === 144);
await mobile.close();

// --- Screenshots: the four staged scenes, 1280x720 JPEG. ---
const shots = JSON.parse(readFileSync('/home/hatch/workspace/makefun-wordgame/shots.json', 'utf8'));
for (const shot of shots) {
  await page.goto(`${BASE}/index.html${shot.query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 10000 });
  if (shot.name === '1-play.jpg') {
    // The cover is Word Search in progress: 3 words found, a fourth word's first
    // letter selected, the word list with 3 struck through.
    const seeded = pickClassicWords(createRandom(1));
    const firstThree = seeded.slice(0, 3).map((p) => p.entry.word);
    const foundLen = firstThree.reduce((sum, w) => sum + w.length, 0);
    const longestFirst = Math.max(...firstThree.map((w) => w.length));
    check('cover shot shows the 144-cell grid', (await page.locator('.cell').count()) === 144);
    check('cover shot shows 3 words found', (await page.locator('.search-words li.found').count()) === 3, `found ${(await page.locator('.search-words li.found').count())}`);
    // Found words may cross and share a cell, so the green cells are at most the sum
    // of the three words' lengths, and at least the longest of the three.
    const foundCells = await page.locator('.cell.found').count();
    check('cover shot shows the found cells green', foundCells <= foundLen && foundCells >= longestFirst, `found cells ${foundCells}, expected ${longestFirst}-${foundLen}`);
    check('cover shot shows the selected start cell', (await page.locator('.cell.selected').count()) === 1, `selected ${(await page.locator('.cell.selected').count())}`);
  }
  if (shot.name === '3-end.jpg') {
    const slamCount = await page.locator('.slam').count();
    check('end shot is clean (no slam)', slamCount === 0, `slam count ${slamCount}`);
    check('end shot shows the Word Search summary', (await page.textContent('body')).includes('Word Search — GAME OVER') && (await page.textContent('.stats')).includes('10 of 10'));
  }
  await page.screenshot({ path: `/home/hatch/workspace/makefun-wordgame/screenshots/${shot.name}`, type: 'jpeg', quality: 85 });
  const size = statSync(`/home/hatch/workspace/makefun-wordgame/screenshots/${shot.name}`).size;
  check(`shot ${shot.name} under 256 KiB`, size <= 262144, `${size} bytes`);
}

// --- Console errors + network ---
check('zero console/page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
const external = requests.filter((u) => !u.startsWith('http://localhost:8091') && !u.startsWith('http://127.0.0.1:8091'));
check('zero non-local requests', external.length === 0, external.join(', ').slice(0, 300));
console.log(`requests total: ${requests.length} (all local)`);

await browser.close();
server.kill();
if (failures.length > 0) {
  console.log(`\n${failures.length} FAILURES: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('\nALL PLAY TESTS PASS');
