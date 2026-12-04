// Drawing only: the game's state in, DOM out. Every screen is plain HTML with big, readable
// text, so a screenshot shrunk to a contact sheet still reads. The play screen is rendered
// once per round and then refreshed in place (updatePlay) so the guess box never loses focus.
import { answerTiles, skeletonTiles, swapTiles } from './game.js';
import { isMuted } from './sound.js';

/** Escape text before it goes into the page. */
export function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** The word as letter tiles: consonants shown, stolen vowels blank. In Fake Vowels mode
 * the vowels shown are fakes, in red, until a hint or a solve reveals the true letter.
 * In Scramble mode the tiles are the word's letters jumbled, with an answer row under
 * them that fills in as hints reveal letters — and in full when the word is solved. */
export function skeletonHtml(round) {
  if (round.scramble) {
    const jumble = [...round.scrambled].map((letter, i) => (
      `<span class="tile jumbled" style="animation-delay:${i * 45}ms" aria-hidden="true">${esc(letter)}</span>`
    )).join('');
    const answer = answerTiles(round.word, round.revealed)
      .map((letter) => (letter === null
        ? '<span class="tile blank" aria-hidden="true">_</span>'
        : `<span class="tile">${esc(letter)}</span>`))
      .join('');
    return `${jumble}<div class="answer-row" aria-label="The answer so far">${answer}</div>`;
  }
  if (round.swap) {
    return swapTiles(round.word, round.revealed, round.swapped)
      .map((tile) => (tile.fake
        ? `<span class="tile fake" aria-hidden="true">${esc(tile.letter)}</span>`
        : `<span class="tile">${esc(tile.letter)}</span>`))
      .join('');
  }
  return skeletonTiles(round.word, round.revealed)
    .map((letter) => (letter === null
      ? '<span class="tile blank" aria-hidden="true">_</span>'
      : `<span class="tile">${esc(letter)}</span>`))
    .join('');
}

/** The guesses so far this round, newest last, with a tick or a cross each. */
export function historyHtml(round) {
  if (round.guesses.length === 0) return '<p class="history-empty">No guesses yet.</p>';
  return `<ul class="history">${round.guesses.map((g) => (
    `<li class="${g.correct ? 'good' : 'bad'}">${g.correct ? '✓' : '✗'} ${esc(g.text.toUpperCase())}</li>`
  )).join('')}</ul>`;
}

function modeCard(mode, title, lines, cta, opts = {}) {
  const best = opts.best > 0 ? `<span class="card-best">Best: ${opts.best}</span>` : '';
  const tag = opts.tag ? `<span class="card-tag">${opts.tag}</span>` : '';
  return `<button class="card${opts.wide ? ' wide' : ''}${opts.beam ? ' beam' : ''}" type="button" data-action="${mode}">
    <span class="card-title">${title}${tag}</span>
    ${lines.map((line) => `<span class="card-line">${line}</span>`).join('')}
    ${best}
    <span class="card-cta">${cta}</span>
  </button>`;
}

