// Word Vine: everything the player sees. Pure DOM updates from the
// game state — no rules live here, so the look can change freely.
import { WIN_LENGTH, START_SECONDS } from './config.js';

const $ = (id) => document.getElementById(id);

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** Build the on-screen keyboard. `onPress` gets 'A'..'Z', 'ENTER' or 'BACK'. */
export function buildKeyboard(onPress) {
  const board = $('keyboard');
  board.innerHTML = '';
  for (const row of KEY_ROWS) {
    const rowEl = document.createElement('div');
    rowEl.className = 'kb-row';
    for (const ch of row) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'kb-key';
      button.textContent = ch;
      button.addEventListener('click', () => onPress(ch));
      rowEl.appendChild(button);
    }
    board.appendChild(rowEl);
  }
  const actionRow = document.createElement('div');
  actionRow.className = 'kb-row kb-actions';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'kb-key kb-wide';
  back.textContent = '⌫ Delete';
  back.addEventListener('click', () => onPress('BACK'));
  const enter = document.createElement('button');
  enter.type = 'button';
  enter.className = 'kb-key kb-wide kb-enter';
  enter.textContent = 'Enter ⏎';
  enter.addEventListener('click', () => onPress('ENTER'));
  actionRow.append(back, enter);
  board.appendChild(actionRow);
}

function tiles(element, word, slots, filledClass, specialIndex = -1, specialClass = '') {
  element.innerHTML = '';
  const letters = word.split('');
  for (let i = 0; i < slots; i += 1) {
    const tile = document.createElement('span');
    tile.className = 'tile';
    if (i < letters.length) {
      tile.textContent = letters[i];
      if (filledClass) tile.classList.add(filledClass);
      if (i === specialIndex && specialClass) tile.classList.add(specialClass);
    } else {
      tile.classList.add('tile-empty');
    }
    element.appendChild(tile);
  }
}

/**
 * Index in `draft` of the one letter added to `base`, or -1 when the
 * draft is not a one-letter growth of it. The added letter is the one
 * the player typed in — highlighting it shows the core mechanic.
 */
function insertedIndex(base, draft) {
  if (draft.length !== base.length + 1) return -1;
  let i = 0;
  for (let j = 0; j < draft.length; j += 1) {
    if (i < base.length && base[i] === draft[j]) {
      i += 1;
    } else if (base.slice(i) === draft.slice(j + 1)) {
      return j;
    } else {
      return -1;
    }
  }
  return -1;
}

/** The 3 → 7 growth ladder: finished lengths green, the current one gold. */
function renderLadder(game) {
  const ladder = $('growthLadder');
  ladder.innerHTML = '';
  const label = document.createElement('span');
  label.className = 'gl-label';
  label.textContent = 'Vine growth';
  ladder.appendChild(label);
  for (let len = 3; len <= WIN_LENGTH; len += 1) {
    if (len > 3) {
      const sep = document.createElement('span');
      sep.className = 'gl-sep';
      sep.textContent = '›';
      ladder.appendChild(sep);
    }
    const step = document.createElement('span');
    step.className = 'gl-step';
    if (len < game.current.length) step.classList.add('done');
    else if (len === game.current.length) step.classList.add('now');
    step.textContent = len;
    ladder.appendChild(step);
  }
  const goal = document.createElement('span');
  goal.className = 'gl-goal';
  goal.textContent =
    game.current.length >= WIN_LENGTH ? 'Vine complete!' : 'Reach 7 to finish the vine';
  ladder.appendChild(goal);
}

/** The vine itself: an SVG stem that lengthens with each growth of the
 * current vine (3 letters = a sprout, 7 = full height), leaves that
 * open as it passes them, and one gold bloom per finished vine. */
