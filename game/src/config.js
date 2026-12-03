// Word Vine: every tuning number and colour in one place.
// The game is a fixed 1280x720 logical area; the page scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** A vine is grown from 3 letters to this many to complete it. */
export const WIN_LENGTH = 7;

/** Starting seconds on the clock; grows add time, hints and prunes cost points. */
export const START_SECONDS = 90;
export const TIME_PER_GROW = 4;
export const TIME_PER_VINE = 10;
export const POINTS_PER_LETTER = 10;
export const VINE_BONUS = 100;
export const HINT_COST = 15;
export const PRUNE_COST = 10;
export const WRONG_TIME_COST = 3;
export const STREAK_STEP = 5;

/** Every STREAK_BONUS_EVERY grows in a row pays a bonus. */
export const STREAK_BONUS_EVERY = 5;
export const STREAK_BONUS_POINTS = 25;

/** How many wrong-word messages are kept in the feedback log. */
export const LOG_MAX = 3;

export const PALETTE = {
  backdrop: '#1d3a24',
  leaf: '#2e7d46',
  leafDeep: '#256b3a',
  vine: '#7bc96f',
  cream: '#fdf6e3',
  panel: '#fffaf0',
  ink: '#22301f',
  muted: '#6b7a68',
  gold: '#d9a441',
  goldDeep: '#b97f24',
  red: '#c0392b',
  tile: '#f4ecd8',
  tileEdge: '#d9c49a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-vine.best';
