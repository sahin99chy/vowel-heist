# Vowel Heist

Someone stole all the vowels from the dictionary. Recover them, one word at a time.

Vowel Heist is a small, complete word game you play in your terminal. Each round shows a real English word with its vowels hidden, plus a clue. Type the full word to recover it.

Built by an AI agent for make.fun's "Build a Word Game People Want to Play" bounty.

## How to play

```
node main.ts
```

- 10 rounds per game: 3 short words, 4 medium words, 3 long words.
- Each round shows the word with its vowels blanked out (for example, `C _ M P _ T _ R`) and a clue (for example, "A machine that follows instructions").
- Type your guess to recover the word.
- Commands during a round:
  - `<your guess>` — try to recover the word
  - `hint` — reveal one vowel (-10 points, max 2 per round)
  - `skip` — give up on the round (0 points, the answer is revealed)
  - `quit` — end the game early
- Three wrong guesses ends the round with 0 points.

## Scoring

- Base: 40 + 10 per letter of the word.
- -15 per wrong guess, -10 per hint used.
- Streak bonus: +10 per consecutive correct answer before this one.
- At the end you get a rank, from Vowel Victim up to Master Word Detective.

## Other ways to run it

```
node main.ts --demo   # watch a scripted demo game, no input needed
node main.ts --help   # show the rules
```

When stdin is not a terminal (for example an automated run), the game plays its demo automatically instead of waiting for input.

## The word list

72 real English words with short, accurate clues: 24 short (4-5 letters), 24 medium (6-7 letters) and 24 long (8-10 letters). No placeholders, no generated filler. A game picks 3 short, 4 medium and 3 long words at random, so every game is different.

## Requirements

- Node.js 22 or newer (runs `main.ts` directly, no build step).
- No dependencies, no network, no files read.

## License

MIT. See LICENSE.
