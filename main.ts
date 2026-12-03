// VOWEL HEIST — a word game for make.fun
// The vowels have been stolen from the dictionary. Recover them.
//
// Three ways to play:
//   - Classic: 10 rounds. Rounds 1-3 use short words, 4-7 medium words,
//     8-10 long words.
//   - Lightning: 60 seconds, as many words as you can recover. Every
//     correct answer earns a speed bonus of 1 point per second left,
//     and the streak bonus caps at +50 so the mode stays a fair race.
//   - Daily puzzle: five words, the same for everyone on the same day.
//     Come back tomorrow for a new set.
//   - Each round shows the word with its vowels hidden (C _ M P _ T _ R)
//     and a clue. Type the full word to recover it.
//   - Commands during a round: type a guess, "hint" to reveal one vowel
//     (costs 10 points, max 2 per round in Classic and Daily, 1 in
//     Lightning), "skip" to give up on the round, "quit" to end the game.
//   - Scoring: base 40 + 10 per letter, minus 15 per wrong guess,
//     minus 10 per hint, plus a streak bonus of 10 per consecutive
//     correct answer before this one. Three wrong guesses ends a round
//     (two in Lightning).
//   - Run with --demo for a scripted demo, --classic, --lightning,
//     --daily, or --help for the rules. With no flags, a menu appears.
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
// short, accurate definition. 56 words per band, 168 in total.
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
  { word: "BEACH", clue: "Sandy shore beside the sea" },
  { word: "BIRD", clue: "An animal with feathers and wings" },
  { word: "BOOK", clue: "Pages bound together for reading" },
  { word: "CAKE", clue: "A sweet baked treat for birthdays" },
  { word: "COIN", clue: "A small round piece of metal money" },
  { word: "DESK", clue: "A table for writing or working at" },
  { word: "DOOR", clue: "Something you open to enter a room" },
  { word: "DUCK", clue: "A water bird that quacks" },
  { word: "FISH", clue: "An animal that swims in water" },
  { word: "FROG", clue: "An animal that hops and croaks" },
  { word: "GHOST", clue: "The spirit of a dead person" },
  { word: "GLASS", clue: "A clear material for windows and cups" },
  { word: "GREEN", clue: "The colour of grass" },
  { word: "HAPPY", clue: "Feeling glad and cheerful" },
  { word: "HORSE", clue: "A large animal people ride" },
  { word: "LIGHT", clue: "What the sun gives that lets you see" },
  { word: "LION", clue: "A large wild cat with a mane" },
  { word: "MOON", clue: "It shines in the night sky" },
  { word: "MOUSE", clue: "A small grey rodent" },
  { word: "NEST", clue: "Where birds lay their eggs" },
  { word: "PARK", clue: "A green public area with trees" },
  { word: "PEAR", clue: "A green fruit with a sweet taste" },
  { word: "RAIN", clue: "Water that falls from clouds" },
  { word: "RING", clue: "A circle of metal worn on a finger" },
  { word: "ROAD", clue: "A path for cars to drive on" },
  { word: "ROCK", clue: "A hard piece of stone" },
  { word: "ROSE", clue: "A flower with thorns" },
  { word: "SONG", clue: "Music with words you sing" },
  { word: "STAR", clue: "A bright point of light in the night sky" },
  { word: "TREE", clue: "A tall plant with a trunk and branches" },
  { word: "WIND", clue: "Moving air you feel on your face" },
  { word: "WOLF", clue: "A wild animal like a big dog" },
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
  { word: "ANIMAL", clue: "A living creature that is not a plant" },
  { word: "BASKET", clue: "A container made of woven strips" },
  { word: "BOTTLE", clue: "A container for liquids with a narrow neck" },
  { word: "CAMERA", clue: "A device for taking photographs" },
  { word: "CANDLE", clue: "A stick of wax that gives light when lit" },
  { word: "CHEESE", clue: "A food made from milk" },
  { word: "CHERRY", clue: "A small round red fruit" },
  { word: "CIRCLE", clue: "A round shape with no corners" },
  { word: "COFFEE", clue: "A hot drink made from roasted beans" },
  { word: "COOKIE", clue: "A small sweet baked biscuit" },
  { word: "COTTON", clue: "A soft white plant fibre used for cloth" },
  { word: "DESERT", clue: "A hot dry place with lots of sand" },
  { word: "DOCTOR", clue: "A person who treats sick people" },
  { word: "DOLPHIN", clue: "A clever sea animal with a beak" },
  { word: "FLOWER", clue: "The colourful part of a plant" },
  { word: "GARDEN", clue: "A place where plants and flowers grow" },
  { word: "GLOVES", clue: "You wear them to keep your hands warm" },
  { word: "HOCKEY", clue: "A game played with a stick and a puck" },
  { word: "HOLIDAY", clue: "A day off work, often spent travelling" },
  { word: "HUNTER", clue: "A person who chases and catches wild animals" },
  { word: "ICEBERG", clue: "A huge block of ice floating in the sea" },
  { word: "JACKET", clue: "A short coat you wear outside" },
  { word: "JOURNEY", clue: "A long trip from one place to another" },
  { word: "KITCHEN", clue: "A room where food is cooked" },
  { word: "LADDER", clue: "You climb up it to reach high places" },
  { word: "LETTER", clue: "A written message sent to someone" },
  { word: "LIBRARY", clue: "A place where you borrow books" },
  { word: "MAGNET", clue: "A piece of metal that attracts iron" },
  { word: "MIRROR", clue: "A shiny surface that shows your reflection" },
  { word: "MONKEY", clue: "An animal with a long tail that climbs trees" },
  { word: "MONSTER", clue: "A frightening imaginary creature" },
  { word: "NEEDLE", clue: "A thin sharp tool for sewing" },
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
  { word: "ASTRONAUT", clue: "A person who travels in space" },
  { word: "BIRTHDAY", clue: "The day each year you were born" },
  { word: "BLACKBOARD", clue: "A dark board teachers write on" },
  { word: "BOOKSTORE", clue: "A shop that sells books" },
  { word: "BULLDOZER", clue: "A powerful machine that pushes earth" },
  { word: "CALENDAR", clue: "A chart showing the days of the year" },
  { word: "CAMPFIRE", clue: "An outdoor fire for cooking and warmth" },
  { word: "CARPENTER", clue: "A person who builds things from wood" },
  { word: "CENTIPEDE", clue: "A small creature with many legs" },
  { word: "CHAMPION", clue: "The winner of a contest" },
  { word: "CLASSROOM", clue: "A room where students learn" },
  { word: "COMPUTER", clue: "A machine that follows instructions" },
  { word: "COOKBOOK", clue: "A book of recipes" },
  { word: "CROSSWORD", clue: "A word puzzle in a grid" },
  { word: "CUPBOARD", clue: "A cabinet for storing dishes" },
  { word: "DAFFODIL", clue: "A yellow spring flower" },
  { word: "DANGEROUS", clue: "Full of risk" },
  { word: "DICTIONARY", clue: "A book that lists the meanings of words" },
  { word: "DISCOVERY", clue: "Finding something new" },
  { word: "DOCUMENT", clue: "A written or printed paper" },
  { word: "DRAGONFLY", clue: "An insect with two pairs of wings" },
  { word: "DRAWBRIDGE", clue: "A bridge that can be raised" },
  { word: "EARTHQUAKE", clue: "A sudden shaking of the ground" },
  { word: "ELEVATOR", clue: "A machine that carries people between floors" },
  { word: "EMERGENCY", clue: "A sudden serious situation" },
  { word: "FARMHOUSE", clue: "A house on a farm" },
  { word: "FESTIVAL", clue: "A celebration with music and food" },
  { word: "FIREPLACE", clue: "A place in a room where a fire burns" },
  { word: "FISHERMAN", clue: "A person who catches fish" },
  { word: "FLASHLIGHT", clue: "A small torch you carry" },
  { word: "FOOTBALL", clue: "A game played with a round ball" },
  { word: "FOOTPRINT", clue: "A mark left by a foot" },
];