/** The menu: the title, the twist in one line, and the eight ways to play. */
export function renderMenu(app, state) {
  app.innerHTML = `
  <main class="screen menu">
    <p class="kicker">A WORD GAME</p>
    <h1>VOWEL HEIST</h1>
    <p class="tagline">Someone stole all the vowels from the dictionary.<br>Recover them, one word at a time.</p>
    <div class="cards">
      ${modeCard('classic', 'Classic', ['10 rounds', '3 short · 4 medium · 3 long', '3 wrong guesses ends a round'], 'Play Classic →', { best: state.bests.classic })}
      ${modeCard('swap', 'Fake Vowels', ['10 rounds', 'Every vowel replaced by a fake', 'Spot the fakes, steal the real word back'], 'Play Fake Vowels →', { best: state.bests.swap })}
      ${modeCard('chain', 'Word Chain', ['10 rounds', 'Each word starts with the last letter of the last one', 'Keep the chain alive for bonus points'], 'Play Word Chain →', { best: state.bests.chain })}
      ${modeCard('lightning', 'Lightning', ['60 seconds on the clock', 'As many words as you can', '2 wrong guesses ends a word'], 'Play Lightning →', { best: state.bests.lightning })}
      ${modeCard('daily', 'Daily Puzzle', ['5 words, new every day', 'The same set for everyone', `Today: ${esc(state.dailyKey)}`], 'Play Daily →', { best: state.bests.daily })}
      ${modeCard('ladder', 'Word Ladder', ['10 ladders', 'Climb from one word to another, one letter at a time', 'Par is the shortest climb; a perfect climb earns a bonus'], 'Play Word Ladder →', { best: state.bests.ladder })}
      ${modeCard('scramble', 'Scramble', ['10 rounds', 'The letters are jumbled — unscramble the word', 'Shuffle re-rolls the letters for free'], 'Play Scramble →', { best: state.bests.scramble })}
      ${modeCard('search', 'Word Search', ['10 words hidden in a 12×12 grid', 'Click the first letter, then the last, to circle a word', 'Across, down or diagonal — forwards or backwards'], 'Play Word Search →', { best: state.bests.search, tag: 'NEW', wide: true, beam: true })}
    </div>
    <div class="menu-foot">
      <button class="btn ghost" type="button" data-action="howto">How to play</button>
      <button class="btn ghost" type="button" data-action="mute">${isMuted() ? 'Sound off' : 'Sound on'}</button>
      ${state.dailyStreak > 0 ? `<p class="streak">Daily streak: <strong>${state.dailyStreak} day${state.dailyStreak === 1 ? '' : 's'}</strong></p>` : '<p class="best">No games played yet. The vowels are waiting.</p>'}
    </div>
  </main>`;
  announce(app, 'Vowel Heist. Pick Classic, Fake Vowels, Word Chain, Lightning, Daily, Word Ladder, Scramble or Word Search, or read how to play.');
}

/** The how-to-play screen: the twist, the rules, the controls and the scoring, all on screen. */
export function renderHowTo(app, from) {
  app.innerHTML = `
  <main class="screen howto">
    <h1>HOW TO PLAY</h1>
    <p class="howto-lede">The vowels have been stolen. Every round shows a real word with its vowels
    blanked out, plus a clue. Type the full word to steal it back.</p>
    <div class="howto-grid">
      <section>
        <h2>The twist</h2>
        <p>COMPUTER becomes <strong>C _ M P _ T _ R</strong>. Only the vowels are gone, so the
        consonants and the clue are all you get. Guess the whole word, vowels included.</p>
      </section>
      <section>
        <h2>Controls</h2>
        <p><strong>Type your guess</strong> and press <strong>Enter</strong>, or click <strong>Submit</strong>.
        <strong>Hint</strong> reveals one vowel. <strong>Skip</strong> gives up on the word.
        <strong>Quit</strong> ends the game. Mouse and keyboard both work.</p>
      </section>
      <section>
        <h2>Scoring</h2>
        <p>Each word is worth <strong>40 + 10 per letter</strong>. A wrong guess costs
        <strong>15</strong>, a hint costs <strong>10</strong>, and a streak of correct answers adds
        <strong>10 per win in a row</strong>. Lightning adds <strong>1 point per second left</strong>
        when you solve a word.</p>
      </section>
      <section>
        <h2>The modes</h2>
        <p><strong>Classic</strong>: 10 rounds, 2 hints a round. <strong>Fake Vowels</strong>: 10 rounds,
        the vowels are fakes — COMPUTER becomes <strong>C U M P E T O R</strong>, the red letters
        are the fakes, and a hint reveals one true vowel. <strong>Word Chain</strong>: 10 rounds,
        each word starts with the last letter of the last one; every link adds <strong>10 bonus
        points</strong>, and a wrong answer or a skip breaks the chain. <strong>Word Ladder</strong>:
        10 ladders, climb word to word changing <strong>one letter at a time</strong>;
        <strong>par</strong> is the shortest climb, and solving in par is a <strong>perfect
        climb</strong> worth a bonus. <strong>Scramble</strong>: 10 rounds, the letters are jumbled;
        <strong>Shuffle</strong> re-rolls them for free. <strong>Word Search</strong>: 10 words hidden
        in a 12×12 grid — click the first letter of a word, then its last, to circle it; a hint
        marks a word's first letter, and a wrong pick costs <strong>10 points</strong>.
        <strong>Lightning</strong>: 60 seconds, 1 hint a word. <strong>Daily</strong>: 5 words, the
        same for everyone that day.</p>
      </section>
      <section>
        <h2>Sound, streaks &amp; slams</h2>
        <p>Short sounds play for a recovered word, a wrong guess and a hint — turn them off with
        <strong>Sound off</strong> on the menu. Finish the Daily puzzle on consecutive
        days to build a <strong>streak</strong>. Solve 3 in a row and the game shouts
        <strong>ON FIRE!</strong>, 5 is <strong>UNSTOPPABLE!</strong>, 8 is
        <strong>LEGENDARY!</strong>.</p>
      </section>
    </div>
    <div class="howto-foot">
      <button class="btn" type="button" data-action="${from === 'menu' ? 'menu' : 'back'}">Got it — back to the game</button>
    </div>
  </main>`;
  announce(app, 'How to play. The vowels have been stolen. Type the full word to recover it.');
}

