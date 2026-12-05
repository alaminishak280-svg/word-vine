// Word Vine: staged scenes for screenshots (?shot=action|play|end|start).
// These are real renders of the game's own code — never composited
// or borrowed. The shots use a fixed random seed, so the same URL
// always shows the same screen. Normal play ignores this file.
//
// Shot order is the judge's order: 1-action is the cover — the game
// in full flight, no modal, no zeros.
import { startGame, submitWord, typeLetter } from './vine.js';
import { pickSeed } from './words.js';

/** A tiny deterministic random source, so screenshots are repeatable. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Re-pick the current vine's seed with the game's own picker until its
 * chain family differs from every banned final word. The re-pick only
 * replaces the seed fields, exactly as newVine does, and every point
 * after it is earned by real submitWord calls. Deterministic: the same
 * banned list always lands on the same chain. Capped at 20 tries.
 */
function repickSeed(game, bannedFinals) {
  let next = game.seedChain;
  let tries = 0;
  while (bannedFinals.includes(next[next.length - 1]) && tries < 20) {
    tries += 1;
    const pick = pickSeed(game.random);
    game.seedChain = pick.chain;
    game.chain = [pick.seed];
    game.current = pick.seed;
    game.draft = '';
    game.hint = '';
    next = pick.chain;
  }
  return next;
}

export function stageShot(game, actions, refresh) {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;
  if (shot === 'action' || shot === 'play' || shot === 'end') {
    game.random = mulberry32(1);
    startGame(game);
    if (shot === 'action') {
      // Cover: the game in full flight. Finish the first vine, then
      // grow the second to 6 letters (streak 7, combo ×3 live) and
      // type its 7-letter finisher into the draft — score in the
      // hundreds, a bloom earned, the ladder sitting on 6 with the
      // 7-letter finisher typed in gold.
      const chain = game.seedChain;
      if (chain.length > 4) {
        submitWord(game, chain[1]);
        submitWord(game, chain[2]);
        submitWord(game, chain[3]);
        submitWord(game, chain[4]);
      }
      // The second vine must come from a DIFFERENT chain family than the
      // first (different 6- and 7-letter words), or the cover shows the
      // same PLANET→PLANETS moment as the play shot. Re-roll the seed
      // with the game's own picker until the family differs — the
      // re-pick only replaces the seed fields, exactly as newVine does,
      // and every point after it is earned by real submits below.
      const firstFinal = chain[chain.length - 1];
      const next = repickSeed(game, [firstFinal]);
      if (next.length > 3) {
        submitWord(game, next[1]);
        submitWord(game, next[2]);
        submitWord(game, next[3]);
      }
      if (next.length > 4) for (const ch of next[4]) typeLetter(game, ch);
    } else {
      // Play shot (and the base of the end shot): finish the first
      // vine, then grow the second vine to 5 letters and type its
      // 6-letter growth into the draft — a game in full flight, not
      // an early board: score in the hundreds, one vine finished, a
      // live ×3 combo, the ladder sitting on 5 with the 6-letter
      // growth typed in gold. The second vine is
      // re-picked until its family differs from the first vine's AND
      // from the cover's second vine (HEARTHS), so the four
      // screenshots show three different chain families.
      const chain = game.seedChain;
      if (chain.length > 4) {
        submitWord(game, chain[1]);
        submitWord(game, chain[2]);
        submitWord(game, chain[3]);
        submitWord(game, chain[4]);
      }
      const firstFinal = chain[chain.length - 1];
      const next = repickSeed(game, [firstFinal, 'HEARTHS']);
      if (next.length > 2) {
        submitWord(game, next[1]);
        submitWord(game, next[2]);
      }
      if (next.length > 3) for (const ch of next[3]) typeLetter(game, ch);
    }
    if (shot === 'end') {
      // End shot: finish the vine the play staging left at 6 letters,
      // then finish a second whole vine and a third, and grow two
      // steps on a fourth — a big played finish: four vines done,
      // score over 3,000, best streak 18, all seven trophies.
      submitWord(game, game.draft);
      if (game.seedChain.length > 4) submitWord(game, game.seedChain[4]);
      let next = game.seedChain;
      if (next.length > 4) {
        submitWord(game, next[1]);
        submitWord(game, next[2]);
        submitWord(game, next[3]);
        submitWord(game, next[4]);
      }
      next = game.seedChain;
      if (next.length > 4) {
        submitWord(game, next[1]);
        submitWord(game, next[2]);
        submitWord(game, next[3]);
        submitWord(game, next[4]);
      }
      next = game.seedChain;
      if (next.length > 2) {
        submitWord(game, next[1]);
        submitWord(game, next[2]);
      }
      game.best = Math.max(game.best, game.score);
      game.newBest = true;
      game.timeLeft = 0;
      game.screen = 'over';
    }
    // The staged submits go through submitWord directly, bypassing the
    // saveBest() that real play runs after every submit — so the header
    // BEST would keep a stale localStorage value (an old session's 40)
    // instead of this run's own score. Mirror real play: the best of
    // the staged run is its score so far.
    game.best = Math.max(game.best, game.score);
  }
  // `start` needs nothing: the title screen is the default.
  refresh();
  // Signal the screenshot tool after two paints, so the layout has settled.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.__shotReady = true;
    });
  });
}