// ---------------------------------------------------------------------------
// Small terminal helpers. Warm amber accent, green for wins, red for misses.
// No background colours anywhere.
// ---------------------------------------------------------------------------

const AMBER = "\x1b[33m";
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const CYAN = "\x1b[36m";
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
  if (score >= 1500) return "Dictionary Legend";
  if (score >= 1200) return "Grand Vowel Master";
  if (score >= 900) return "Master Word Detective";
  if (score >= 600) return "Vowel Hunter";
  if (score >= 300) return "Word Sleuth";
  if (score >= 100) return "Rookie Recoverer";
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

function countVowels(word: string): number {
  return vowelPositions(word).length;
}

/** Small deterministic PRNG (mulberry32). Used for the daily puzzle and --seed. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function (): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rand: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

type PickedWord = { entry: WordEntry; band: Band };

/** Pick the 10 words for a Classic game: 3 easy, 4 medium, 3 hard, no repeats. */
function pickGameWords(rand: () => number = Math.random): PickedWord[] {
  const picked: PickedWord[] = [];
  for (const entry of shuffle(EASY, rand).slice(0, 3)) {
    picked.push({ entry, band: "easy" });
  }
  for (const entry of shuffle(MEDIUM, rand).slice(0, 4)) {
    picked.push({ entry, band: "medium" });
  }
  for (const entry of shuffle(HARD, rand).slice(0, 3)) {
    picked.push({ entry, band: "hard" });
  }
  return picked;
}

