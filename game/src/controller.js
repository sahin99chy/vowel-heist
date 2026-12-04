// The game flow: menu, how-to-play, a game in progress, and the end of it. The rules live
// in game.js; this file only moves the game from one screen to the next and keeps the score.
import {
  CLASSIC_MAX_HINTS, CLASSIC_MAX_WRONG, CLASSIC_ROUNDS, HINT_COST,
  LIGHTNING_MAX_HINTS, LIGHTNING_MAX_WRONG, LIGHTNING_SECONDS, LIGHTNING_STREAK_CAP,
  chainBonus, createRound, guessWord, pickChainWords, pickClassicWords, pickDailyWords,
  pickLightningPool, rankFor, reshuffleRound, skipRound, timeOutRound, todayKey, useHint,
} from './game.js';
import { createRandom } from './random.js';
import { createLadder, currentWord, giveUpLadder, LADDER_ROUNDS, pickLadders, stepLadder } from './ladder.js';
import {
  SEARCH_HINT_COST, SEARCH_MAX_HINTS, SEARCH_WRONG_COST,
  createSearch, findWord, lineCells, searchHintCell, wordOnCells,
} from './search.js';
import { announce, renderHowTo, renderLadderPlay, renderMenu, renderPlay, renderSearchPlay, renderSummary, updateLadderPlay, updatePlay, updateSearchPlay } from './render.js';
import { isMuted, playSound, setMuted } from './sound.js';
import { milestoneLabel, slam, solveFlash } from './fx.js';

const BESTS_KEY = 'vowel-heist.bests';
const OLD_BEST_KEY = 'vowel-heist.best';
const MODES = ['classic', 'swap', 'lightning', 'daily', 'chain', 'ladder', 'scramble', 'search'];

/** The best score per mode, as stored: one number per mode. */
function readBests() {
  const empty = { classic: 0, swap: 0, lightning: 0, daily: 0, chain: 0, ladder: 0, scramble: 0, search: 0 };
  try {
    const raw = window.localStorage.getItem(BESTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null) {
        for (const mode of MODES) empty[mode] = Number(parsed[mode]) || 0;
        return empty;
      }
    }
    // The old single best score was the Classic best: carry it over once.
    const old = Number.parseInt(window.localStorage.getItem(OLD_BEST_KEY) ?? '0', 10) || 0;
    if (old > 0) empty.classic = old;
    return empty;
  } catch {
    return empty;
  }
}

function saveBests(value) {
  try {
    window.localStorage.setItem(BESTS_KEY, JSON.stringify(value));
  } catch {
    // Storage can be off: the best scores then last this visit only.
  }
}

const STREAK_KEY = 'vowel-heist.daily';

/** The Daily streak as stored: the last day played and how many days in a row. */
function readStreak() {
  try {
    const raw = window.localStorage.getItem(STREAK_KEY);
    if (!raw) return { last: '', streak: 0 };
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return { last: '', streak: 0 };
    return { last: typeof parsed.last === 'string' ? parsed.last : '', streak: Number(parsed.streak) || 0 };
  } catch {
    return { last: '', streak: 0 };
  }
}

function saveStreak(value) {
  try {
    window.localStorage.setItem(STREAK_KEY, JSON.stringify(value));
  } catch {
    // Storage can be off: the streak then lasts this visit only.
  }
}

/** Yesterday's date as YYYY-MM-DD, in the player's own time zone. */
function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayKey(d);
}