/** The line under the clue: length, vowels, band, and in Word Chain the letter it starts with. */
function wordlenText(round) {
  const vowels = round.word.replace(/[^AEIOU]/g, '').length;
  const base = round.scramble
    ? `${round.word.length} letters · letters jumbled · ${esc(round.band)}`
    : `${round.word.length} letters · ${vowels} ${round.swap ? 'vowels swapped' : 'vowels stolen'} · ${esc(round.band)}`;
  return round.chained && round.required ? `${base} · starts with ${esc(round.required)}` : base;
}

/** The play screen shell: HUD, clue, skeleton, guess box, feedback, history, actions. */
export function renderPlay(app, game) {
  const round = game.round;
  app.innerHTML = `
  <main class="screen play">
    <header class="hud">
      <span class="hud-item" id="hud-mode">${esc(game.modeLabel)}</span>
      <span class="hud-item" id="hud-round">${game.mode === 'lightning' ? `Word ${game.roundIndex + 1}` : `Round ${game.roundIndex + 1} of ${game.words.length}`}</span>
      <span class="hud-item" id="hud-score">Score <strong>${game.score}</strong></span>
      <span class="hud-item" id="hud-streak">Streak <strong>${game.streak}</strong></span>
      ${game.mode === 'chain' ? `<span class="hud-item chain-badge" id="hud-chain">Chain ×${game.chain}</span>` : ''}
      ${game.mode === 'lightning' ? `<span class="hud-item timer" id="hud-timer">${game.clockSeconds ?? 60}s</span>` : ''}
    </header>
    <section class="round">
      <p class="clue" id="clue">Clue: ${esc(round.entry.clue)}</p>
      <p class="wordlen" id="wordlen">${wordlenText(round)}</p>
      <div class="skeleton" id="skeleton" aria-label="The word with its vowels hidden">${skeletonHtml(round)}</div>
      <form id="guess-form" autocomplete="off">
        <label for="guess-input">Your answer</label>
        <div class="guess-row">
          <input id="guess-input" name="guess" type="text" maxlength="12" placeholder="Type the full word…" autofocus>
          <button class="btn" id="submit-btn" type="submit">Submit ↵</button>
        </div>
      </form>
      <p class="feedback" id="feedback" role="status">${esc(game.feedback)}</p>
      <div class="history-box">
        <h2>Your guesses</h2>
        <div id="history">${historyHtml(round)}</div>
      </div>
      <div class="actions">
        <button class="btn ghost" id="hint-btn" type="button" data-action="hint">Hint (−10)</button>
        ${game.mode === 'scramble' ? '<button class="btn ghost" id="shuffle-btn" type="button" data-action="shuffle">Shuffle ↻</button>' : ''}
        <button class="btn ghost" id="skip-btn" type="button" data-action="skip">Skip</button>
        <button class="btn ghost" id="quit-btn" type="button" data-action="quit">Quit</button>
        <button class="btn ghost" id="mute-btn" type="button" data-action="mute">${isMuted() ? 'Sound off' : 'Sound on'}</button>
        <span class="limits" id="limits">Hints left: ${round.maxHints - round.hintsUsed} · Tries left: ${round.maxWrong - round.wrongGuesses}</span>
      </div>
    </section>
  </main>`;
  const input = app.querySelector('#guess-input');
  if (input) input.focus();
}