function renderVine(game) {
  const el = $('vineArt');
  const pct = Math.max(0, Math.min(1, (game.current.length - 2) / 5));
  const off = (100 - pct * 100).toFixed(1);
  const leaves = [
    // [x, y, tilt, opens when the vine reaches this fraction]
    [13, 302, -32, 0.25],
    [39, 252, 30, 0.45],
    [13, 198, -32, 0.6],
    [39, 142, 30, 0.8],
    [13, 88, -32, 0.95],
  ];
  const leafSvg = leaves
    .map(
      ([x, y, tilt, at]) =>
        `<ellipse cx="${x}" cy="${y}" rx="13" ry="7.5" fill="#7bc96f" stroke="#256b3a" stroke-width="2" transform="rotate(${tilt} ${x} ${y})" opacity="${pct >= at ? 1 : 0.18}"/>`
    )
    .join('');
  const blooms = Math.min(game.vines, 3);
  const bloomAt = [
    [26, 20],
    [12, 46],
    [40, 46],
  ];
  const bloomSvg = bloomAt
    .slice(0, blooms)
    .map(
      ([x, y]) =>
        `<g><circle cx="${x}" cy="${y - 6}" r="6" fill="#d9a441"/><circle cx="${x + 6}" cy="${y}" r="6" fill="#d9a441"/><circle cx="${x + 4}" cy="${y + 6}" r="6" fill="#d9a441"/><circle cx="${x - 4}" cy="${y + 6}" r="6" fill="#d9a441"/><circle cx="${x - 6}" cy="${y}" r="6" fill="#d9a441"/><circle cx="${x}" cy="${y}" r="4.5" fill="#b97f24"/></g>`
    )
    .join('');
  el.innerHTML =
    `<svg viewBox="0 0 52 360" preserveAspectRatio="xMidYMax meet" aria-hidden="true">` +
    `<path d="M26,352 C14,310 40,272 26,228 C14,188 38,150 26,108 C16,72 34,40 26,14" fill="none" stroke="#2e7d46" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${off}"/>` +
    leafSvg +
    bloomSvg +
    `</svg>`;
}

/** Trophies earned this run, shown on the end screen. */
function trophies(game) {
  const out = [];
  if (game.vines >= 1) out.push('FIRST VINE');
  if (game.vines >= 2) out.push('2 VINES');
  if (game.vines >= 3) out.push('3 VINES');
  if (game.bestStreak >= 5) out.push('5-STREAK');
  if (game.maxMult >= 3) out.push('COMBO ×3');
  if (game.score >= 1000) out.push('1000+ PTS');
  if (game.score >= 2000) out.push('2000+ PTS');
  return out;
}

/** Refresh every dynamic bit of the page from the game state. */
export function update(game) {
  $('score').textContent = game.score;
  $('best').textContent = game.best;
  $('vines').textContent = game.vines;
  $('modePill').classList.toggle('hidden', game.mode !== 'daily');
  // Streak with the combo multiplier riding on it (×2 from 3 in a row, ×3 from 6).
  $('streak').innerHTML =
    game.mult > 1
      ? `${game.streak} <span class="combo-pill">×${game.mult}</span>`
      : String(game.streak);
  const seconds = Math.ceil(game.timeLeft);
  $('timerText').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  $('timerBar').style.width = `${Math.max(0, Math.min(100, (game.timeLeft / START_SECONDS) * 100))}%`;
  $('timerBar').classList.toggle('low', game.timeLeft <= 15);

  // The vine so far: seed at the bottom, newest at the top — the vine
  // grows upward. (The panel is column-reverse, so the chain is appended
  // in plain order: first word lands at the bottom, newest on top.)
  renderVine(game);
  const trail = $('trail');
  trail.innerHTML = '';
  for (const word of game.chain) {
    const chip = document.createElement('span');
    chip.className = 'trail-word';
    if (word === game.current) chip.classList.add('trail-current');
    chip.textContent = word;
    trail.appendChild(chip);
  }

  tiles($('currentTiles'), game.current, game.current.length, 'tile-current');
  const target = game.current.length + 1;
  tiles(
    $('draftTiles'),
    game.draft,
    target,
    'tile-draft',
    insertedIndex(game.current, game.draft),
    'tile-new'
  );
  $('draftHint').textContent =
    game.current.length >= WIN_LENGTH
      ? 'Vine complete!'
      : `Grow ${game.current} to ${target} letters — type a word, then Enter.`;
  renderLadder(game);

  const log = $('log');
  log.innerHTML = '';
  // Two entries: the panel fits two cleanly; a third is half-clipped.
  for (const entry of game.log.slice(-2)) {
    const item = document.createElement('li');
    item.className = `log-${entry.kind}`;
    item.textContent = entry.text;
    log.appendChild(item);
  }
  $('hintLine').textContent = game.hint ? `Hint: ${game.hint}` : '';

  $('overlayTitle').classList.toggle('hidden', game.screen !== 'title');
  $('overlayPause').classList.toggle('hidden', game.screen !== 'pause');
  $('overlayOver').classList.toggle('hidden', game.screen !== 'over');
  if (game.screen === 'over') {
    $('finalScore').textContent = game.score;
    $('finalVines').textContent = game.vines;
    $('finalStreak').textContent = game.bestStreak;
    $('finalBest').textContent = game.best;
    const won = trophies(game);
    $('trophies').innerHTML = won
      .map((t) => `<span class="trophy">${t}</span>`)
      .join('');
    $('overLine').textContent =
      game.newBest && game.score > 0
        ? 'A new best score!'
        : 'The vine has withered. Grow it taller next time!';
  }
  document.body.classList.toggle('playing', game.screen === 'play');
}
