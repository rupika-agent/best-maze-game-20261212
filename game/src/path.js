// Breadth-first pathfinding over the maze grid. Click-to-move walks the route
// it returns, and the screenshot autopilot steers with it. Doors count as open
// here: the caller decides whether the player may actually pass one.
import { TILE } from './config.js';
import { isWalkable, tileAt } from './maze.js';

/**
 * The shortest walkable route from `from` to `to` as a list of cells, not
 * counting `from` itself; an empty list when no route exists. A locked door
 * counts as walkable while the player holds a key: stepping into it unlocks
 * it, so a route through it is real.
 */
export function findPath(maze, from, to, openedDoors, keysHeld = 0, blocked = new Set()) {
  if (from.x === to.x && from.y === to.y) return [];
  const prev = new Map([[`${from.x},${from.y}`, null]]);
  const queue = [from];
  while (queue.length > 0) {
    const cell = queue.shift();
    if (cell.x === to.x && cell.y === to.y) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = { x: cell.x + dx, y: cell.y + dy };
      const key = `${next.x},${next.y}`;
      if (prev.has(key) || blocked.has(key)) continue;
      const passable = isWalkable(maze, next, openedDoors)
        || (tileAt(maze, next.x, next.y) === TILE.DOOR && keysHeld > 0);
      if (!passable) continue;
      prev.set(key, cell);
      queue.push(next);
    }
  }
  const endKey = `${to.x},${to.y}`;
  if (!prev.has(endKey)) return [];
  const path = [];
  let cell = to;
  while (cell !== null && !(cell.x === from.x && cell.y === from.y)) {
    path.unshift(cell);
    cell = prev.get(`${cell.x},${cell.y}`);
  }
  return path;
}

/** The nearest walkable cell to a pixel point, for click-to-move. */
export function cellFromPoint(maze, px, py, cellSize, originX, originY) {
  const x = Math.floor((px - originX) / cellSize);
  const y = Math.floor((py - originY) / cellSize);
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return null;
  if (maze.grid[y * maze.cols + x] === TILE.WALL) return null;
  return { x, y };
}
