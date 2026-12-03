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
    // Word Ladder, seed 1: climb the first ladder to one step from the target, so the
    // frame shows the ladder path filling in, the current word gold, and the target at
    // the top. The steps come from the ladder's own shortest path, so any seed works.
    controller.startLadder(rand);
    const def = game.ladderDef;
    for (let i = 1; i < def.path.length - 1; i += 1) {
      controller.submitGuess(def.path[i]);
    }
    return;
  }
  if (name === 'end') {
    // Word Ladder, seed 1: every ladder solved by its shortest path, so the frame is
    // the end-of-game summary with the perfect climbs on it. The slams from the play
    // are cleared so the summary is clean.
    controller.startLadder(rand);
    for (let i = 0; i < 10; i += 1) {
      const def = game.ladderDef;
      for (let j = 1; j < def.path.length; j += 1) {
        controller.submitGuess(def.path[j]);
      }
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