/** Pick the 5 words for a Daily puzzle: 2 easy, 2 medium, 1 hard, no repeats. */
function pickDailyWords(dateKey: string): PickedWord[] {
  const seed = parseInt(dateKey.replace(/-/g, ""), 10);
  const rand = mulberry32(seed);
  const picked: PickedWord[] = [];
  for (const entry of shuffle(EASY, rand).slice(0, 2)) {
    picked.push({ entry, band: "easy" });
  }
  for (const entry of shuffle(MEDIUM, rand).slice(0, 2)) {
    picked.push({ entry, band: "medium" });
  }
  for (const entry of shuffle(HARD, rand).slice(0, 1)) {
    picked.push({ entry, band: "hard" });
  }
  return picked;
}

/** The full pool for Lightning, shuffled once per game. */
function pickLightningPool(rand: () => number = Math.random): PickedWord[] {
  const pool: PickedWord[] = [];
  for (const entry of EASY) pool.push({ entry, band: "easy" });
  for (const entry of MEDIUM) pool.push({ entry, band: "medium" });
  for (const entry of HARD) pool.push({ entry, band: "hard" });
  return shuffle(pool, rand);
}

function todayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

const WRONG_GUESS_PENALTY = 15;
const HINT_COST = 10;
const CLASSIC_MAX_WRONG = 3;
const CLASSIC_MAX_HINTS = 2;
const LIGHTNING_MAX_WRONG = 2;
const LIGHTNING_MAX_HINTS = 1;

function basePoints(word: string): number {
  return 40 + 10 * word.length;
}

function streakBonus(streakBefore: number): number {
  return 10 * streakBefore;
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

function makeRl(): readline.Interface {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
}

function ask(rl: readline.Interface, prompt: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => resolve(answer.trim()));
  });
}

/**
 * Ask a question with a time limit. Resolves null when the time runs out;
 * the readline interface is closed so the game can end cleanly.
 */
function askWithTimeout(
  rl: readline.Interface,
  prompt: string,
  ms: number,
): Promise<{ value: string | null; timedOut: boolean }> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      try {
        rl.close();
      } catch {
        // already closed
      }
      resolve({ value: null, timedOut: true });
    }, ms);
    rl.question(prompt, (answer) => {
      clearTimeout(timer);
      resolve({ value: answer.trim(), timedOut: false });
    });
  });
}

// ---------------------------------------------------------------------------
// One round. The same round engine drives Classic, Lightning and Daily.
// askFn returns the player's answer, or null when time runs out.
// ---------------------------------------------------------------------------

