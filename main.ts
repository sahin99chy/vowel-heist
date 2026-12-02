// VOWEL HEIST — a word game for make.fun
// The vowels have been stolen from the dictionary. Recover them.
//
// How it plays:
//   - 10 rounds. Rounds 1-3 use short words, 4-7 medium words, 8-10 long words.
//   - Each round shows the word with its vowels hidden (C _ M P _ T _ R)
//     and a clue. Type the full word to recover it.
//   - Commands during a round: type a guess, "hint" to reveal one vowel
//     (costs 10 points, max 2 per round), "skip" to give up on the round,
//     "quit" to end the game early.
//   - Scoring: base 40 + 10 per letter, minus 15 per wrong guess,
//     minus 10 per hint, plus a streak bonus of 10 per consecutive
//     correct answer before this one. Three wrong guesses ends the round.
//   - Run with --demo for a scripted demo, or --help for the rules.
//   - When stdin is not a terminal (for example an automated run),
//     the game plays its demo automatically instead of waiting for input.
//
// No dependencies, no network, no files read. Just run: node main.ts

import * as readline from "node:readline";

const VOWELS = new Set(["A", "E", "I", "O", "U"]);

type WordEntry = {
  word: string;
  clue: string;
};

type Band = "easy" | "medium" | "hard";

// ---------------------------------------------------------------------------
// The word list. Every word is a real English word and every clue is a
// short, accurate definition. 24 words per band, 72 in total.
// ---------------------------------------------------------------------------

const EASY: WordEntry[] = [
  { word: "APPLE", clue: "A round fruit that grows on trees" },
  { word: "BREAD", clue: "Food made from baked dough" },
  { word: "CHAIR", clue: "Something you sit on" },
  { word: "CLOUD", clue: "A white shape that floats in the sky" },
  { word: "DANCE", clue: "To move your body to music" },
  { word: "EAGLE", clue: "A large bird of prey" },
  { word: "FLAME", clue: "The glowing part of a fire" },
  { word: "GRAPE", clue: "A small round fruit that grows in bunches" },
  { word: "HEART", clue: "The organ that pumps blood around your body" },
  { word: "HOUSE", clue: "A building people live in" },
  { word: "JUICE", clue: "Liquid squeezed from fruit" },
  { word: "KITE", clue: "A toy that flies in the wind on a string" },
  { word: "LEMON", clue: "A sour yellow citrus fruit" },
  { word: "MAGIC", clue: "Tricks that seem impossible" },
  { word: "MUSIC", clue: "Sounds arranged into songs" },
  { word: "NIGHT", clue: "The dark part of the day" },
  { word: "OCEAN", clue: "The huge body of salt water" },
  { word: "PIANO", clue: "A musical instrument with black and white keys" },
  { word: "QUEEN", clue: "A woman who rules a kingdom" },
  { word: "RIVER", clue: "A long stream of water flowing to the sea" },
  { word: "STONE", clue: "A small piece of rock" },
  { word: "TABLE", clue: "Furniture with a flat top and legs" },
  { word: "TIGER", clue: "A large striped wild cat" },
  { word: "WATER", clue: "The clear liquid we drink" },
];

