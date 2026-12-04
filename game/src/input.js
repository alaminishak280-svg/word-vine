// Word Vine: keyboard and buttons. Translates presses into actions;
// the actions themselves live in main.js, the rules in vine.js.
import { typeLetter, backspace } from './vine.js';

/**
 * Bind the physical keyboard and the on-screen keyboard.
 * `actions` is { press(key), pause(), start(), resume(), restart() }.
 * `isPlaying` reports whether the game is on the play screen.
 */
export function bindInput(game, actions, isPlaying) {
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'Enter') {
      event.preventDefault();
      if (game.screen === 'title') actions.start();
      else if (game.screen === 'over') actions.restart();
      else if (isPlaying()) actions.press('ENTER');
      return;
    }
    // Escape alone pauses: P, H and N are letters, so they must type.
    // Hint and Prune live on their buttons, not on keys.
    if (key === 'Escape') {
      if (game.screen === 'play') actions.pause();
      else if (game.screen === 'pause') actions.resume();
      return;
    }
    if (!isPlaying()) return;
    if (key === 'Backspace') {
      event.preventDefault();
      actions.press('BACK');
      return;
    }
    if (/^[a-zA-Z]$/.test(key)) {
      actions.press(key.toUpperCase());
    }
  });

  const bind = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };
  bind('btnStart', actions.start);
  bind('btnDaily', () => actions.start('daily'));
  bind('btnResume', actions.resume);
  bind('btnRestartPause', actions.restart);
  bind('btnAgain', actions.restart);
  bind('btnHint', actions.hint);
  bind('btnPrune', actions.prune);
  bind('btnPause', actions.pause);
}

/** Apply one on-screen/physical key press to the draft or the game. */
export function applyPress(game, key, actions) {
  if (key === 'ENTER') {
    actions.submit();
    return;
  }
  if (key === 'BACK') {
    backspace(game);
    return;
  }
  typeLetter(game, key);
}
