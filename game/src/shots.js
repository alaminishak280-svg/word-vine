// Word Vine: staged scenes for screenshots (?shot=start|play|end).
// These are real renders of the game's own code — never composited
// or borrowed. The shots use a fixed random seed, so the same URL
// always shows the same screen. Normal play ignores this file.
import { startGame, submitWord, typeLetter } from './vine.js';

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

export function stageShot(game, actions, refresh) {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;
  if (shot === 'play' || shot === 'end') {
    game.random = mulberry32(1);
    startGame(game);
    // Grow two steps along the seed chain, so the play screen looks
    // lived-in: a trail behind, a word on the vine, and the next word
    // fully typed in the draft, its added letter highlighted.
    const chain = game.seedChain;
    if (chain.length > 2) {
      submitWord(game, chain[1]);
      submitWord(game, chain[2]);
    }
    if (chain.length > 3) for (const ch of chain[3]) typeLetter(game, ch);
    if (shot === 'end') {
      game.score = 250;
      game.vines = 1;
      game.bestStreak = 6;
      game.best = Math.max(game.best, game.score);
      game.newBest = true;
      game.timeLeft = 0;
      game.screen = 'over';
    }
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