type RoundOptions = {
  maxWrong: number;
  maxHints: number;
  /** When set, a correct answer earns +1 point per whole second left. */
  deadlineMs?: number;
  /** Cap on the streak bonus (Lightning caps it so scores stay sane). */
  streakBonusCap?: number;
  askFn: (prompt: string) => Promise<string | null>;
};

type RoundResult = {
  points: number;
  solved: boolean;
  gaveUp: boolean;
  timedOut: boolean;
  vowelsRecovered: number;
};

async function playRound(
  entry: WordEntry,
  band: Band,
  roundLabel: string,
  streakBefore: number,
  options: RoundOptions,
): Promise<RoundResult> {
  const word = entry.word;
  const revealed = new Set<number>();
  const vowels = vowelPositions(word);
  let wrongGuesses = 0;
  let hintsUsed = 0;

  console.log(`${AMBER}--- ${roundLabel}  [${band}] ---${RESET}`);
  console.log(`Clue: ${entry.clue}`);
  console.log(`Word length: ${word.length} letters (${vowels.length} vowels stolen)`);
  if (options.deadlineMs !== undefined) {
    const secondsLeft = Math.max(0, Math.ceil((options.deadlineMs - Date.now()) / 1000));
    console.log(`${CYAN}Time left: ${secondsLeft}s${RESET}`);
  }
  console.log("");

  while (true) {
    console.log(`  ${BOLD}${skeleton(word, revealed)}${RESET}`);
    console.log(
      `${DIM}Type your guess, or "hint" (reveal a vowel, -${HINT_COST} pts, ` +
        `max ${options.maxHints} this round), "skip" to give up, "quit" to end the game.${RESET}`,
    );
    const raw = await options.askFn("Your answer: ");
    if (raw === null) {
      console.log(`${RED}${BOLD}Time's up! The word was ${word}.${RESET}`);
      return { points: 0, solved: false, gaveUp: false, timedOut: true, vowelsRecovered: 0 };
    }
    const answer = raw.toUpperCase();

    if (answer === "") {
      console.log("Type a guess, or use hint / skip / quit. An empty answer costs nothing.");
      continue;
    }

    if (answer === "QUIT") {
      return { points: 0, solved: false, gaveUp: true, timedOut: false, vowelsRecovered: 0 };
    }

    if (answer === "SKIP") {
      console.log(`${RED}Gave up. The word was ${BOLD}${word}${RESET}.`);
      return { points: 0, solved: false, gaveUp: false, timedOut: false, vowelsRecovered: 0 };
    }

    if (answer === "HINT") {
      if (hintsUsed >= options.maxHints) {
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
      const timeBonus =
        options.deadlineMs !== undefined
          ? Math.max(0, Math.floor((options.deadlineMs - Date.now()) / 1000))
          : 0;
      const bonus =
        options.streakBonusCap !== undefined
          ? Math.min(streakBonus(streakBefore), options.streakBonusCap)
          : streakBonus(streakBefore);
      const points =
        basePoints(word) +
        bonus +
        timeBonus -
        WRONG_GUESS_PENALTY * wrongGuesses -
        HINT_COST * hintsUsed;
      console.log(`${GREEN}${BOLD}Recovered! ${word} — ${entry.clue}.${RESET}`);
      console.log(
        `${GREEN}+${points} points ` +
          `(base ${basePoints(word)}` +
          `${bonus > 0 ? ` + streak bonus ${bonus}` : ""}` +
          `${timeBonus > 0 ? ` + speed bonus ${timeBonus}` : ""}` +
          `${wrongGuesses > 0 ? ` - ${WRONG_GUESS_PENALTY * wrongGuesses} for wrong guesses` : ""}` +
          `${hintsUsed > 0 ? ` - ${HINT_COST * hintsUsed} for hints` : ""})${RESET}`,
      );
      return { points, solved: true, gaveUp: false, timedOut: false, vowelsRecovered: vowels.length };
    }

    wrongGuesses++;
    if (wrongGuesses >= options.maxWrong) {
      console.log(
        `${RED}${options.maxWrong} wrong ${options.maxWrong === 1 ? "guess" : "guesses"}. ` +
          `The word was ${BOLD}${word}${RESET}. The vowels stay stolen this time.${RESET}`,
      );
      return { points: 0, solved: false, gaveUp: false, timedOut: false, vowelsRecovered: 0 };
    }
    console.log(
      `${RED}Not quite. "${raw}" is not the word. ` +
        `${options.maxWrong - wrongGuesses} ${options.maxWrong - wrongGuesses === 1 ? "try" : "tries"} left ` +
        `(-${WRONG_GUESS_PENALTY} points if you solve it).${RESET}`,
    );
  }
}

// ---------------------------------------------------------------------------
// Shared game state and summary
// ---------------------------------------------------------------------------

type GameSummary = {
  totalScore: number;
  solved: number;
  bestStreak: number;
  roundsPlayed: number;
  quitEarly: boolean;
  timedOut: boolean;
  vowelsRecovered: number;
  solvedByBand: Record<Band, number>;
};

function emptySummary(): GameSummary {
  return {
    totalScore: 0,
    solved: 0,
    bestStreak: 0,
    roundsPlayed: 0,
    quitEarly: false,
    timedOut: false,
    vowelsRecovered: 0,
    solvedByBand: { easy: 0, medium: 0, hard: 0 },
  };
}

function printSummary(summary: GameSummary, title: string): void {
  clearScreen();
  banner();
  console.log(`${BOLD}${title}${RESET}`);
  console.log("");
  console.log(`Words recovered: ${summary.solved} of ${summary.roundsPlayed} played`);
  console.log(
    `  Short: ${summary.solvedByBand.easy}   Medium: ${summary.solvedByBand.medium}   Long: ${summary.solvedByBand.hard}`,
  );
  console.log(`Vowels recovered: ${summary.vowelsRecovered}`);
  console.log(`Best streak: ${summary.bestStreak}${summary.bestStreak >= 3 ? "  (on fire!)" : ""}`);
  console.log(`Final score: ${BOLD}${summary.totalScore}${RESET}`);
  console.log(`Rank: ${AMBER}${BOLD}${rankFor(summary.totalScore)}${RESET}`);
  console.log("");
  if (summary.totalScore >= 1500) {
    console.log("Every vowel is back where it belongs. The dictionary is safe.");
  } else if (summary.totalScore >= 900) {
    console.log("A masterful haul. The dictionary is nearly whole again.");
  } else if (summary.totalScore >= 600) {
    console.log("A solid haul. A few vowels are still on the run.");
  } else {
    console.log("The vowels got away this time. Play again and take them back.");
  }
  console.log("");
}

// ---------------------------------------------------------------------------
// Classic: 10 rounds, 3 short, 4 medium, 3 long.
// ---------------------------------------------------------------------------

async function playClassic(rl: readline.Interface, rand: () => number): Promise<GameSummary> {
  const words = pickGameWords(rand);
  const summary = emptySummary();
  let streak = 0;

  for (let i = 0; i < words.length; i++) {
    clearScreen();
    banner();
    console.log(`Score so far: ${BOLD}${summary.totalScore}${RESET}   Streak: ${streak}`);
    console.log("");
    const result = await playRound(words[i].entry, words[i].band, `Round ${i + 1} of 10`, streak, {
      maxWrong: CLASSIC_MAX_WRONG,
      maxHints: CLASSIC_MAX_HINTS,
      askFn: async (prompt) => ask(rl, prompt),
    });
    summary.roundsPlayed++;
    if (result.gaveUp) {
      summary.quitEarly = true;
      break;
    }
    if (result.solved) {
      summary.solved++;
      summary.solvedByBand[words[i].band]++;
      summary.vowelsRecovered += result.vowelsRecovered;
      streak++;
      summary.bestStreak = Math.max(summary.bestStreak, streak);
      summary.totalScore += result.points;
    } else {
      streak = 0;
    }
    console.log("");
    console.log(`Total score: ${BOLD}${summary.totalScore}${RESET}`);
    if (i < words.length - 1) {
      await ask(rl, "Press Enter for the next round...");
    }
  }

  return summary;
}

// ---------------------------------------------------------------------------
// Lightning: 60 seconds, as many words as you can. Two wrong guesses ends
// a word, one hint per word. +1 point per second left when you solve.
// ---------------------------------------------------------------------------

async function playLightning(
  rl: readline.Interface,
  seconds: number,
  rand: () => number,
): Promise<GameSummary> {
  const deadlineMs = Date.now() + seconds * 1000;
  const pool = pickLightningPool(rand);
  const summary = emptySummary();
  let streak = 0;
  let poolIndex = 0;

  console.log(`${CYAN}${BOLD}LIGHTNING ROUND — ${seconds} seconds on the clock!${RESET}`);
  console.log(`${DIM}Words keep coming until the clock runs out. Two wrong guesses ends a word.${RESET}`);
  console.log("");

  while (true) {
    const remainingMs = deadlineMs - Date.now();
    if (remainingMs <= 0) {
      summary.timedOut = true;
      break;
    }
    const picked = pool[poolIndex % pool.length];
    poolIndex++;
    clearScreen();
    banner();
    console.log(
      `Score so far: ${BOLD}${summary.totalScore}${RESET}   Streak: ${streak}   ` +
        `${CYAN}Time left: ${Math.ceil(remainingMs / 1000)}s${RESET}`,
    );
    console.log("");
    const result = await playRound(picked.entry, picked.band, `Lightning word ${summary.roundsPlayed + 1}`, streak, {
      maxWrong: LIGHTNING_MAX_WRONG,
      maxHints: LIGHTNING_MAX_HINTS,
      deadlineMs,
      streakBonusCap: 50,
      askFn: async (prompt) => {
        const remaining = deadlineMs - Date.now();
        if (remaining <= 0) return null;
        const out = await askWithTimeout(rl, prompt, remaining);
        return out.timedOut ? null : out.value;
      },
    });
    summary.roundsPlayed++;
    if (result.gaveUp) {
      summary.quitEarly = true;
      break;
    }
    if (result.timedOut) {
      summary.timedOut = true;
      break;
    }
    if (result.solved) {
      summary.solved++;
      summary.solvedByBand[picked.band]++;
      summary.vowelsRecovered += result.vowelsRecovered;
      streak++;
      summary.bestStreak = Math.max(summary.bestStreak, streak);
      summary.totalScore += result.points;
    } else {
      streak = 0;
    }
    if (deadlineMs - Date.now() <= 0) {
      summary.timedOut = true;
      break;
    }
    console.log("");
  }

  console.log("");
  console.log(`${CYAN}${BOLD}Time's up!${RESET}`);
  return summary;
}

// ---------------------------------------------------------------------------
// Daily puzzle: five words, the same for everyone on the same day.
// ---------------------------------------------------------------------------

async function playDaily(rl: readline.Interface, dateKey: string): Promise<GameSummary> {
  const words = pickDailyWords(dateKey);
  const summary = emptySummary();
  let streak = 0;

  console.log(`${CYAN}${BOLD}DAILY PUZZLE — ${dateKey}${RESET}`);
  console.log(`${DIM}Five words, the same for everyone today. Come back tomorrow for a new set.${RESET}`);
  console.log("");

  for (let i = 0; i < words.length; i++) {
    clearScreen();
    banner();
    console.log(`${CYAN}Daily puzzle ${dateKey}${RESET}`);
    console.log(`Score so far: ${BOLD}${summary.totalScore}${RESET}   Streak: ${streak}`);
    console.log("");
    const result = await playRound(words[i].entry, words[i].band, `Daily ${i + 1} of 5`, streak, {
      maxWrong: CLASSIC_MAX_WRONG,
      maxHints: CLASSIC_MAX_HINTS,
      askFn: async (prompt) => ask(rl, prompt),
    });
    summary.roundsPlayed++;
    if (result.gaveUp) {
      summary.quitEarly = true;
      break;
    }
    if (result.solved) {
      summary.solved++;
      summary.solvedByBand[words[i].band]++;
      summary.vowelsRecovered += result.vowelsRecovered;
      streak++;
      summary.bestStreak = Math.max(summary.bestStreak, streak);
      summary.totalScore += result.points;
    } else {
      streak = 0;
    }
    console.log("");
    console.log(`Total score: ${BOLD}${summary.totalScore}${RESET}`);
    if (i < words.length - 1) {
      await ask(rl, "Press Enter for the next word...");
    }
  }

  return summary;
}

function printDailyResultLine(dateKey: string, summary: GameSummary): void {
  console.log(
    `${BOLD}Your result: Vowel Heist Daily ${dateKey}: ${summary.solved}/5 words, ` +
      `${summary.totalScore} pts, rank ${rankFor(summary.totalScore)}${RESET}`,
  );
  console.log(`${DIM}Share it and see how your friends did on the same five words.${RESET}`);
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
  console.log("Run without --demo in a terminal to play the full game:");
  console.log("  1. Classic — 10 rounds");
  console.log("  2. Lightning — 60 seconds, as many words as you can");
  console.log("  3. Daily puzzle — today's five words, same for everyone");
}

// ---------------------------------------------------------------------------
// Help and menu
// ---------------------------------------------------------------------------

function printHelp(): void {
  banner();
  console.log("HOW TO PLAY");
  console.log("  The vowels have been stolen from the dictionary. Each round");
  console.log("  shows a word with its vowels hidden, plus a clue.");
  console.log("  Type the full word to recover it.");
  console.log("");
  console.log("  MODES");
  console.log("    Classic    10 rounds: 3 short words, 4 medium, 3 long.");
  console.log("    Lightning  60 seconds, as many words as you can. Two wrong");
  console.log("               guesses ends a word, one hint per word, and every");
  console.log("               correct answer earns +1 point per second left.");
  console.log("               The streak bonus caps at +50 in this mode.");
  console.log("    Daily      Five words, the same for everyone on the same day.");
  console.log("               A new set arrives every day.");
  console.log("");
  console.log("  COMMANDS DURING A ROUND");
  console.log('    <your guess>   try to recover the word');
  console.log('    hint           reveal one vowel (-10 points, max 2 per round,');
  console.log("                   1 per round in Lightning)");
  console.log("    skip           give up on the round (0 points)");
  console.log("    quit           end the game early");
  console.log("");
  console.log("  SCORING");
  console.log("  Base: 40 + 10 per letter, -15 per wrong guess, -10 per hint,");
  console.log("  +10 per consecutive correct answer before this one.");
  console.log("  Three wrong guesses ends the round with 0 points");
  console.log("  (two in Lightning).");
  console.log("");
  console.log("  RANKS, from Vowel Victim up to Dictionary Legend.");
  console.log("");
  console.log("USAGE");
  console.log("  node main.ts                 open the menu");
  console.log("  node main.ts --classic       play the Classic game");
  console.log("  node main.ts --lightning [s] play Lightning (default 60s)");
  console.log("  node main.ts --daily         play today's daily puzzle");
  console.log("  node main.ts --demo          watch a scripted demo game");
  console.log("  node main.ts --help          show these rules");
  console.log("");
  console.log("  --seed N        play with a fixed shuffle (for practice)");
  console.log("  --date YYYY-MM-DD  play a different day's daily puzzle");
}

function printMenu(): void {
  clearScreen();
  banner();
  console.log("  Choose a mode:");
  console.log("");
  console.log("    1. Classic game    — 10 rounds, short to long");
  console.log("    2. Lightning round — 60 seconds, as many words as you can");
  console.log("    3. Daily puzzle    — today's five words, same for everyone");
  console.log("    4. How to play");
  console.log("    5. Demo game");
  console.log("    6. Quit");
  console.log("");
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

type Flags = {
  seed?: number;
  dateKey?: string;
  lightningSeconds?: number;
};

function parseFlags(args: string[]): Flags {
  const flags: Flags = {};
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--seed" && args[i + 1] !== undefined) {
      const n = parseInt(args[i + 1], 10);
      if (!Number.isNaN(n)) flags.seed = n;
      i++;
    } else if (arg.startsWith("--seed=")) {
      const n = parseInt(arg.slice("--seed=".length), 10);
      if (!Number.isNaN(n)) flags.seed = n;
    } else if (arg === "--date" && args[i + 1] !== undefined) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(args[i + 1])) flags.dateKey = args[i + 1];
      i++;
    } else if (arg.startsWith("--date=")) {
      const value = arg.slice("--date=".length);
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) flags.dateKey = value;
    } else if (arg === "--lightning" && args[i + 1] !== undefined && /^\d+$/.test(args[i + 1])) {
      flags.lightningSeconds = Math.min(300, Math.max(5, parseInt(args[i + 1], 10)));
      i++;
    }
  }
  return flags;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const flags = parseFlags(args);
  const rand: () => number =
    flags.seed !== undefined ? mulberry32(flags.seed) : Math.random;

  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    return;
  }

  if (args.includes("--demo") || !process.stdin.isTTY) {
    runDemo();
    return;
  }

  // Direct mode flags: play one mode and exit.
  if (args.includes("--classic")) {
    const rl = makeRl();
    try {
      const summary = await playClassic(rl, rand);
      printSummary(summary, "CLASSIC GAME OVER");
    } finally {
      try {
        rl.close();
      } catch {
        // already closed
      }
    }
    return;
  }

  if (args.includes("--lightning")) {
    const seconds = flags.lightningSeconds ?? 60;
    const rl = makeRl();
    try {
      const summary = await playLightning(rl, seconds, rand);
      printSummary(summary, `LIGHTNING ROUND OVER — ${seconds} SECONDS`);
    } finally {
      try {
        rl.close();
      } catch {
        // already closed
      }
    }
    return;
  }

  if (args.includes("--daily")) {
    const dateKey = flags.dateKey ?? todayKey();
    const rl = makeRl();
    try {
      const summary = await playDaily(rl, dateKey);
      printSummary(summary, `DAILY PUZZLE ${dateKey} — DONE`);
      printDailyResultLine(dateKey, summary);
    } finally {
      try {
        rl.close();
      } catch {
        // already closed
      }
    }
    return;
  }

  // Interactive menu.
  let rl = makeRl();
  try {
    while (true) {
      printMenu();
      const choice = (await ask(rl, "Choose (1-6): ")).trim();

      if (choice === "1") {
        const summary = await playClassic(rl, rand);
        printSummary(summary, "CLASSIC GAME OVER");
        await ask(rl, "Press Enter to return to the menu...");
      } else if (choice === "2") {
        const seconds = flags.lightningSeconds ?? 60;
        const summary = await playLightning(rl, seconds, rand);
        // The clock may have closed the readline; always start fresh.
        try {
          rl.close();
        } catch {
          // already closed
        }
        rl = makeRl();
        printSummary(summary, `LIGHTNING ROUND OVER — ${seconds} SECONDS`);
        await ask(rl, "Press Enter to return to the menu...");
      } else if (choice === "3") {
        const dateKey = flags.dateKey ?? todayKey();
        const summary = await playDaily(rl, dateKey);
        printSummary(summary, `DAILY PUZZLE ${dateKey} — DONE`);
        printDailyResultLine(dateKey, summary);
        await ask(rl, "Press Enter to return to the menu...");
      } else if (choice === "4") {
        printHelp();
        await ask(rl, "Press Enter to return to the menu...");
      } else if (choice === "5") {
        runDemo();
        await ask(rl, "Press Enter to return to the menu...");
      } else if (choice === "6" || choice.toLowerCase() === "quit" || choice.toLowerCase() === "q") {
        console.log("Thanks for playing Vowel Heist. The vowels thank you.");
        break;
      } else {
        console.log("Pick 1-6, or 6 to quit.");
      }
    }
  } finally {
    try {
      rl.close();
    } catch {
      // already closed
    }
  }
}

main().catch((error: unknown) => {
  console.error("Something went wrong:", error instanceof Error ? error.message : error);
  process.exit(1);
});