/** Refresh the play screen in place after a guess, a hint or a skip. */
export function updatePlay(app, game) {
  const round = game.round;
  const set = (id, value) => {
    const el = app.querySelector(`#${id}`);
    if (el) el.innerHTML = value;
  };
  set('hud-round', game.mode === 'lightning' ? `Word ${game.roundIndex + 1}` : `Round ${game.roundIndex + 1} of ${game.words.length}`);
  set('hud-score', `Score <strong>${game.score}</strong>`);
  set('hud-streak', `Streak <strong>${game.streak}</strong>`);
  if (game.mode === 'lightning') set('hud-timer', `${game.clockSeconds ?? 60}s`);
  set('clue', `Clue: ${esc(round.entry.clue)}`);
  set('wordlen', wordlenText(round));
  const chain = app.querySelector('#hud-chain');
  if (chain) chain.textContent = `Chain ×${game.chain}`;
  set('skeleton', skeletonHtml(round));
  set('feedback', esc(game.feedback));
  set('history', historyHtml(round));
  set('limits', `Hints left: ${round.maxHints - round.hintsUsed} · Tries left: ${round.maxWrong - round.wrongGuesses}`);
  const timer = app.querySelector('#hud-timer');
  if (timer) timer.classList.toggle('urgent', game.mode === 'lightning' && (game.clockSeconds ?? 60) <= 10);
  const input = app.querySelector('#guess-input');
  if (input) input.focus();
}

/** The ladder rungs, top down: the target at the top, the rungs climbed so far below it
 * (most recent first, so the current word sits just under the target), and the start
 * word at the bottom. The current word is gold; the target is dimmed until it is reached,
 * when it turns gold too. */
function ladderRungsHtml(ladderState) {
  const { start, target, path } = ladderState;
  const current = path[path.length - 1];
  // The rungs climbed, most recent first. When the ladder is solved the target is
  // already shown as the goal rung, so it is not repeated as a climbed rung.
  const climbed = (current === target ? path.slice(1, -1) : path.slice(1)).reverse();
  const rungs = [];
  const targetCurrent = current === target;
  rungs.push(`<div class="rung ${targetCurrent ? 'current' : 'goal'}"><span class="rung-word">${esc(target)}</span><span class="rung-tag">${targetCurrent ? 'YOU ARE HERE' : 'TARGET'}</span></div>`);
  for (const word of climbed) {
    const isCurrent = word === current;
    rungs.push(`<div class="rung${isCurrent ? ' current' : ''}"><span class="rung-word">${esc(word)}</span>${isCurrent ? '<span class="rung-tag">YOU ARE HERE</span>' : ''}</div>`);
  }
  const startCurrent = current === start;
  rungs.push(`<div class="rung start${startCurrent ? ' current' : ''}"><span class="rung-word">${esc(start)}</span><span class="rung-tag">START${startCurrent ? ' · YOU ARE HERE' : ''}</span></div>`);
  return rungs.join('');
}

/** The Word Ladder play screen: the goal, the par, the ladder path, the step box. */
export function renderLadderPlay(app, game) {
  const ladder = game.ladder;
  app.innerHTML = `
  <main class="screen play">
    <header class="hud">
      <span class="hud-item" id="hud-mode">${esc(game.modeLabel)}</span>
      <span class="hud-item" id="hud-round">Ladder ${game.ladderIndex + 1} of ${game.ladders.length}</span>
      <span class="hud-item" id="hud-score">Score <strong>${game.score}</strong></span>
      <span class="hud-item" id="hud-streak">Streak <strong>${game.streak}</strong></span>
      <span class="hud-item par-badge" id="hud-par">Par ${ladder.par}</span>
    </header>
    <section class="round">
      <p class="clue" id="clue">Climb from <strong>${esc(ladder.start)}</strong> to <strong>${esc(ladder.target)}</strong></p>
      <p class="wordlen" id="ladder-meta">Par ${ladder.par} — the shortest climb is ${ladder.par} steps · Steps used: ${ladder.steps}</p>
      <div class="ladder-path" id="ladder-path">${ladderRungsHtml(ladder)}</div>
      <form id="guess-form" autocomplete="off">
        <label for="guess-input">Your next step</label>
        <div class="guess-row">
          <input id="guess-input" name="guess" type="text" maxlength="4" placeholder="Type the next word…" autofocus>
          <button class="btn" id="submit-btn" type="submit">Climb ↵</button>
        </div>
      </form>
      <p class="feedback" id="feedback" role="status">${esc(game.feedback)}</p>
      <div class="actions">
        <button class="btn ghost" id="skip-btn" type="button" data-action="skip">Give up</button>
        <button class="btn ghost" id="quit-btn" type="button" data-action="quit">Quit</button>
        <button class="btn ghost" id="mute-btn" type="button" data-action="mute">${isMuted() ? 'Sound off' : 'Sound on'}</button>
        <span class="limits" id="limits">Steps used: ${ladder.steps} · Par: ${ladder.par}</span>
      </div>
    </section>
  </main>`;
  const input = app.querySelector('#guess-input');
  if (input) input.focus();
}

