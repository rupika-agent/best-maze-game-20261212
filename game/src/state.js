// The run itself: one level's maze, the lantern-bearer's smooth walk across it,
// the clock, the step count, the explored map and the score. The renderer only
// reads this state; the input only queues directions and click targets.
import {
  EMBER_POINTS, FINAL_LEVEL, LEVELS, PAR_BONUS_PER_SECOND, STEP, TILE,
  TRAP_PENALTY_SECONDS, WALK_SPEED,
} from './config.js';
import { buildMaze, isWalkable, tileAt } from './maze.js';

export const EVENT_NONE = 0;
export const EVENT_EMBER = 1;
export const EVENT_KEY = 2;
export const EVENT_DOOR = 4;
export const EVENT_TRAP = 8;
export const EVENT_EXIT = 16;
export const EVENT_BUMP = 32;

const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/** Reveal the cells around the player: the minimap fills as you go. */
function revealAround(state) {
  const { maze } = state;
  for (let dy = -2; dy <= 2; dy += 1) {
    for (let dx = -2; dx <= 2; dx += 1) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 2) continue;
      const x = state.cell.x + dx;
      const y = state.cell.y + dy;
      if (x >= 0 && y >= 0 && x < maze.cols && y < maze.rows) state.explored.add(`${x},${y}`);
    }
  }
}

function cellEvents(state) {
  let events = EVENT_NONE;
  const key = `${state.cell.x},${state.cell.y}`;
  const tile = tileAt(state.maze, state.cell.x, state.cell.y);
  if (tile === TILE.TRAP && !state.sprungTraps.has(key)) {
    state.sprungTraps.add(key);
    state.time += TRAP_PENALTY_SECONDS;
    state.levelTime += TRAP_PENALTY_SECONDS;
    state.penaltySeconds += TRAP_PENALTY_SECONDS;
    state.flash = 0.7;
    state.shake = 0.6;
    events |= EVENT_TRAP;
  }
  const emberIndex = state.embers.findIndex((e) => e.x === state.cell.x && e.y === state.cell.y);
  if (emberIndex !== -1) {
    state.embers.splice(emberIndex, 1);
    state.embersGot += 1;
    state.score += EMBER_POINTS;
    events |= EVENT_EMBER;
  }
  const keyIndex = state.keys.findIndex((k) => k.x === state.cell.x && k.y === state.cell.y);
  if (keyIndex !== -1) {
    state.keys.splice(keyIndex, 1);
    state.keysHeld += 1;
    events |= EVENT_KEY;
  }
  if (state.cell.x === state.maze.exit.x && state.cell.y === state.maze.exit.y) {
    const bonus = Math.max(0, Math.floor((LEVELS[state.level - 1].par - state.levelTime) * PAR_BONUS_PER_SECOND));
    state.score += bonus;
    state.levelBonus = bonus;
    events |= EVENT_EXIT;
  }
  return events;
}

/** A fresh run state; call `loadLevel` before stepping. */
export function createRun(random) {
  return {
    random,
    level: 1,
    maze: null,
    cell: { x: 1, y: 1 },
    // Smooth pixel position in cell units; the player eases toward `target`.
    fx: 1,
    fy: 1,
    target: null,
    queue: [],
    facing: DIRS.right,
    pending: null,
    moving: false,
    bump: 0,
    started: false,
    finished: false,
    time: 0,
    levelTime: 0,
    steps: 0,
    levelSteps: 0,
    totalSteps: 0,
    score: 0,
    levelBonus: 0,
    penaltySeconds: 0,
    keysHeld: 0,
    embersGot: 0,
    embers: [],
    keys: [],
    openedDoors: new Set(),
    sprungTraps: new Set(),
    explored: new Set(),
    flash: 0,
    shake: 0,
  };
}

export function loadLevel(state, level) {
  state.level = level;
  state.maze = buildMaze(LEVELS[level - 1], state.random);
  state.cell = { ...state.maze.start };
  state.fx = state.maze.start.x;
  state.fy = state.maze.start.y;
  state.target = null;
  state.queue = [];
  state.pending = null;
  state.facing = DIRS.right;
  state.moving = false;
  state.levelTime = 0;
  state.levelSteps = 0;
  state.levelBonus = 0;
  state.keysHeld = 0;
  state.embersGot = 0;
  state.embers = state.maze.embers.map((e) => ({ ...e }));
  state.keys = state.maze.keys.map((k) => ({ ...k }));
  state.openedDoors = new Set();
  state.sprungTraps = new Set();
  state.explored = new Set();
  state.flash = 0;
  state.shake = 0;
  revealAround(state);
}

/** Queue a click-to-move route; a keyboard direction cancels it. */
export function setRoute(state, route) {
  state.queue = route.slice();
  state.pending = null;
  state.target = state.queue.shift() ?? null;
}

/**
 * One fixed step of the run. `direction` is a DIRS key or null. Returns an
 * event bitmask; the caller plays sounds and changes screens from it.
 */
export function stepRun(state, direction) {
  if (state.finished) return EVENT_NONE;
  state.time += STEP;
  state.levelTime += STEP;
  if (state.flash > 0) state.flash = Math.max(0, state.flash - STEP * 2);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - STEP * 3);
  if (state.bump > 0) state.bump = Math.max(0, state.bump - STEP * 4);

  // A fresh keyboard direction overrides a click route; while the player is
  // mid-cell it waits as `pending` and applies on arrival, so no step snaps.
  if (direction) {
    state.facing = DIRS[direction];
    if (state.target) state.pending = direction;
    else {
      state.queue = [];
      state.pending = direction;
    }
  }

  // Pick the next cell to walk into.
  if (!state.target) {
    const want = state.pending ? DIRS[state.pending] : null;
    state.pending = null;
    if (want) {
      const next = { x: state.cell.x + want.x, y: state.cell.y + want.y };
      if (isWalkable(state.maze, next, state.openedDoors)) {
        state.target = next;
      } else if (tileAt(state.maze, next.x, next.y) === TILE.DOOR && state.keysHeld > 0) {
        state.openedDoors.add(`${next.x},${next.y}`);
        state.keysHeld -= 1;
        state.target = next;
        state.flash = 0.6;
        return EVENT_DOOR;
      } else {
        state.bump = 0.25;
        return EVENT_BUMP;
      }
    } else if (state.queue.length > 0) {
      state.target = state.queue.shift();
    }
  }

  if (!state.target) return EVENT_NONE;

  // Ease toward the target cell's centre.
  const dx = state.target.x - state.fx;
  const dy = state.target.y - state.fy;
  const dist = Math.hypot(dx, dy);
  const move = WALK_SPEED * STEP;
  if (dist <= move) {
    state.fx = state.target.x;
    state.fy = state.target.y;
    state.cell = { ...state.target };
    state.target = null;
    state.steps += 1;
    state.levelSteps += 1;
    state.totalSteps += 1;
    if (!state.started) state.started = true;
    revealAround(state);
    return cellEvents(state);
  }
  state.fx += (dx / dist) * move;
  state.fy += (dy / dist) * move;
  state.moving = true;
  return EVENT_NONE;
}

/** Whether the run has cleared the final level. */
export function isVictory(state) {
  return state.level >= FINAL_LEVEL;
}

export function levelName(level) {
  return `Level ${level} of ${FINAL_LEVEL}`;
}