export function createController(app) {
  const game = {
    screen: 'menu',
    mode: null,
    modeLabel: '',
    words: [],
    roundIndex: 0,
    round: null,
    ladders: [],
    ladderIndex: 0,
    ladder: null,
    ladderDef: null,
    search: null,
    searchSel: null,
    searchHinted: new Set(),
    score: 0,
    streak: 0,
    chain: 0,
    bestChain: 0,
    perfectClimbs: 0,
    bests: readBests(),
    dailyKey: todayKey(),
    dailyStreak: readStreak().streak,
    rand: Math.random,
    feedback: '',
    summary: null,
    summaryTitle: '',
    rank: '',
    deadlineMs: null,
    timerId: null,
    frozen: false,
    fromHowTo: 'menu',
  };
  // The delayed step to the next round the live game leaves so the player can read the
  // result; cleared whenever the game moves on another way, so it can never fire twice.
  let pendingAdvance = null;

  function scheduleAdvance(delayMs) {
    if (pendingAdvance !== null) window.clearTimeout(pendingAdvance);
    pendingAdvance = window.setTimeout(() => {
      pendingAdvance = null;
      afterRound();
    }, delayMs);
  }

  function freshSummary() {
    return {
      totalScore: 0, solved: 0, bestStreak: 0, bestChain: 0, perfectClimbs: 0, roundsPlayed: 0,
      quitEarly: false, timedOut: false, vowelsRecovered: 0,
      solvedByBand: { easy: 0, medium: 0, hard: 0 },
      words: [],
    };
  }

  function showMenu() {
    stopTimer();
    game.screen = 'menu';
    game.mode = null;
    game.summary = null;
    game.dailyStreak = readStreak().streak;
    playSound('click');
    renderMenu(app, game);
  }

  function showHowTo(from) {
    game.screen = 'howto';
    game.fromHowTo = from;
    playSound('click');
    renderHowTo(app, from);
  }

  function startRound() {
    const picked = game.words[game.roundIndex];
    const maxWrong = game.mode === 'lightning' ? LIGHTNING_MAX_WRONG : CLASSIC_MAX_WRONG;
    const maxHints = game.mode === 'lightning' ? LIGHTNING_MAX_HINTS : CLASSIC_MAX_HINTS;
    game.round = createRound(picked.entry, picked.band, maxWrong, maxHints, {
      swap: game.mode === 'swap',
      rand: game.rand,
      chained: picked.chained === true,
      required: picked.required ?? null,
      scramble: game.mode === 'scramble',
    });
    game.feedback = game.mode === 'lightning'
      ? 'Type the full word. The clock is running.'
      : game.mode === 'swap'
        ? 'The vowels you see are fakes. Trust the clue, not the letters.'
        : game.mode === 'chain'
          ? 'Each word starts with the last letter of the last one. Keep the chain alive.'
          : game.mode === 'scramble'
            ? 'The letters are jumbled. Unscramble the word — Shuffle re-rolls the letters for free.'
            : 'Type the full word, or use Hint, Skip or Quit.';
    renderPlay(app, game);
  }

  function startClassic(rand = Math.random) {
    game.mode = 'classic';
    game.modeLabel = 'Classic';
    game.rand = rand;
    game.words = pickClassicWords(rand);
    beginGame();
  }

  function startSwap(rand = Math.random) {
    game.mode = 'swap';
    game.modeLabel = 'Fake Vowels';
    game.rand = rand;
    game.words = pickClassicWords(rand);
    beginGame();
  }

  function startChain(rand = Math.random) {
    game.mode = 'chain';
    game.modeLabel = 'Chain';
    game.rand = rand;
    game.words = pickChainWords(rand);
    beginGame();
  }

  function startScramble(rand = Math.random) {
    game.mode = 'scramble';
    game.modeLabel = 'Scramble';
    game.rand = rand;
    game.words = pickClassicWords(rand);
    beginGame();
  }

  function startSearch(rand = Math.random) {
    game.mode = 'search';
    game.modeLabel = 'Word Search';
    game.rand = rand;
    game.words = pickClassicWords(rand);
    beginGame();
  }

  function startLadder(rand = Math.random) {
    game.mode = 'ladder';
    game.modeLabel = 'Ladder';
    game.rand = rand;
    game.ladders = pickLadders(rand);
    beginGame();
  }

  /** Set up the current ladder: the start word, the target, and the par. */
  function startLadderRound() {
    game.ladderDef = game.ladders[game.ladderIndex];
    game.ladder = createLadder(game.ladderDef);
    game.feedback = `Climb from ${game.ladderDef.start} to ${game.ladderDef.target}. Change one letter at a time — every step must be a real word.`;
    renderLadderPlay(app, game);
  }

  /** Set up the Word Search grid: the ten hidden words, the first letter unpicked. */
  function startSearchRound() {
    game.search = createSearch(game.words, game.rand);
    game.searchSel = null;
    game.searchHinted = new Set();
    game.feedback = 'Click the first letter of a word, then its last letter, to circle it.';
    renderSearchPlay(app, game);
  }

  function startLightning(rand = Math.random) {
    game.mode = 'lightning';
    game.modeLabel = 'Lightning';
    game.rand = rand;
    game.clockSeconds = LIGHTNING_SECONDS;
    game.words = pickLightningPool(rand);
    beginGame();
    game.deadlineMs = Date.now() + LIGHTNING_SECONDS * 1000;
    if (!game.frozen) startTimer();
    else setTimerText(LIGHTNING_SECONDS);
  }

  function startDaily(dateKey = todayKey()) {
    game.mode = 'daily';
    game.modeLabel = 'Daily Puzzle';
    game.rand = Math.random;
    game.dailyKey = dateKey;
    game.words = pickDailyWords(dateKey);
    beginGame();
  }

  function beginGame() {
    playSound('click');
    game.screen = 'play';
    game.roundIndex = 0;
    game.ladderIndex = 0;
    game.score = 0;
    game.streak = 0;
    game.chain = 0;
    game.bestChain = 0;
    game.perfectClimbs = 0;
    game.summary = freshSummary();
    game.summaryTitle = '';
    if (game.mode === 'ladder') startLadderRound();
    else if (game.mode === 'search') startSearchRound();
    else startRound();
  }

  function scoring() {
    const out = { streakBefore: game.streak };
    if (game.mode === 'lightning') {
      out.streakBonusCap = LIGHTNING_STREAK_CAP;
      out.timeBonus = Math.max(0, Math.floor((game.deadlineMs - Date.now()) / 1000));
    }
    if (game.mode === 'chain') out.chainBonus = chainBonus(game.chain);
    return out;
  }

  function afterRound() {
    if (game.screen !== 'play') return;
    if (game.mode === 'ladder') {
      afterLadder();
      return;
    }
    if (game.mode === 'search') {
      if (game.search && game.search.over) endSearch();
      return;
    }
    if (!game.round || !game.round.over) return;
    const round = game.round;
    const s = game.summary;
    s.roundsPlayed += 1;
    s.words.push({ word: round.word, solved: round.solved, band: round.band });
    if (round.solved) {
      s.solved += 1;
      s.solvedByBand[round.band] += 1;
      s.vowelsRecovered += round.word.replace(/[^AEIOU]/g, '').length;
      game.score += round.points;
      game.streak += 1;
      if (game.streak > s.bestStreak) s.bestStreak = game.streak;
      if (game.mode === 'chain') {
        game.chain += 1;
        if (game.chain > game.bestChain) game.bestChain = game.chain;
      }
    } else {
      game.streak = 0;
      if (game.mode === 'chain') game.chain = 0;
    }
    if (game.mode === 'lightning' && Date.now() >= game.deadlineMs) {
      endGame(true);
      return;
    }
    if (game.roundIndex + 1 >= game.words.length) {
      endGame(false);
      return;
    }
    game.roundIndex += 1;
    startRound();
    // Keep the feedback from the round that just ended visible at the top of the next one.
    game.feedback = round.solved
      ? `Recovered! +${round.points} points. Next word:`
      : `The word was ${round.word}. Next word:`;
    updatePlay(app, game);
  }

  /** Move on after a ladder: record it, then the next ladder or the summary. */
  function afterLadder() {
    const ladder = game.ladder;
    const def = game.ladderDef;
    if (!ladder || !ladder.over) return;
    const s = game.summary;
    s.roundsPlayed += 1;
    s.words.push({ word: `${ladder.start} → ${ladder.target}`, solved: ladder.solved, band: 'easy' });
    if (ladder.solved) {
      s.solved += 1;
      s.vowelsRecovered += ladder.path.join('').replace(/[^AEIOU]/g, '').length;
      game.score += ladder.points;
      game.streak += 1;
      if (game.streak > s.bestStreak) s.bestStreak = game.streak;
      if (ladder.steps === ladder.par) {
        game.perfectClimbs += 1;
        s.perfectClimbs = game.perfectClimbs;
      }
    } else {
      game.streak = 0;
    }
    if (game.ladderIndex + 1 >= game.ladders.length) {
      endGame(false);
      return;
    }
    game.ladderIndex += 1;
    startLadderRound();
    // Keep the result of the ladder that just ended visible at the top of the next one.
    game.feedback = ladder.solved
      ? `Climbed! +${ladder.points} points. Next ladder:`
      : `The shortest climb was ${def.path.join(' → ')}. Next ladder:`;
    updateLadderPlay(app, game);
  }

  /** The search is over: record the words found and missed, then the summary. */
  function recordSearchSummary() {
    const s = game.summary;
    if (s.words.length > 0 || !game.search) return;
    for (const w of game.search.words) {
      s.words.push({ word: w.word, solved: w.found, band: w.band });
      if (w.found) {
        s.solved += 1;
        s.solvedByBand[w.band] += 1;
        s.vowelsRecovered += w.word.replace(/[^AEIOU]/g, '').length;
      }
    }
    s.roundsPlayed = game.search.words.length;
  }

  function endSearch() {
    recordSearchSummary();
    endGame(false);
  }

  /**
   * Click a letter in the Word Search grid. The first click sets the start of a pick;
   * the second click sets its end and the line between them is checked: a hidden word
   * on that line is found, anything else is a wrong pick (-10 points). Clicking the
   * same letter twice clears the pick. Two letters that are not in a straight line
   * are not a pick at all and cost nothing.
   */
  function selectCell(r, c) {
    if (game.screen !== 'play' || game.mode !== 'search' || !game.search || game.search.over) return;
    const state = game.search;
    if (game.searchSel === null) {
      game.searchSel = [r, c];
      game.feedback = 'Start set — now click the last letter of the word.';
      playSound('click');
      updateSearchPlay(app, game);
      return;
    }
    const start = game.searchSel;
    game.searchSel = null;
    if (start[0] === r && start[1] === c) {
      game.feedback = 'Selection cleared. Click the first letter of a word, then its last letter.';
      updateSearchPlay(app, game);
      return;
    }
    const cells = lineCells(start, [r, c]);
    if (cells === null) {
      game.feedback = 'Those two letters are not in a straight line. Pick two letters across, down or diagonal.';
      updateSearchPlay(app, game);
      return;
    }
    const found = wordOnCells(state, cells);
    if (!found) {
      state.wrongPicks += 1;
      game.score = Math.max(0, game.score - SEARCH_WRONG_COST);
      game.streak = 0;
      playSound('wrong');
      game.feedback = `No hidden word on that line. Try another line. (-${SEARCH_WRONG_COST} points)`;
      updateSearchPlay(app, game);
      return;
    }
    const points = findWord(state, found);
    game.score += points;
    game.streak += 1;
    if (game.streak > game.summary.bestStreak) game.summary.bestStreak = game.streak;
    playSound('correct');
    solveFlash();
    // A streak milestone gets a text slam: 3 finds in a row is ON FIRE!, 5 UNSTOPPABLE!, 8 LEGENDARY!
    const label = milestoneLabel(game.streak);
    if (label) {
      slam(label);
      playSound('slam');
    }
    game.feedback = `Found ${found.word} — ${found.clue}. +${points} points.`;
    updateSearchPlay(app, game);
    if (state.over) {
      // Let the player read the last find before the summary appears.
      scheduleAdvance(1400);
    }
  }

  /** A Word Search hint: mark the first letter of a word not found yet. Costs 10 points, max 3 per game. */
  function searchHint() {
    if (game.screen !== 'play' || game.mode !== 'search' || !game.search || game.search.over) return;
    const state = game.search;
    if (state.hintsUsed >= SEARCH_MAX_HINTS) {
      game.feedback = 'No hints left for this search.';
      updateSearchPlay(app, game);
      return;
    }
    const hint = searchHintCell(state);
    if (!hint) {
      game.feedback = 'Every word is already found.';
      updateSearchPlay(app, game);
      return;
    }
    state.hintsUsed += 1;
    game.score = Math.max(0, game.score - SEARCH_HINT_COST);
    game.searchHinted.add(`${hint.cell[0]},${hint.cell[1]}`);
    playSound('hint');
    game.feedback = `A word starts here: row ${hint.cell[0] + 1}, column ${hint.cell[1] + 1} is the first letter of a hidden word. (-${SEARCH_HINT_COST} points)`;
    updateSearchPlay(app, game);
  }

  /** Give up on the Word Search: 0 more points, and every hidden word is circled in gold. */
  function searchGiveUp() {
    if (!game.search || game.search.over) return;
    game.search.over = true;
    game.search.gaveUp = true;
    game.search.revealed = true;
    playSound('click');
    game.feedback = 'Gave up. The hidden words are circled in gold.';
    updateSearchPlay(app, game);
    scheduleAdvance(2000);
  }

  function submitGuess(raw) {
    if (game.screen !== 'play') return;
    if (game.mode === 'ladder') {
      submitStep(raw);
      return;
    }
    if (!game.round || game.round.over) return;
    const result = guessWord(game.round, raw, scoring());
    if (!result.ok) {
      game.feedback = result.message;
      updatePlay(app, game);
      return;
    }
    if (result.outcome === 'solved') {
      playSound('correct');
      solveFlash();
      // A streak milestone gets a text slam: 3 in a row is ON FIRE!, 5 UNSTOPPABLE!, 8 LEGENDARY!
      const label = milestoneLabel(game.streak + 1);
      if (label) {
        slam(label);
        playSound('slam');
      }
    } else if (result.outcome === 'wrong') {
      playSound('wrong');
      // In Scramble mode a wrong guess re-jumbles the letters, so the player cannot
      // just stare at the same jumble: the puzzle changes under them.
      if (game.mode === 'scramble') reshuffleRound(game.round, game.rand);
    }
    game.feedback = result.message;
    updatePlay(app, game);
    if (game.round.over) {
      // Let the player read the result before the next round appears.
      scheduleAdvance(result.outcome === 'solved' ? 900 : 1600);
    }
  }

  /** Try to climb one rung of the current ladder. */
  function submitStep(raw) {
    if (!game.ladder || game.ladder.over) return;
    const result = stepLadder(game.ladder, raw);
    if (!result.ok) {
      game.feedback = result.message;
      updateLadderPlay(app, game);
      return;
    }
    if (result.outcome === 'solved') {
      playSound('correct');
      solveFlash();
      if (game.ladder.steps === game.ladder.par) {
        slam('PERFECT CLIMB!');
        playSound('slam');
      }
    } else {
      playSound('click');
    }
    game.feedback = result.message;
    updateLadderPlay(app, game);
    if (game.ladder.over) {
      // Let the player read the result before the next ladder appears.
      scheduleAdvance(result.outcome === 'solved' ? 1400 : 1600);
    }
  }

  function hint() {
    if (game.mode === 'search') {
      searchHint();
      return;
    }
    if (game.screen !== 'play' || !game.round || game.round.over) return;
    const result = useHint(game.round);
    if (result.ok) playSound('hint');
    game.feedback = result.message;
    updatePlay(app, game);
  }

  /** Re-jumble the letters of the current Scramble round: free, no penalty. */
  function reshuffle() {
    if (game.screen !== 'play' || game.mode !== 'scramble' || !game.round || game.round.over) return;
    reshuffleRound(game.round, game.rand);
    playSound('click');
    game.feedback = 'Letters re-jumbled. Same word, fresh look.';
    updatePlay(app, game);
  }

  function skip() {
    if (game.screen !== 'play') return;
    if (game.mode === 'search') {
      searchGiveUp();
      return;
    }
    if (game.mode === 'ladder') {
      giveUp();
      return;
    }
    if (!game.round || game.round.over) return;
    const result = skipRound(game.round);
    playSound('click');
    game.feedback = result.message;
    updatePlay(app, game);
    scheduleAdvance(1600);
  }

  /** Give up on the current ladder: 0 points, and the shortest climb is revealed. */
  function giveUp() {
    if (!game.ladder || game.ladder.over) return;
    const result = giveUpLadder(game.ladder, game.ladderDef);
    playSound('click');
    game.feedback = result.message;
    updateLadderPlay(app, game);
    scheduleAdvance(2000);
  }

  function quit() {
    if (game.screen !== 'play') return;
    game.summary.quitEarly = true;
    endGame(false);
  }

  function endGame(timedOut) {
    stopTimer();
    if (pendingAdvance !== null) {
      window.clearTimeout(pendingAdvance);
      pendingAdvance = null;
    }
    if (timedOut && game.round && !game.round.over) {
      // The clock ran out mid-round: that round counts, at 0 points.
      timeOutRound(game.round);
      game.summary.roundsPlayed += 1;
      game.summary.timedOut = true;
    } else if (timedOut) {
      game.summary.timedOut = true;
    }
    // Quitting mid-round leaves the unfinished round uncounted. A Word Search game
    // records its words here too, so a quit or a give-up still shows the recap.
    if (game.mode === 'search') recordSearchSummary();
    game.summary.totalScore = game.score;
    game.summary.bestChain = game.bestChain;
    game.rank = rankFor(game.score);
    // A finished Daily game counts towards the streak: played yesterday, the streak
    // grows by one; played today already, it stands; otherwise it starts again at one.
    if (game.mode === 'daily' && game.summary.roundsPlayed > 0) {
      const stored = readStreak();
      let streak = stored.streak;
      if (stored.last === game.dailyKey) {
        // Already played today: the streak stands.
      } else if (stored.last === yesterdayKey()) {
        streak = stored.streak + 1;
      } else {
        streak = 1;
      }
      game.dailyStreak = streak;
      saveStreak({ last: game.dailyKey, streak });
    }
    game.summaryTitle = game.summary.timedOut
      ? "Time's up!"
      : game.summary.quitEarly
        ? 'Game ended early'
        : game.summary.solved === game.summary.roundsPlayed
          ? game.mode === 'chain' ? 'Chain complete — every link held!'
            : game.mode === 'ladder' ? 'Every ladder climbed!'
              : game.mode === 'search' ? 'Every word found!'
                : 'Every vowel recovered!'
          : 'Game over';
    if (!game.summary.quitEarly && game.summary.solved === game.summary.roundsPlayed
      && game.summary.roundsPlayed > 0) playSound('win');
    if (game.score > (game.bests[game.mode] ?? 0)) {
      game.bests[game.mode] = game.score;
      saveBests(game.bests);
    }
    game.screen = 'summary';
    renderSummary(app, game);
  }

  function startTimer() {
    stopTimer();
    game.timerId = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((game.deadlineMs - Date.now()) / 1000));
      setTimerText(left);
      if (left <= 0) {
        stopTimer();
        if (game.screen === 'play') endGame(true);
      }
    }, 250);
  }

  function stopTimer() {
    if (game.timerId !== null) {
      window.clearInterval(game.timerId);
      game.timerId = null;
    }
  }

  function setTimerText(seconds) {
    game.clockSeconds = seconds;
    const el = app.querySelector('#hud-timer');
    if (el) {
      el.textContent = `${seconds}s`;
      el.classList.toggle('urgent', seconds <= 10);
    }
  }

  // Move to the next round (or the summary) right now, without the short pause the live
  // game leaves so the player can read the result. The staged screenshot scenes use this.
  function advance() {
    if (pendingAdvance !== null) {
      window.clearTimeout(pendingAdvance);
      pendingAdvance = null;
    }
    if (game.screen !== 'play') return;
    if (game.mode === 'ladder') {
      if (game.ladder && game.ladder.over) afterRound();
      return;
    }
    if (game.mode === 'search') {
      if (game.search && game.search.over) afterRound();
      return;
    }
    if (game.round && game.round.over) afterRound();
  }

  // Set the Lightning clock to a fixed number of seconds, for a staged scene.
  function setClock(seconds) {
    game.deadlineMs = Date.now() + seconds * 1000;
    setTimerText(seconds);
  }

  function shareLine() {
    const s = game.summary;
    if (game.mode === 'daily') {
      const streak = game.dailyStreak > 1 ? `, streak ${game.dailyStreak} days` : '';
      return `Vowel Heist Daily ${game.dailyKey}: ${s.solved}/${s.roundsPlayed} words, ${game.score} pts, rank ${game.rank}${streak}`;
    }
    if (game.mode === 'ladder') {
      const perfect = s.perfectClimbs > 0 ? `, ${s.perfectClimbs} perfect climb${s.perfectClimbs === 1 ? '' : 's'}` : '';
      return `Vowel Heist Ladder: ${s.solved}/${s.roundsPlayed} ladders, ${game.score} pts, rank ${game.rank}${perfect}`;
    }
    if (game.mode === 'search') {
      return `Vowel Heist Word Search: ${s.solved}/${s.roundsPlayed} words, ${game.score} pts, rank ${game.rank}`;
    }
    return `Vowel Heist ${game.modeLabel}: ${s.solved}/${s.roundsPlayed} words, ${game.score} pts, rank ${game.rank}`;
  }

  // The summary screen calls this on the game state.
  game.shareLine = shareLine;

  function copyShare() {
    const line = shareLine();
    const done = () => {
      announce(app, 'Daily result copied.');
      game.feedback = 'Daily result copied.';
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(line).then(done).catch(() => selectShareLine());
    } else {
      selectShareLine();
    }
  }

  function selectShareLine() {
    const input = app.querySelector('#share-line');
    if (input) {
      input.focus();
      input.select();
    }
  }

  // The handlers the controls hand the player's intent to.
  const handlers = {
    classic: () => startClassic(),
    swap: () => startSwap(),
    chain: () => startChain(),
    ladder: () => startLadder(),
    scramble: () => startScramble(),
    search: () => startSearch(),
    lightning: () => startLightning(),
    daily: () => startDaily(),
    howto: () => showHowTo('menu'),
    back: () => showMenu(),
    menu: () => showMenu(),
    again: () => {
      if (game.mode === 'classic') startClassic();
      else if (game.mode === 'swap') startSwap();
      else if (game.mode === 'chain') startChain();
      else if (game.mode === 'ladder') startLadder();
      else if (game.mode === 'scramble') startScramble();
      else if (game.mode === 'search') startSearch();
      else if (game.mode === 'lightning') startLightning();
      else startDaily(game.dailyKey);
    },
    hint: () => hint(),
    shuffle: () => reshuffle(),
    cell: (target) => selectCell(Number(target.dataset.r), Number(target.dataset.c)),
    skip: () => skip(),
    quit: () => quit(),
    copy: () => copyShare(),
    mute: (target) => {
      const nowMuted = setMuted(!isMuted());
      if (target) target.textContent = nowMuted ? 'Sound off' : 'Sound on';
      if (!nowMuted) playSound('click');
    },
    submit: (value) => submitGuess(value),
  };

  return {
    game,
    handlers,
    showMenu,
    showHowTo,
    startClassic,
    startSwap,
    startChain,
    startLadder,
    startScramble,
    startSearch,
    startLightning,
    startDaily,
    submitGuess,
    selectCell,
    hint,
    skip,
    quit,
    endGame,
    advance,
    setClock,
    shareLine,
    // A seeded random for the staged screenshot scenes.
    seededRandom: (seed) => createRandom(seed),
    // Freeze the Lightning clock for a staged scene: the timer shows, but never ticks.
    freeze: () => {
      game.frozen = true;
    },
  };
}
