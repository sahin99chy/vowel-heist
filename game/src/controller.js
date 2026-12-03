// The game flow: menu, how-to-play, a game in progress, and the end of it. The rules live
// in game.js; this file only moves the game from one screen to the next and keeps the score.
import {
  CLASSIC_MAX_HINTS, CLASSIC_MAX_WRONG, CLASSIC_ROUNDS, HINT_COST, LIGHTNING_MAX_HINTS,
  LIGHTNING_MAX_WRONG, LIGHTNING_SECONDS, LIGHTNING_STREAK_CAP, createRound, guessWord,
  pickClassicWords, pickDailyWords, pickLightningPool, rankFor, skipRound, timeOutRound,
  todayKey, useHint,
} from './game.js';
import { createRandom } from './random.js';
import { announce, renderHowTo, renderMenu, renderPlay, renderSummary, updatePlay } from './render.js';

const BEST_KEY = 'vowel-heist.best';

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

export function createController(app) {
  const game = {
    screen: 'menu',
    mode: null,
    modeLabel: '',
    words: [],
    roundIndex: 0,
    round: null,
    score: 0,
    streak: 0,
    best: readBest(),
    dailyKey: todayKey(),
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
      totalScore: 0, solved: 0, bestStreak: 0, roundsPlayed: 0,
      quitEarly: false, timedOut: false, vowelsRecovered: 0,
      solvedByBand: { easy: 0, medium: 0, hard: 0 },
    };
  }

  function showMenu() {
    stopTimer();
    game.screen = 'menu';
    game.mode = null;
    game.summary = null;
    renderMenu(app, game);
  }

  function showHowTo(from) {
    game.screen = 'howto';
    game.fromHowTo = from;
    renderHowTo(app, from);
  }

  function startRound() {
    const picked = game.words[game.roundIndex];
    const maxWrong = game.mode === 'lightning' ? LIGHTNING_MAX_WRONG : CLASSIC_MAX_WRONG;
    const maxHints = game.mode === 'lightning' ? LIGHTNING_MAX_HINTS : CLASSIC_MAX_HINTS;
    game.round = createRound(picked.entry, picked.band, maxWrong, maxHints);
    game.feedback = game.mode === 'lightning'
      ? 'Type the full word. The clock is running.'
      : 'Type the full word, or use Hint, Skip or Quit.';
    renderPlay(app, game);
  }

  function startClassic(rand = Math.random) {
    game.mode = 'classic';
    game.modeLabel = 'Classic';
    game.words = pickClassicWords(rand);
    beginGame();
  }

  function startLightning(rand = Math.random) {
    game.mode = 'lightning';
    game.modeLabel = 'Lightning';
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
    game.dailyKey = dateKey;
    game.words = pickDailyWords(dateKey);
    beginGame();
  }

  function beginGame() {
    game.screen = 'play';
    game.roundIndex = 0;
    game.score = 0;
    game.streak = 0;
    game.summary = freshSummary();
    game.summaryTitle = '';
    startRound();
  }

  function scoring() {
    const out = { streakBefore: game.streak };
    if (game.mode === 'lightning') {
      out.streakBonusCap = LIGHTNING_STREAK_CAP;
      out.timeBonus = Math.max(0, Math.floor((game.deadlineMs - Date.now()) / 1000));
    }
    return out;
  }

  function afterRound() {
    if (game.screen !== 'play' || !game.round || !game.round.over) return;
    const round = game.round;
    const s = game.summary;
    s.roundsPlayed += 1;
    if (round.solved) {
      s.solved += 1;
      s.solvedByBand[round.band] += 1;
      s.vowelsRecovered += round.word.replace(/[^AEIOU]/g, '').length;
      game.score += round.points;
      game.streak += 1;
      if (game.streak > s.bestStreak) s.bestStreak = game.streak;
    } else {
      game.streak = 0;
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

  function submitGuess(raw) {
    if (game.screen !== 'play' || !game.round || game.round.over) return;
    const result = guessWord(game.round, raw, scoring());
    if (!result.ok) {
      game.feedback = result.message;
      updatePlay(app, game);
      return;
    }
    game.feedback = result.message;
    updatePlay(app, game);
    if (game.round.over) {
      // Let the player read the result before the next round appears.
      scheduleAdvance(result.outcome === 'solved' ? 900 : 1600);
    }
  }

  function hint() {
    if (game.screen !== 'play' || !game.round || game.round.over) return;
    const result = useHint(game.round);
    game.feedback = result.message;
    updatePlay(app, game);
  }

  function skip() {
    if (game.screen !== 'play' || !game.round || game.round.over) return;
    const result = skipRound(game.round);
    game.feedback = result.message;
    updatePlay(app, game);
    scheduleAdvance(1600);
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
    // Quitting mid-round leaves the unfinished round uncounted.
    game.summary.totalScore = game.score;
    game.rank = rankFor(game.score);
    game.summaryTitle = game.summary.timedOut
      ? "Time's up!"
      : game.summary.quitEarly
        ? 'Game ended early'
        : game.summary.solved === game.summary.roundsPlayed
          ? 'Every vowel recovered!'
          : 'Game over';
    if (game.mode === 'classic' && game.score > game.best) {
      game.best = game.score;
      saveBest(game.best);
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
    if (el) el.textContent = `${seconds}s`;
  }

  // Move to the next round (or the summary) right now, without the short pause the live
  // game leaves so the player can read the result. The staged screenshot scenes use this.
  function advance() {
    if (pendingAdvance !== null) {
      window.clearTimeout(pendingAdvance);
      pendingAdvance = null;
    }
    if (game.screen === 'play' && game.round && game.round.over) afterRound();
  }

  // Set the Lightning clock to a fixed number of seconds, for a staged scene.
  function setClock(seconds) {
    game.deadlineMs = Date.now() + seconds * 1000;
    setTimerText(seconds);
  }

  function shareLine() {
    const s = game.summary;
    return `Vowel Heist Daily ${game.dailyKey}: ${s.solved}/${s.roundsPlayed} words, ${game.score} pts, rank ${game.rank}`;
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
    lightning: () => startLightning(),
    daily: () => startDaily(),
    howto: () => showHowTo('menu'),
    back: () => showMenu(),
    menu: () => showMenu(),
    again: () => {
      if (game.mode === 'classic') startClassic();
      else if (game.mode === 'lightning') startLightning();
      else startDaily(game.dailyKey);
    },
    hint: () => hint(),
    skip: () => skip(),
    quit: () => quit(),
    copy: () => copyShare(),
    submit: (value) => submitGuess(value),
  };

  return {
    game,
    handlers,
    showMenu,
    showHowTo,
    startClassic,
    startLightning,
    startDaily,
    submitGuess,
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