const MEDIUM: WordEntry[] = [
  { word: "BANANA", clue: "A long yellow fruit" },
  { word: "BRIDGE", clue: "A structure that carries a road over water" },
  { word: "CASTLE", clue: "A large fortified home of a king" },
  { word: "DRAGON", clue: "A mythical fire-breathing creature" },
  { word: "ENGINE", clue: "The part of a vehicle that makes it move" },
  { word: "FOREST", clue: "A large area covered with trees" },
  { word: "GIRAFFE", clue: "A tall animal with a very long neck" },
  { word: "GUITAR", clue: "A musical instrument with six strings" },
  { word: "HAMMER", clue: "A tool used to hit nails" },
  { word: "ISLAND", clue: "Land surrounded by water" },
  { word: "JUNGLE", clue: "A dense tropical forest" },
  { word: "KITTEN", clue: "A young cat" },
  { word: "LANTERN", clue: "A portable lamp with a handle" },
  { word: "MARKET", clue: "A place where people buy and sell goods" },
  { word: "NATURE", clue: "The natural world of plants and animals" },
  { word: "ORANGE", clue: "A round citrus fruit, and also a colour" },
  { word: "PENCIL", clue: "A tool for writing or drawing" },
  { word: "ROCKET", clue: "A vehicle that travels into space" },
  { word: "SCHOOL", clue: "A place where children go to learn" },
  { word: "TEMPLE", clue: "A building used for worship" },
  { word: "VALLEY", clue: "Low land between hills" },
  { word: "WINDOW", clue: "A glass opening in a wall" },
  { word: "YELLOW", clue: "The colour of the sun" },
  { word: "ZIPPER", clue: "A fastener with interlocking teeth" },
];

const HARD: WordEntry[] = [
  { word: "ADVENTURE", clue: "An exciting and risky journey" },
  { word: "BUTTERFLY", clue: "An insect with large colourful wings" },
  { word: "CHOCOLATE", clue: "A sweet food made from cocoa" },
  { word: "DINOSAUR", clue: "A giant reptile that lived long ago" },
  { word: "ELEPHANT", clue: "The largest land animal, with a trunk" },
  { word: "FIREWORKS", clue: "Explosives that light up the night sky" },
  { word: "HURRICANE", clue: "A very powerful tropical storm" },
  { word: "AIRPLANE", clue: "A vehicle that flies through the sky" },
  { word: "JELLYFISH", clue: "A sea creature with a soft body and tentacles" },
  { word: "KANGAROO", clue: "An Australian animal that hops" },
  { word: "LIGHTHOUSE", clue: "A tower with a light that guides ships" },
  { word: "MOUNTAIN", clue: "A very high piece of land" },
  { word: "NOTEBOOK", clue: "A book for writing notes in" },
  { word: "CROCODILE", clue: "A large reptile with a long snout and strong jaws" },
  { word: "BACKPACK", clue: "A bag you carry on your back" },
  { word: "QUESTION", clue: "Something you ask" },
  { word: "SANDWICH", clue: "Food between two slices of bread" },
  { word: "TELESCOPE", clue: "An instrument for looking at distant stars" },
  { word: "UNIVERSE", clue: "Everything that exists in space" },
  { word: "SNOWFLAKE", clue: "A small crystal of ice that falls as snow" },
  { word: "WATERFALL", clue: "Water falling from a high place" },
  { word: "XYLOPHONE", clue: "A musical instrument with wooden bars" },
  { word: "YESTERDAY", clue: "The day before today" },
  { word: "ZEPPELIN", clue: "A large airship filled with gas" },
];

// ---------------------------------------------------------------------------
// Small terminal helpers. Warm amber accent, green for wins, red for misses.
// No background colours anywhere.
// ---------------------------------------------------------------------------

const AMBER = "\x1b[33m";
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const DIM = "\x1b[2m";
const BOLD = "\x1b[1m";
const RESET = "\x1b[0m";

function clearScreen(): void {
  if (process.stdout.isTTY) {
    process.stdout.write("\x1b[2J\x1b[0;0H");
  }
}

function banner(): void {
  console.log(`${AMBER}${BOLD}`);
  console.log("  ===============================");
  console.log("   V O W E L   H E I S T");
  console.log("  ===============================");
  console.log(`${RESET}`);
  console.log("  Someone stole all the vowels from the dictionary.");
  console.log("  Recover them, one word at a time.");
  console.log("");
}

function rankFor(score: number): string {
  if (score >= 1200) return "Master Word Detective";
  if (score >= 900) return "Vowel Hunter";
  if (score >= 600) return "Word Sleuth";
  if (score >= 300) return "Rookie Recoverer";
  return "Vowel Victim";
}

