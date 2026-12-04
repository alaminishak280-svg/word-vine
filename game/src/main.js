// Word Vine: the wiring. Owns the game object, the clock and the
// screen flow; rules live in vine.js, the look in render.js.
import { BEST_KEY } from './config.js';
import { createGame, startGame, submitWord, useHint, prune, tick } from './vine.js';
import { buildKeyboard, update } from './render.js';
import { bindInput, applyPress } from './input.js';
import { stageShot } from './shots.js';

const game = createGame();

function loadBest() {
  try {
    game.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    game.best = 0;
  }
}

function saveBest() {
  if (game.score <= game.best) return;
  game.best = game.score;
  game.newBest = true;
  try {
    window.localStorage.setItem(BEST_KEY, String(game.best));
  } catch {
    // Best score is a nicety; the game plays fine without storage.
  }
}

function refresh() {
  update(game);
}

const actions = {
  press(key) {
    if (game.screen !== 'play') return;
    applyPress(game, key, actions);
    refresh();
  },
  submit() {
    if (game.screen !== 'play') return;
    const result = submitWord(game, game.draft);
    if (result.ok) saveBest();
    refresh();
  },
  hint() {
    if (game.screen !== 'play') return;
    useHint(game);
    refresh();
  },
  prune() {
    if (game.screen !== 'play') return;
    prune(game);
    refresh();
  },
  pause() {
    if (game.screen !== 'play') return;
    game.screen = 'pause';
    refresh();
  },
  resume() {
    if (game.screen !== 'pause') return;
    game.screen = 'play';
    refresh();
  },
  start(mode) {
    // Called with a click event from the Classic button (not 'daily')
    // and with 'daily' from the Daily Vine button; Enter gives no arg.
    startGame(game, mode === 'daily' ? 'daily' : 'classic');
    refresh();
  },
  restart() {
    startGame(game, game.mode);
    refresh();
  },
};

loadBest();
buildKeyboard((key) => actions.press(key));
bindInput(game, actions, () => game.screen === 'play');

// The clock: 100 ms steps, so the timer feels smooth.
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.5, (now - last) / 1000);
  last = now;
  const was = game.screen;
  tick(game, dt);
  if (game.screen === 'over' && was === 'play') saveBest();
  if (game.screen === 'play' || game.screen === 'over') refresh();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A staged scene (?shot=start|play|end) is for screenshots only.
stageShot(game, actions, refresh);
refresh();
