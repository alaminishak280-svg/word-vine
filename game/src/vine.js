// Word Vine: the rules, and nothing else. No DOM in here, so the
// whole game can be driven from a test or from the screenshot shots.
import {
  WIN_LENGTH,
  START_SECONDS,
  TIME_PER_GROW,
  TIME_PER_VINE,
  POINTS_PER_LETTER,
  VINE_BONUS,
  HINT_COST,
  PRUNE_COST,
  WRONG_TIME_COST,
  STREAK_BONUS_EVERY,
  STREAK_BONUS_POINTS,
  LOG_MAX,
} from './config.js';
import { isWord, isGrowth, nextWords, pickSeed, CHAINS } from './words.js';

/** Today's Daily Vine seed index: the same seed for every player, every day. */
function dailyChain() {
  const day = Math.floor(Date.now() / 86400000);
  const chain = CHAINS[((day % CHAINS.length) + CHAINS.length) % CHAINS.length];
  return { seed: chain[0], chain: [...chain] };
}

/** A fresh game. `random` is injectable so screenshots are repeatable. */
export function createGame(random = Math.random) {
  return {
    random,
    screen: 'title', // title | play | pause | over
    mode: 'classic', // classic | daily (Daily Vine: today's seed for everyone)
    score: 0,
    best: 0,
    newBest: false,
    vines: 0,
    streak: 0,
    bestStreak: 0,
    mult: 1, // combo multiplier: ×2 from a 3-grow streak, ×3 from 6
    maxMult: 1, // best combo reached this run (drives the end-screen trophies)
    vineIndex: 0, // vines started this run (0 = the first seed)
    timeLeft: START_SECONDS,
    chain: [],
    current: '',
    draft: '',
    log: [],
    hint: '',
    seedChain: [],
  };
}

export function startGame(game, mode = 'classic') {
  game.mode = mode === 'daily' ? 'daily' : 'classic';
  game.score = 0;
  game.newBest = false;
  game.vines = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.mult = 1;
  game.maxMult = 1;
  game.vineIndex = 0;
  game.timeLeft = START_SECONDS;
  game.log = [];
  game.hint = '';
  game.draft = '';
  newVine(game);
  game.screen = 'play';
  log(game, 'good', 'A seed sprouts! Grow it one letter at a time.');
}

/** Sprout a fresh seed vine. The player may follow the seed chain or branch. */
export function newVine(game) {
  // Daily Vine: the run's first seed is today's seed, the same for everyone.
  // Later vines are random, as in Classic.
  const first = game.vineIndex === 0;
  game.vineIndex += 1;
  const { seed, chain } =
    game.mode === 'daily' && first ? dailyChain() : pickSeed(game.random);
  game.seedChain = chain;
  game.chain = [seed];
  game.current = seed;
  game.draft = '';
  game.hint = '';
}

function log(game, kind, text) {
  game.log.unshift({ kind, text });
  if (game.log.length > LOG_MAX) game.log.length = LOG_MAX;
}

/** Try to grow the vine with `raw`. Returns { ok, reason? }. */
export function submitWord(game, raw) {
  const word = String(raw || '').trim().toUpperCase();
  if (!word) return { ok: false, reason: 'empty' };
  if (word.length !== game.current.length + 1) {
    return reject(
      game,
      `"${word}" must be exactly one letter longer than ${game.current}.`
    );
  }
  if (!isWord(word)) {
    return reject(game, `"${word}" is not in the word list. Try another word.`);
  }
  if (!isGrowth(game.current, word)) {
    return reject(
      game,
      `"${word}" is a word, but it must keep ${game.current} in order and add exactly one letter.`
    );
  }
  const previous = game.current;
  game.chain.push(word);
  game.current = word;
  game.draft = '';
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  // Combo: a 3-grow streak doubles the points, 6 in a row triples them.
  game.mult = game.streak >= 6 ? 3 : game.streak >= 3 ? 2 : 1;
  game.maxMult = Math.max(game.maxMult, game.mult);
  const gained = word.length * POINTS_PER_LETTER * game.mult;
  game.score += gained;
  game.timeLeft += TIME_PER_GROW;
  game.hint = '';
  if (game.streak > 0 && game.streak % STREAK_BONUS_EVERY === 0) {
    game.score += STREAK_BONUS_POINTS;
    log(game, 'good', `${game.streak} in a row! Streak bonus +${STREAK_BONUS_POINTS}.`);
  }
  if (word.length >= WIN_LENGTH) {
    game.vines += 1;
    game.score += VINE_BONUS;
    game.timeLeft += TIME_PER_VINE;
    log(game, 'good', `Vine complete! ${word} — +${VINE_BONUS} pts, +${TIME_PER_VINE}s. A new seed sprouts.`);
    newVine(game);
  } else {
    log(
      game,
      'good',
      game.mult > 1
        ? `${previous} → ${word} — Combo ×${game.mult}! +${gained} pts.`
        : `${previous} → ${word} — nice growth!`
    );
  }
  return { ok: true, word };
}

function reject(game, text) {
  game.streak = 0;
  game.mult = 1;
  game.timeLeft = Math.max(0, game.timeLeft - WRONG_TIME_COST);
  log(game, 'bad', text);
  return { ok: false, reason: text };
}

/** Reveal one valid next word. Costs points, never below zero. */
export function useHint(game) {
  const options = nextWords(game.current);
  if (options.length === 0) {
    log(game, 'bad', `No way up from ${game.current} — prune it for a fresh seed (N).`);
    return null;
  }
  game.score = Math.max(0, game.score - HINT_COST);
  const hint = options[Math.floor(game.random() * options.length)];
  game.hint = hint;
  log(game, 'hint', `Hint (−${HINT_COST} pts): try ${hint}.`);
  return hint;
}

/** Throw the current vine away and sprout a fresh seed. Costs points. */
export function prune(game) {
  game.score = Math.max(0, game.score - PRUNE_COST);
  game.streak = 0;
  game.mult = 1;
  const old = game.current;
  log(game, 'hint', `Pruned ${old} (−${PRUNE_COST} pts). A fresh seed sprouts.`);
  newVine(game);
}

/** Advance the clock by `dt` seconds. Ends the game at zero. */
export function tick(game, dt) {
  if (game.screen !== 'play') return;
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.screen = 'over';
  }
}

/** Type one letter into the draft. A draft is never longer than the next word. */
export function typeLetter(game, letter) {
  const ch = String(letter || '').toUpperCase();
  if (!/^[A-Z]$/.test(ch)) return;
  if (game.draft.length >= game.current.length + 1) return;
  game.draft += ch;
}

export function backspace(game) {
  game.draft = game.draft.slice(0, -1);
}