/** Refresh the ladder play screen in place after a step or a give-up. */
export function updateLadderPlay(app, game) {
  const ladder = game.ladder;
  const set = (id, value) => {
    const el = app.querySelector(`#${id}`);
    if (el) el.innerHTML = value;
  };
  set('hud-round', `Ladder ${game.ladderIndex + 1} of ${game.ladders.length}`);
  set('hud-score', `Score <strong>${game.score}</strong>`);
  set('hud-streak', `Streak <strong>${game.streak}</strong>`);
  set('hud-par', `Par ${ladder.par}`);
  set('clue', `Climb from <strong>${esc(ladder.start)}</strong> to <strong>${esc(ladder.target)}</strong>`);
  set('ladder-meta', `Par ${ladder.par} — the shortest climb is ${ladder.par} steps · Steps used: ${ladder.steps}`);
  set('ladder-path', ladderRungsHtml(ladder));
  set('feedback', esc(game.feedback));
  set('limits', `Steps used: ${ladder.steps} · Par: ${ladder.par}`);
  const input = app.querySelector('#guess-input');
  if (input) input.focus();
}

/** The Word Search play screen: the grid on the left, the words to find on the right. */
export function renderSearchPlay(app, game) {
  const state = game.search;
  // The state of each cell, worked out once per render: found (green), revealed by a
  // give-up (dashed gold), the start of the current pick (amber), or hinted (gold ring).
  const cellClass = (r, c) => {
    const key = `${r},${c}`;
    let found = false;
    let revealed = false;
    for (const word of state.words) {
      const onWord = word.cells.some(([wr, wc]) => wr === r && wc === c);
      if (onWord && word.found) found = true;
      if (onWord && state.revealed && !word.found) revealed = true;
    }
    const selected = game.searchSel !== null && game.searchSel[0] === r && game.searchSel[1] === c;
    const hinted = game.searchHinted.has(key);
    return `cell${found ? ' found' : ''}${revealed ? ' revealed' : ''}${selected ? ' selected' : ''}${hinted ? ' hinted' : ''}`;
  };
  const cells = [];
  for (let r = 0; r < state.size; r += 1) {
    for (let c = 0; c < state.size; c += 1) {
      cells.push(`<button type="button" class="${cellClass(r, c)}" data-action="cell" data-r="${r}" data-c="${c}" aria-label="Row ${r + 1}, column ${c + 1}, letter ${esc(state.grid[r][c])}">${esc(state.grid[r][c])}</button>`);
    }
  }
  const words = state.words.map((word) => (
    `<li class="${word.found ? 'found' : ''}"><strong>${esc(word.word)}</strong><span>${esc(word.clue)}</span></li>`
  )).join('');
  app.innerHTML = `
  <main class="screen play search-screen">
    <header class="hud">
      <span class="hud-item" id="hud-mode">${esc(game.modeLabel)}</span>
      <span class="hud-item" id="hud-round">Words found ${state.foundCount} of ${state.words.length}</span>
      <span class="hud-item" id="hud-score">Score <strong>${game.score}</strong></span>
      <span class="hud-item" id="hud-streak">Streak <strong>${game.streak}</strong></span>
    </header>
    <section class="round search-round">
      <div class="search-wrap">
        <div class="search-grid" id="search-grid" aria-label="The word search grid">${cells.join('')}</div>
        <div class="search-side">
          <h2>Find these words</h2>
          <ul class="search-words" id="search-words">${words}</ul>
          <p class="feedback" id="feedback" role="status">${esc(game.feedback)}</p>
          <div class="actions">
            <button class="btn ghost" id="hint-btn" type="button" data-action="hint">Hint (−10)</button>
            <button class="btn ghost" id="skip-btn" type="button" data-action="skip">Give up</button>
            <button class="btn ghost" id="quit-btn" type="button" data-action="quit">Quit</button>
            <button class="btn ghost" id="mute-btn" type="button" data-action="mute">${isMuted() ? 'Sound off' : 'Sound on'}</button>
            <span class="limits" id="limits">Hints left: ${3 - state.hintsUsed} · Wrong picks: ${state.wrongPicks}</span>
          </div>
        </div>
      </div>
    </section>
  </main>`;
}

