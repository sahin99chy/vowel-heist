// The screenshot scenes behind ?shot=start|play|end|lightning. Each one plays the real rules
// forward from a fresh game with a fixed seed, steered by scripted guesses through the same
// controller the player uses, so every frame is what a short game really looks like and the
// same seed always gives the same frame.
import { clearFx } from './fx.js';
function wrongGuessFor(word) {
  // A plausible wrong guess: a common word of the same length that is not the answer.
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
}

/**
 * Set the controller to the named scene (start, play, end or lightning; any other name is
 * start) and return when the frame is ready to capture.
 */
export function stageShot(name, controller, seed) {
  const { game } = controller;
  const rand = controller.seededRandom(seed);
  if (name === 'play') {
    // Word Chain, seed 1: three words solved in a row (the third fires the ON FIRE! slam
    // and the chain badge reads Chain x3), round 4 in progress with one wrong guess and one
    // hint used, so the frame shows the chain, the slam, the guesses and a half-recovered word.
    controller.startChain(rand);
    for (let i = 0; i < 3; i += 1) {
      controller.submitGuess(game.round.word);
      controller.advance();
    }
    controller.submitGuess(wrongGuessFor(game.round.word));
    controller.hint();
    return;
  }
  if (name === 'end') {
    // Word Chain, seed 1: every round solved, so the frame is the end-of-game summary with
    // the longest chain (10) on it. The slams from the play are cleared so the summary is clean.
    controller.startChain(rand);
    for (let i = 0; i < 10; i += 1) {
      controller.submitGuess(game.round.word);
      controller.advance();
    }
    clearFx();
    return;
  }
  if (name === 'lightning') {
    // Lightning, seed 1, clock frozen at 41s: two words solved, a third in progress with one
    // wrong guess, so the frame shows the timer, the score and the guesses. The solve flash
    // from the second word is cleared so the frame is clean.
    controller.freeze();
    controller.startLightning(rand);
    controller.setClock(41);
    controller.submitGuess(game.round.word);
    controller.advance();
    controller.submitGuess(game.round.word);
    controller.advance();
    controller.submitGuess(wrongGuessFor(game.round.word));
    clearFx();
    return;
  }
  // start: the how-to-play screen, which carries the rules, the controls and the twist.
  controller.showMenu();
  controller.showHowTo('menu');
}