// ---------------------------------------------------------------------------
// Word helpers
// ---------------------------------------------------------------------------

function isVowel(letter: string): boolean {
  return VOWELS.has(letter);
}

/** Show the word with unrevealed vowels as blanks, letters spaced out. */
function skeleton(word: string, revealed: Set<number>): string {
  const parts: string[] = [];
  for (let i = 0; i < word.length; i++) {
    const letter = word[i];
    if (isVowel(letter) && !revealed.has(i)) {
      parts.push("_");
    } else {
      parts.push(letter);
    }
  }
  return parts.join(" ");
}

/** Vowel positions of a word, left to right. */
function vowelPositions(word: string): number[] {
  const positions: number[] = [];
  for (let i = 0; i < word.length; i++) {
    if (isVowel(word[i])) positions.push(i);
  }
  return positions;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/** Pick the 10 words for one game: 3 easy, 4 medium, 3 hard, no repeats. */
function pickGameWords(): { entry: WordEntry; band: Band }[] {
  const picked: { entry: WordEntry; band: Band }[] = [];
  for (const entry of shuffle(EASY).slice(0, 3)) {
    picked.push({ entry, band: "easy" });
  }
  for (const entry of shuffle(MEDIUM).slice(0, 4)) {
    picked.push({ entry, band: "medium" });
  }
  for (const entry of shuffle(HARD).slice(0, 3)) {
    picked.push({ entry, band: "hard" });
  }
  return picked;
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

const WRONG_GUESS_PENALTY = 15;
const HINT_COST = 10;
const MAX_WRONG_GUESSES = 3;
const MAX_HINTS_PER_ROUND = 2;

function basePoints(word: string): number {
  return 40 + 10 * word.length;
}

function streakBonus(streakBefore: number): number {
  return 10 * streakBefore;
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

function ask(rl: readline.Interface, prompt: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => resolve(answer.trim()));
  });
}

// ---------------------------------------------------------------------------
// One round
// ---------------------------------------------------------------------------

type RoundResult = {
  points: number;
  solved: boolean;
  gaveUp: boolean;
};

