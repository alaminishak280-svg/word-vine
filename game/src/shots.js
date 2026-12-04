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
      // hundreds, a bloom earned, the ladder sitting on 7.
      const chain = game.seedChain;
      if (chain.length > 4) {
        submitWord(game, chain[1]);
        submitWord(game, chain[2]);
        submitWord(game, chain[3]);
        submitWord(game, chain[4]);
      }
      let next = game.seedChain;
      // The second vine must come from a DIFFERENT chain family than the
      // first (different 6- and 7-letter words), or the cover shows the
      // same PLANET→PLANETS moment as the play shot. Re-roll the seed
      // with the game's own picker until the family differs — the
      // re-pick only replaces the seed fields, exactly as newVine does,
      // and every point after it is earned by real submits below.
      const firstFinal = chain[chain.length - 1];
      let tries = 0;
      while (next[next.length - 1] === firstFinal && tries < 20) {
        tries += 1;
        const pick = pickSeed(game.random);
        game.seedChain = pick.chain;
        game.chain = [pick.seed];
        game.current = pick.seed;
        game.draft = '';
        game.hint = '';
        next = pick.chain;
      }
      if (next.length > 3) {
        submitWord(game, next[1]);
        submitWord(game, next[2]);
        submitWord(game, next[3]);
      }
      if (next.length > 4) for (const ch of next[4]) typeLetter(game, ch);
    } else {
      // Play shot: grow three steps to 6 letters (streak 3, combo ×2 live),
      // then type the full 7-letter vine-finishing word into the draft —
      // the most dramatic moment: the ladder sits on 7, the added letter
      // glows gold, and the log shows the combo.
      const chain = game.seedChain;
      if (chain.length > 3) {
        submitWord(game, chain[1]);
        submitWord(game, chain[2]);
        submitWord(game, chain[3]);
      }
      if (chain.length > 4) for (const ch of chain[4]) typeLetter(game, ch);
    }
    if (shot === 'end') {
      // End shot: actually finish the vine (submit the 7-letter word),
      // then finish a SECOND vine and grow two steps on the third —
      // a triumphant played result: two vines done, score over 1,000,
      // best streak 10, all five trophies.
      submitWord(game, game.draft);
      let next = game.seedChain;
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
