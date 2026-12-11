// Maze generation and layout: a perfect maze (recursive backtracker) plus the
// things that make a run interesting — a marked exit, locked doors with keys
// hidden on the near side, collectible embers, and one-shot snare traps.
// Every door sits on the solution path and every key sits where the player can
// reach it without passing a door, so a level is always solvable.
import { TILE } from './config.js';

function index(maze, x, y) {
  return y * maze.cols + x;
}

function inBounds(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

/** The four neighbours two cells away, with the wall cell between them. */
function farNeighbours(maze, cx, cy) {
  const out = [];
  if (cx > 0) out.push([cx - 1, cy, cx * 2, cy * 2 + 1]);
  if (cx < maze.cellsX - 1) out.push([cx + 1, cy, cx * 2 + 2, cy * 2 + 1]);
  if (cy > 0) out.push([cx, cy - 1, cx * 2 + 1, cy * 2]);
  if (cy < maze.cellsY - 1) out.push([cx, cy + 1, cx * 2 + 1, cy * 2 + 2]);
  return out;
}

/** Breadth-first walk from `from`, treating `blocked` cells as walls. */
function reachableCells(maze, from, blocked) {
  const seen = new Set([`${from.x},${from.y}`]);
  const queue = [from];
  while (queue.length > 0) {
    const cell = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cell.x + dx;
      const ny = cell.y + dy;
      if (!inBounds(maze, nx, ny)) continue;
      const key = `${nx},${ny}`;
      if (seen.has(key) || blocked.has(key)) continue;
      if (maze.grid[index(maze, nx, ny)] === TILE.WALL) continue;
      seen.add(key);
      queue.push({ x: nx, y: ny });
    }
  }
  return seen;
}

/** The shortest route from `from` to `to`, as a list of cells, doors as open. */
export function shortestPath(maze, from, to) {
  const prev = new Map([[`${from.x},${from.y}`, null]]);
  const queue = [from];
  while (queue.length > 0) {
    const cell = queue.shift();
    if (cell.x === to.x && cell.y === to.y) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cell.x + dx;
      const ny = cell.y + dy;
      if (!inBounds(maze, nx, ny)) continue;
      const key = `${nx},${ny}`;
      if (prev.has(key)) continue;
      if (maze.grid[index(maze, nx, ny)] === TILE.WALL) continue;
      prev.set(key, cell);
      queue.push({ x: nx, y: ny });
    }
  }
  const endKey = `${to.x},${to.y}`;
  if (!prev.has(endKey)) return [];
  const path = [];
  let cell = to;
  while (cell !== null) {
    path.unshift(cell);
    cell = prev.get(`${cell.x},${cell.y}`);
  }
  return path;
}

function carveMaze(maze, random) {
  const visited = new Set(['0,0']);
  const stack = [[0, 0]];
  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const options = random.shuffle(farNeighbours(maze, cx, cy).filter(([nx, ny]) => !visited.has(`${nx},${ny}`)));
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const [nx, ny, wx, wy] = options[0];
    visited.add(`${nx},${ny}`);
    maze.grid[index(maze, wx, wy)] = TILE.FLOOR;
    maze.grid[index(maze, nx * 2 + 1, ny * 2 + 1)] = TILE.FLOOR;
    stack.push([nx, ny]);
  }
}

/**
 * Build one level's maze: `level` is one entry of LEVELS. Returns the grid and
 * the placed start, exit, doors, keys, embers and traps.
 */
export function buildMaze(level, random) {
  const cols = level.cols;
  const rows = level.rows;
  const maze = {
    cols,
    rows,
    cellsX: (cols - 1) / 2,
    cellsY: (rows - 1) / 2,
    grid: new Uint8Array(cols * rows).fill(TILE.WALL),
    start: { x: 1, y: 1 },
    exit: { x: cols - 2, y: rows - 2 },
    doors: [],
    keys: [],
    embers: [],
    traps: [],
  };
  maze.grid[index(maze, 1, 1)] = TILE.FLOOR;
  carveMaze(maze, random);

  const solution = shortestPath(maze, maze.start, maze.exit);
  const taken = new Set([`${maze.start.x},${maze.start.y}`, `${maze.exit.x},${maze.exit.y}`]);

  // Doors on the solution path, spaced out and never next to the start or exit.
  const doorSpots = solution.filter((_, i) => i >= 4 && i <= solution.length - 5 && i % 2 === 0);
  const doorCells = random.shuffle(doorSpots).slice(0, level.doors);
  for (const cell of doorCells) {
    maze.grid[index(maze, cell.x, cell.y)] = TILE.DOOR;
    maze.doors.push({ x: cell.x, y: cell.y });
    taken.add(`${cell.x},${cell.y}`);
  }
  const doorSet = new Set(maze.doors.map((d) => `${d.x},${d.y}`));

  // Each key where the player can reach it before any door.
  const nearSide = reachableCells(maze, maze.start, doorSet);
  const keySpots = [...nearSide]
    .map((key) => key.split(',').map(Number))
    .filter(([x, y]) => !taken.has(`${x},${y}`) && maze.grid[index(maze, x, y)] === TILE.FLOOR);
  for (let i = 0; i < maze.doors.length && keySpots.length > 0; i += 1) {
    const pick = keySpots.splice(random.int(0, keySpots.length), 1)[0];
    maze.keys.push({ x: pick[0], y: pick[1] });
    taken.add(`${pick[0]},${pick[1]}`);
  }

  // Embers and traps on open floor, never on a taken cell.
  const floorSpots = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (maze.grid[index(maze, x, y)] === TILE.FLOOR && !taken.has(`${x},${y}`)) floorSpots.push({ x, y });
    }
  }
  const shuffled = random.shuffle(floorSpots);
  for (const cell of shuffled.slice(0, level.embers)) {
    maze.embers.push({ x: cell.x, y: cell.y });
    taken.add(`${cell.x},${cell.y}`);
  }
  for (const cell of shuffled.slice(level.embers, level.embers + level.traps)) {
    maze.traps.push({ x: cell.x, y: cell.y });
    maze.grid[index(maze, cell.x, cell.y)] = TILE.TRAP;
    taken.add(`${cell.x},${cell.y}`);
  }
  return maze;
}

export function tileAt(maze, x, y) {
  if (!inBounds(maze, x, y)) return TILE.WALL;
  return maze.grid[index(maze, x, y)];
}

/** Whether the player may stand on `cell` right now (doors need an opened state). */
export function isWalkable(maze, cell, openedDoors) {
  const tile = tileAt(maze, cell.x, cell.y);
  if (tile === TILE.WALL) return false;
  if (tile === TILE.DOOR && !openedDoors.has(`${cell.x},${cell.y}`)) return false;
  return true;
}