async function playRound(
  rl: readline.Interface,
  entry: WordEntry,
  band: Band,
  roundNumber: number,
  streakBefore: number,
): Promise<RoundResult> {
  const word = entry.word;
  const revealed = new Set<number>();
  const vowels = vowelPositions(word);
  let wrongGuesses = 0;
  let hintsUsed = 0;

  console.log(`${AMBER}--- Round ${roundNumber} of 10  [${band}] ---${RESET}`);
  console.log(`Clue: ${entry.clue}`);
  console.log(`Word length: ${word.length} letters (${vowels.length} vowels stolen)`);
  console.log("");

  while (true) {
    console.log(`  ${BOLD}${skeleton(word, revealed)}${RESET}`);
    console.log(
      `${DIM}Type your guess, or "hint" (reveal a vowel, -${HINT_COST} pts), ` +
        `"skip" to give up, "quit" to end the game.${RESET}`,
    );
    const raw = await ask(rl, "Your answer: ");
    const answer = raw.toUpperCase();

    if (answer === "") {
      console.log("Type a guess, or use hint / skip / quit. An empty answer costs nothing.");
      continue;
    }

    if (answer === "QUIT") {
      return { points: 0, solved: false, gaveUp: true };
    }

    if (answer === "SKIP") {
      console.log(`${RED}Gave up. The word was ${BOLD}${word}${RESET}.`);
      return { points: 0, solved: false, gaveUp: false };
    }

    if (answer === "HINT") {
      if (hintsUsed >= MAX_HINTS_PER_ROUND) {
        console.log("No hints left for this round.");
        continue;
      }
      const next = vowels.find((pos) => !revealed.has(pos));
      if (next === undefined) {
        console.log("Every vowel is already revealed.");
        continue;
      }
      revealed.add(next);
      hintsUsed++;
      console.log(
        `${AMBER}A vowel is recovered: the letter at position ${next + 1} is "${word[next]}". ` +
          `(-${HINT_COST} points)${RESET}`,
      );
      continue;
    }

    if (answer === word) {
      const points =
        basePoints(word) +
        streakBonus(streakBefore) -
        WRONG_GUESS_PENALTY * wrongGuesses -
        HINT_COST * hintsUsed;
      console.log(`${GREEN}${BOLD}Recovered! ${word} — ${entry.clue}.${RESET}`);
      console.log(
        `${GREEN}+${points} points ` +
          `(base ${basePoints(word)}` +
          `${streakBefore > 0 ? ` + streak bonus ${streakBonus(streakBefore)}` : ""}` +
          `${wrongGuesses > 0 ? ` - ${WRONG_GUESS_PENALTY * wrongGuesses} for wrong guesses` : ""}` +
          `${hintsUsed > 0 ? ` - ${HINT_COST * hintsUsed} for hints` : ""})${RESET}`,
      );
      return { points, solved: true, gaveUp: false };
    }

    wrongGuesses++;
    if (wrongGuesses >= MAX_WRONG_GUESSES) {
      console.log(
        `${RED}Three wrong guesses. The word was ${BOLD}${word}${RESET}. ` +
          `The vowels stay stolen this time.${RESET}`,
      );
      return { points: 0, solved: false, gaveUp: false };
    }
    console.log(
      `${RED}Not quite. "${raw}" is not the word. ` +
        `${MAX_WRONG_GUESSES - wrongGuesses} ${MAX_WRONG_GUESSES - wrongGuesses === 1 ? "try" : "tries"} left ` +
        `(-${WRONG_GUESS_PENALTY} points if you solve it).${RESET}`,
    );
  }
}

// ---------------------------------------------------------------------------
// A full game
// ---------------------------------------------------------------------------

type GameSummary = {
  totalScore: number;
  solved: number;
  bestStreak: number;
  roundsPlayed: number;
  quitEarly: boolean;
};

async function playGame(rl: readline.Interface): Promise<GameSummary> {
  const words = pickGameWords();
  let totalScore = 0;
  let solved = 0;
  let streak = 0;
  let bestStreak = 0;
  let roundsPlayed = 0;
  let quitEarly = false;

  for (let i = 0; i < words.length; i++) {
    clearScreen();
    banner();
    console.log(`Score so far: ${BOLD}${totalScore}${RESET}   Streak: ${streak}`);
    console.log("");
    const result = await playRound(rl, words[i].entry, words[i].band, i + 1, streak);
    roundsPlayed++;
    if (result.gaveUp) {
      quitEarly = true;
      break;
    }
    if (result.solved) {
      solved++;
      streak++;
      bestStreak = Math.max(bestStreak, streak);
      totalScore += result.points;
    } else {
      streak = 0;
    }
    console.log("");
    console.log(`Total score: ${BOLD}${totalScore}${RESET}`);
    if (i < words.length - 1) {
      await ask(rl, "Press Enter for the next round...");
    }
  }

  return { totalScore, solved, bestStreak, roundsPlayed, quitEarly };
}

function printSummary(summary: GameSummary): void {
  clearScreen();
  banner();
  console.log(`${BOLD}GAME OVER${RESET}`);
  console.log("");
  console.log(`Words recovered: ${summary.solved} of ${summary.roundsPlayed} played`);
  console.log(`Best streak: ${summary.bestStreak}`);
  console.log(`Final score: ${BOLD}${summary.totalScore}${RESET}`);
  console.log(`Rank: ${AMBER}${BOLD}${rankFor(summary.totalScore)}${RESET}`);
  console.log("");
  if (summary.totalScore >= 1200) {
    console.log("Every vowel is back where it belongs. The dictionary is safe.");
  } else if (summary.totalScore >= 600) {
    console.log("A solid haul. A few vowels are still on the run.");
  } else {
    console.log("The vowels got away this time. Play again and take them back.");
  }
  console.log("");
}

