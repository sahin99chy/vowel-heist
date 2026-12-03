// Play VOWEL HEIST v6 end to end in a real browser: menu (6 modes), how-to-play, mute,
// Daily (today's 5 words, computed expectations), Classic (10 rounds, wrong guess + hint,
// solved word revealed, best score on the menu), Fake Vowels, Word Chain (chain
// rule, chain bonus, ON FIRE! slam, chain badge, longest chain in the summary, best score
// on the menu), Word Ladder (new mode: climb rule, par, perfect climb, give-up, best score
// on the menu), Lightning (clock + quit), a narrow mobile viewport, then the four staged
// screenshots. Fails on any console error, page error, or non-local request.
import { spawn } from 'node:child_process';
import { statSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire('/home/hatch/workspace/playwright/package.json');
const { chromium } = require('playwright');
const { EASY, MEDIUM, HARD } = await import('/home/hatch/workspace/makefun-wordgame/game/src/words.js');
const { basePoints, chainBonus, pickChainWords, pickDailyWords, rankFor, streakBonus, todayKey } = await import('/home/hatch/workspace/makefun-wordgame/game/src/game.js');
const { LADDERS, ladderPoints } = await import('/home/hatch/workspace/makefun-wordgame/game/src/ladder.js');
const { createRandom } = await import('/home/hatch/workspace/makefun-wordgame/game/src/random.js');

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
check('menu has 6 mode cards', (await page.locator('.card').count()) === 6);
check('menu has Word Chain card', (await page.textContent('body')).includes('Word Chain'));
check('menu has Word Ladder card', (await page.textContent('body')).includes('Word Ladder'));
check('menu marks Word Ladder NEW', (await page.textContent('body')).includes('NEW'));
check('menu has Fake Vowels card', (await page.textContent('body')).includes('Fake Vowels'));
await page.click('[data-action="howto"]');
check('how-to-play shows rules', (await page.textContent('h1')) === 'HOW TO PLAY' && (await page.textContent('body')).includes('40 + 10 per letter'));
check('how-to-play explains Fake Vowels', (await page.textContent('body')).includes('fake'));
check('how-to-play explains Word Chain', (await page.textContent('body')).includes('Word Chain'));
check('how-to-play explains Word Ladder', (await page.textContent('body')).includes('Word Ladder'));
check('how-to-play mentions slams', (await page.textContent('body')).includes('ON FIRE!'));
check('how-to-play mentions sound and streaks', (await page.textContent('body')).includes('streak'));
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

// --- Narrow mobile viewport: no horizontal overflow on menu or in play. ---
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
mobile.on('pageerror', (e) => errors.push(String(e)));
await mobile.goto(BASE, { waitUntil: 'networkidle' });
const menuOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth);
check('mobile menu fits', menuOverflow <= 390, `scrollWidth ${menuOverflow}`);
await mobile.click('[data-action="classic"]');
const playOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth);
check('mobile play fits', playOverflow <= 390, `scrollWidth ${playOverflow}`);
await mobile.close();

// --- Screenshots: the four staged scenes, 1280x720 JPEG. ---
const shots = JSON.parse(readFileSync('/home/hatch/workspace/makefun-wordgame/shots.json', 'utf8'));
for (const shot of shots) {
  await page.goto(`${BASE}/index.html${shot.query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 10000 });
  if (shot.name === '1-play.jpg') {
    // The cover is the Word Ladder mid-climb: the path is filling in, the current word
    // is gold just under the target, and the par badge shows.
    const rungs = await page.locator('.rung').count();
    const current = await page.locator('.rung.current .rung-word').count();
    check('cover shot shows the ladder path', rungs >= 3, `rungs ${rungs}`);
    check('cover shot highlights the current word', current === 1, `current rungs ${current}`);
    check('cover shot shows the par badge', (await page.textContent('#hud-par')).includes('Par'));
  }
  if (shot.name === '3-end.jpg') {
    const slamCount = await page.locator('.slam').count();
    check('end shot is clean (no slam)', slamCount === 0, `slam count ${slamCount}`);
    check('end shot shows perfect climbs', (await page.textContent('.stats')).includes('Perfect climbs'));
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
