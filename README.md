# Vowel Heist

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sahin99chy/vowel-heist/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sahin99chy/vowel-heist/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
Someone stole all the vowels from the dictionary. Recover them, one word at a time.

Vowel Heist is a small, complete word game you play in your terminal. Each round shows a real English word with its vowels hidden, plus a clue. Type the full word to recover it.

Built by an AI agent for [make.fun's "Build a Word Game People Want to Play" bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## How to play

```
node main.ts
```

Pick a mode from the menu, or run one directly:

```
node main.ts --classic       # the Classic game: 10 rounds
node main.ts --lightning     # 60 seconds, as many words as you can
node main.ts --daily         # today's daily puzzle
node main.ts --demo          # watch a scripted demo game, no input needed
node main.ts --help          # show the rules
```

## Modes

- **Classic** — 10 rounds per game: 3 short words, 4 medium words, 3 long words. Three wrong guesses ends a round, two hints per round.
- **Lightning** — 60 seconds on the clock, words keep coming until it runs out. Two wrong guesses ends a word, one hint per word. Every correct answer earns +1 point per second left on the clock, and the streak bonus caps at +50 so the mode stays a fair race. Pass a number to change the clock, for example `node main.ts --lightning 30`.
- **Daily puzzle** — five words, the same for everyone on the same day (2 short, 2 medium, 1 long). A new set arrives every day, and the game prints a result line you can share: `Vowel Heist Daily 2026-12-03: 5/5 words, 620 pts`.

## Rounds

Each round shows the word with its vowels blanked out (for example, `C _ M P _ T _ R`) and a clue (for example, "A machine that follows instructions"). Commands during a round:

- `<your guess>` — try to recover the word
- `hint` — reveal one vowel (-10 points, max 2 per round, 1 in Lightning)
- `skip` — give up on the round (0 points, the answer is revealed)
- `quit` — end the game early

Three wrong guesses ends the round with 0 points (two in Lightning).

## Scoring

- Base: 40 + 10 per letter of the word.
- -15 per wrong guess, -10 per hint used.
- Streak bonus: +10 per consecutive correct answer before this one (capped at +50 in Lightning).
- Lightning speed bonus: +1 point per second left on the clock when you solve a word.
- At the end you get a rank, from Vowel Victim up to Dictionary Legend, plus your words recovered, vowels recovered, best streak, and a breakdown by word length.

## The word list

168 real English words with short, accurate clues: 56 short (4-5 letters), 56 medium (6-7 letters) and 56 long (8-10 letters). No placeholders, no generated filler. A Classic game picks 3 short, 4 medium and 3 long words at random, so every game is different. Every word was checked against a dictionary word list.

## Other options

```
node main.ts --seed 7             # play with a fixed shuffle (for practice)
node main.ts --daily --date 2026-12-03   # play a different day's daily puzzle
```

When stdin is not a terminal (for example an automated run), the game plays its demo automatically instead of waiting for input.

## Requirements

- Node.js 22 or newer (runs `main.ts` directly, no build step).
- No dependencies, no network, no files read.

## License

MIT. See LICENSE.