// ---------------------------------------------------------------------------
// Demo mode: a scripted game for --demo and for non-terminal runs.
// ---------------------------------------------------------------------------

function demoRound(entry: WordEntry, band: Band, roundNumber: number, streakBefore: number): number {
  const word = entry.word;
  console.log(`${AMBER}--- Round ${roundNumber} of 10  [${band}] ---${RESET}`);
  console.log(`Clue: ${entry.clue}`);
  console.log(`Word length: ${word.length} letters (${vowelPositions(word).length} vowels stolen)`);
  console.log("");
  console.log(`  ${BOLD}${skeleton(word, new Set())}${RESET}`);
  console.log(`Your answer: ${word}`);
  const points = basePoints(word) + streakBonus(streakBefore);
  console.log(`${GREEN}${BOLD}Recovered! ${word} — ${entry.clue}.${RESET}`);
  console.log(`${GREEN}+${points} points (base ${basePoints(word)}${streakBefore > 0 ? ` + streak bonus ${streakBonus(streakBefore)}` : ""})${RESET}`);
  console.log("");
  return points;
}

function runDemo(): void {
  banner();
  console.log(`${DIM}Demo game — three scripted rounds, no input needed.${RESET}`);
  console.log("");
  const demoWords: { entry: WordEntry; band: Band }[] = [
    { entry: EASY[0], band: "easy" },
    { entry: MEDIUM[7], band: "medium" },
    { entry: HARD[4], band: "hard" },
  ];
  let total = 0;
  let streak = 0;
  for (let i = 0; i < demoWords.length; i++) {
    total += demoRound(demoWords[i].entry, demoWords[i].band, i + 1, streak);
    streak++;
  }
  console.log(`Demo score: ${BOLD}${total}${RESET}`);
  console.log(`Rank: ${AMBER}${BOLD}${rankFor(total)}${RESET}`);
  console.log("");
  console.log("Run without --demo in a terminal to play the full 10-round game.");
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

function printHelp(): void {
  banner();
  console.log("HOW TO PLAY");
  console.log("  The vowels have been stolen from the dictionary. Each round");
  console.log("  shows a word with its vowels hidden, plus a clue.");
  console.log("  Type the full word to recover it.");
  console.log("");
  console.log("  10 rounds: 3 short words, 4 medium words, 3 long words.");
  console.log("  Commands during a round:");
  console.log('    <your guess>   try to recover the word');
  console.log('    hint           reveal one vowel (-10 points, max 2 per round)');
  console.log("    skip           give up on the round (0 points)");
  console.log("    quit           end the game early");
  console.log("");
  console.log("  Scoring: 40 + 10 per letter, -15 per wrong guess,");
  console.log("  +10 per consecutive correct answer before this one.");
  console.log("  Three wrong guesses ends the round with 0 points.");
  console.log("");
  console.log("USAGE");
  console.log("  node main.ts          play the full game");
  console.log("  node main.ts --demo   watch a scripted demo game");
  console.log("  node main.ts --help   show these rules");
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    return;
  }

  if (args.includes("--demo") || !process.stdin.isTTY) {
    runDemo();
    return;
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    let playAgain = true;
    while (playAgain) {
      clearScreen();
      banner();
      const summary = await playGame(rl);
      printSummary(summary);
      const answer = await ask(rl, "Play again? (y/n): ");
      playAgain = answer.toLowerCase() === "y" || answer.toLowerCase() === "yes";
    }
    console.log("Thanks for playing Vowel Heist. The vowels thank you.");
  } finally {
    rl.close();
  }
}

main().catch((error: unknown) => {
  console.error("Something went wrong:", error instanceof Error ? error.message : error);
  process.exit(1);
});