/** Refresh the Word Search screen in place after a pick, a hint or a give-up. The
 * screen has no text input to keep focused, so a full re-render is safe. */
export function updateSearchPlay(app, game) {
  renderSearchPlay(app, game);
}

/** The end of a game: score, rank, what was recovered, and what to do next. */
export function renderSummary(app, game) {
  const s = game.summary;
  const bandRows = game.mode === 'ladder' ? '' : ['easy', 'medium', 'hard'].map((band) => (
    `<li><span>${band === 'easy' ? 'Short' : band === 'medium' ? 'Medium' : 'Long'} words</span><strong>${s.solvedByBand[band]}</strong></li>`
  )).join('');
  const chainRow = game.mode === 'chain'
    ? `<li><span>Longest chain</span><strong>${s.bestChain}</strong></li>`
    : '';
  const ladderRow = game.mode === 'ladder'
    ? `<li><span>Perfect climbs</span><strong>${s.perfectClimbs}</strong></li>`
    : '';
  const recap = s.words.length > 0
    ? `<div class="recap">
        <h2>The words</h2>
        <ul class="recap-list">${s.words.map((w) => (
          `<li class="${w.solved ? 'good' : 'bad'}">${w.solved ? '✓' : '✗'} ${esc(w.word)}</li>`
        )).join('')}</ul>
      </div>`
    : '';
  const streakLine = game.mode === 'daily' && game.dailyStreak > 0
    ? `<p class="streak-line">Daily streak: <strong>${game.dailyStreak} day${game.dailyStreak === 1 ? '' : 's'}</strong></p>`
    : '';
  const share = `<div class="share">
      <label for="share-line">Share your result</label>
      <div class="share-row">
        <input id="share-line" type="text" readonly value="${esc(game.shareLine())}">
        <button class="btn ghost" type="button" data-action="copy">Copy</button>
      </div>
    </div>`;
  app.innerHTML = `
  <main class="screen summary">
    <p class="kicker">${esc(game.modeLabel)} — GAME OVER</p>
    <h1>${esc(game.summaryTitle)}</h1>
    <p class="final-score"><span>Final score</span><strong>${game.score}</strong></p>
    <p class="rank">Rank: <strong>${esc(game.rank)}</strong></p>
    ${streakLine}
    <ul class="stats">
      <li><span>${game.mode === 'ladder' ? 'Ladders climbed' : game.mode === 'search' ? 'Words found' : 'Words recovered'}</span><strong>${s.solved} of ${s.roundsPlayed}</strong></li>
      <li><span>Vowels recovered</span><strong>${s.vowelsRecovered}</strong></li>
      <li><span>Best streak</span><strong>${s.bestStreak}</strong></li>
      ${chainRow}
      ${ladderRow}
      ${bandRows}
    </ul>
    ${recap}
    ${share}
    <div class="summary-foot">
      <button class="btn" type="button" data-action="again">Play again</button>
      <button class="btn ghost" type="button" data-action="menu">Back to menu</button>
    </div>
  </main>`;
  announce(app, `Game over. Final score ${game.score}. Rank ${game.rank}.`);
}

/** The line screen readers announce; kept out of sight, never shown. */
export function announce(app, message) {
  const status = app.ownerDocument.getElementById('status');
  if (status) status.textContent = message;
}
