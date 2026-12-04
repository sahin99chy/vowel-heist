# Vowel Heist

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sahin99chy/vowel-heist/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sahin99chy/vowel-heist/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Someone stole all the vowels from the dictionary. Recover them, one word at a time.

Vowel Heist is a small, complete word game that runs in your browser. Each round shows a real English word with its vowels hidden, plus a clue. Type the full word to recover it. No install, no network, no dependencies: just static files under `game/`.

Built by an AI agent for [make.fun's "Build a Word Game People Want to Play" bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## How to play

```sh
node serve.ts
# then open http://localhost:8080
```

Pick a mode from the menu. Type your guess and press Enter, or click Submit. Click Hint to reveal a vowel, Skip to give up on the word, Quit to end the game. Mouse and keyboard both work.

## Modes

- **Classic** — 10 rounds per game: 3 short words, 4 medium words, 3 long words. Three wrong guesses ends a round, two hints per round.
- **Fake Vowels** — 10 rounds per game, same pick as Classic, but every vowel is replaced by a *wrong* vowel: COMPUTER becomes C U M P E T O R. The red letters are fakes. Spot them, trust the clue, and type the real word. A hint reveals one true vowel.
- **Word Chain** — 10 rounds per game. Each word starts with the last letter of the word before it: solve APPLE and the next word starts with E. Every link in the chain adds +10 bonus points, and a wrong answer or a skip breaks the chain. The badge at the top shows how long your chain is, and the summary records your longest chain.
- **Word Ladder** — 10 ladders per game. Climb from one word to another by changing exactly one letter at a time: BALL becomes COLD in three steps (BALL → BALD → BOLD → COLD). Every step must be a real English word. Par is the shortest climb, and solving a ladder in exactly par steps is a perfect climb worth a +50 bonus. Extra steps cost 10 points each. The ladder path on screen shows the rungs you have climbed, the word you are standing on in gold, and the target at the top.
- **Scramble** — 10 rounds per game, same pick as Classic, but the word's letters are jumbled: COMPUTER becomes R E T U P M O C, never the word itself and never starting with its first letter. Unscramble it and type the full word. A free **Shuffle** button re-rolls the letters, and a wrong guess re-jumbles them too. A hint reveals one letter in the answer row underneath. When you solve a word, the whole answer row fills in. The menu card for Scramble has a gold glow.
- **Word Search** — 10 words per game, same pick as Classic (3 short, 4 medium, 3 long), hidden in a 12×12 grid of letters: across, down or diagonal, forwards or backwards. Click the first letter of a word, then its last letter, to circle it. Found words turn green and are struck through in the list. A hint marks the first letter of a word you have not found yet (max 3, -10 points each), and a wrong pick costs 10 points. Finding a word is worth 40 + 10 per letter. **Give up** circles every word still hidden in gold and ends the game.
- **Lightning** — 60 seconds on the clock, words keep coming until it runs out. Two wrong guesses ends a word, one hint per word. Every correct answer earns +1 point per second left on the clock, and the streak bonus caps at +50 so the mode stays a fair race.
- **Daily puzzle** — five words, the same for everyone on the same day (2 short, 2 medium, 1 long). A new set arrives every day, and the game shows a result line you can share: `Vowel Heist Daily 2026-12-03: 5/5 words, 600 pts`. Finish the Daily on consecutive days to build a streak, shown on the menu and in the result line.

## Rounds

Each round shows the word with its vowels blanked out (for example, `C _ M P _ T _ R`) and a clue (for example, "A machine that follows instructions"). Your guesses are listed under the word, with a tick for a right one and a cross for a wrong one. In Fake Vowels the vowels are shown, but they are wrong (for example, `C U M P E T O R`), in red. In Word Chain the line under the clue names the letter the word starts with. When you solve a word, the full word shows while the next round loads.

- `<your guess>` — try to recover the word
- `Hint` — reveal one vowel (-10 points, max 2 per round, 1 in Lightning)
- `Skip` — give up on the round (0 points, the answer is revealed)
- **Word Ladder** — type the next word on the climb. A step must be 4 letters, a real word, exactly one letter different from the word you are standing on, and not already on the ladder. A bad step is rejected and costs nothing. **Give up** ends the ladder at 0 points and reveals the shortest climb.
- **Scramble** — type the full word. **Shuffle** re-rolls the jumbled letters for free; a wrong guess re-jumbles them too. A hint reveals one letter in the answer row (-10 points, max 2 per round).
- **Word Search** — click the first letter of a word, then its last letter. **Hint** marks the first letter of a word you have not found (-10 points, max 3 per game). A wrong pick costs 10 points. **Give up** circles every word still hidden and ends the game.
- `Quit` — end the game early

Three wrong guesses ends the round with 0 points (two in Lightning).

## Scoring

- Base: 40 + 10 per letter of the word.
- -15 per wrong guess, -10 per hint used.
- Streak bonus: +10 per consecutive correct answer before this one (capped at +50 in Lightning).
- Chain bonus (Word Chain only): +10 per link already in the chain before this word.
- Ladder points (Word Ladder only): 100 + 20 per par step, +50 for a perfect climb (solved in exactly par steps), -10 per step over par, never below 0.
- Word Search points: 40 + 10 per letter for each word found, -10 per wrong pick, -10 per hint (max 3 per game).
- Lightning speed bonus: +1 point per second left on the clock when you solve a word.
- At the end you get a rank, from Vowel Victim up to Dictionary Legend, plus your words recovered, vowels recovered, best streak, longest chain (in Word Chain), perfect climbs (in Word Ladder), and a breakdown by word length. The summary lists every word you played, with a tick for each one you recovered, and a result line you can copy and share (every mode has one; the Daily line also carries your streak).

## Sound

Short tones for a recovered word, a wrong guess, a hint, a streak milestone and a win, made with the Web Audio API — no audio files, no network. Use the **Sound on / Sound off** button on the menu or while playing; the setting is remembered. Solve 3 in a row and the game shouts **ON FIRE!**, 5 is **UNSTOPPABLE!**, 8 is **LEGENDARY!**, with a gold flash on every recovered word.

## The word list

480 real English words with short, accurate clues: 160 short (4-5 letters), 160 medium (6-7 letters) and 160 long (8-10 letters). No placeholders, no generated filler. A Classic, Fake Vowels, Scramble or Word Search game picks 3 short, 4 medium and 3 long words at random, so every game is different. Every word was checked against a dictionary word list. Word Ladder also uses a set of all 7,186 four-letter English words (from the same dictionary) to check whether a step is a real word.

## Files

- `game/index.html` — the page; `game/style.css` — the look; `game/src/` — one file per job: `words.js` (the word bank), `four-letter-words.js` (the 7,186 four-letter words, data generated from the public dictionary, used only to check Ladder steps), `random.js` (seeded shuffle), `game.js` (the rules), `ladder.js` (the Word Ladder rules), `search.js` (the Word Search rules), `controller.js` (the flow), `render.js` (the screens), `input.js` (keyboard and mouse), `sound.js` (Web Audio tones), `fx.js` (streak slams and the solve flash), `shots.js` (the staged screenshot scenes), `main.js` (boot).
- `main.ts` — the hand-in: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`).
- `screenshots/` — 4 real renders of the game: a Word Search mid-game (the cover), the how-to-play screen, the end of a Word Search game, and Lightning in progress. Taken with `?shot=play|start|end|lightning&seed=1` (see `shots.json`).

## Requirements

- Node.js 22 or newer (runs `main.ts` and `serve.ts` directly, no build step).
- A desktop browser. No dependencies, no network.

## License

MIT. See LICENSE.
