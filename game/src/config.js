// Emberlight Maze: every number the rest of the game shares, in one place.
// The maze is a grid of odd-sized cells; walls are the even rows and columns
// between them. Levels grow the grid and add more locked doors and traps.
export const STEP = 1 / 60;
export const BEST_KEY = 'emberlight-maze-best-v1';

// The canvas is drawn at this fixed size and scaled by CSS to fit the window.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

// The maze view sits left; the side panel (minimap, run stats, legend) sits right.
export const MAZE_X = 24;
export const MAZE_Y = 24;
export const MAZE_SIZE = 752;
export const PANEL_X = 800;
export const PANEL_WIDTH = 456;

/** One level's shape: grid size, doors, traps, embers and the par time in seconds. */
export const LEVELS = [
  { cols: 11, rows: 11, doors: 0, traps: 2, embers: 6, par: 45 },
  { cols: 15, rows: 15, doors: 1, traps: 4, embers: 9, par: 75 },
  { cols: 19, rows: 19, doors: 1, traps: 6, embers: 12, par: 110 },
  { cols: 23, rows: 23, doors: 2, traps: 8, embers: 15, par: 150 },
  { cols: 27, rows: 27, doors: 2, traps: 10, embers: 18, par: 195 },
];
export const FINAL_LEVEL = LEVELS.length;

/** Tiles inside a maze grid. */
export const TILE = {
  WALL: 0,
  FLOOR: 1,
  DOOR: 2,
  TRAP: 3,
};

/** How fast the lantern-bearer crosses one cell, in cells per second. */
export const WALK_SPEED = 7.5;
/** A sprung trap adds this many seconds to the run clock. */
export const TRAP_PENALTY_SECONDS = 5;
/** Points for one ember, and the bonus per second under par at the exit. */
export const EMBER_POINTS = 100;
export const PAR_BONUS_PER_SECOND = 10;

export const PALETTE = {
  background: '#0d0f1a',
  panel: '#141728',
  panelEdge: '#2a2f4a',
  floor: '#232742',
  floorAlt: '#1e2138',
  wall: '#3d4a7a',
  wallTop: '#5a6aa8',
  wallEdge: '#141728',
  explored: '#2c3157',
  unexplored: '#0a0c16',
  player: '#ffd166',
  playerRing: '#fff3c4',
  exit: '#4ade80',
  exitGlow: '#86efac',
  door: '#f59e0b',
  key: '#fbbf24',
  ember: '#fb923c',
  trap: '#ef4444',
  text: '#e8eaf6',
  dimText: '#9aa3c7',
  accent: '#ffd166',
  danger: '#f87171',
  good: '#4ade80',
};
