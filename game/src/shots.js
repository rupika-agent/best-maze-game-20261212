// Screenshot scenes behind ?shot=start|play|doors|win. Each one plays the real
// rules forward from a fresh run, steered by a simple autopilot that walks the
// shortest route (key first, then door, then exit), so the frame is what a real
// game looks like and the same seed always gives the same frame.
import { EVENT_EXIT, stepRun } from './state.js';
import { findPath } from './path.js';
import { isWalkable } from './maze.js';
import { SCREEN_LEVEL, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** How many seconds of play the mid-run scene shows. */
const PLAY_SECONDS = 12;

/** The direction from the player's cell toward `next` cell. */
function directionTo(cell, next) {
  if (next.x > cell.x) return 'right';
  if (next.x < cell.x) return 'left';
  if (next.y > cell.y) return 'down';
  return 'up';
}

/**
 * Walk `run` along `route` cell by cell, stepping the real run forward, and
 * return the events seen. Stops early on the exit, or when the clock reaches
 * `untilTime` (a mid-run pose stops there instead of finishing the route).
 */
function walkRoute(run, route, untilTime = Infinity) {
  let events = 0;
  for (const step of route) {
    const startCell = { ...run.cell };
    for (let guard = 0; guard < 600; guard += 1) {
      events |= stepRun(run, directionTo(run.cell, step));
      if (events & EVENT_EXIT) return events;
      if (run.time >= untilTime) return events;
      if (run.cell.x !== startCell.x || run.cell.y !== startCell.y) break;
    }
  }
  return events;
}

/** Walk `run` toward `target`; returns the events seen. */
function walkTo(run, target, keysHeld = run.keysHeld, untilTime = Infinity, blocked = new Set()) {
  return walkRoute(run, findPath(run.maze, run.cell, target, run.openedDoors, keysHeld, blocked), untilTime);
}

/**
 * Set `run` to the named scene and return the screen to draw over it. The pose
 * is taken with transient effects (trap flash, shake) settled, so the frame
 * reads clearly; the maze, the run's numbers and the player's spot are real.
 */
export function stageShot(name, run) {
  let scene = { screen: SCREEN_TITLE };
  if (name === 'win') {
    // Clear level 1 for real, then pose on the level-clear screen.
    const key = run.keys[0];
    if (key) walkTo(run, key);
    walkTo(run, run.maze.exit);
    scene = { screen: SCREEN_LEVEL };
  } else if (name === 'doors') {
    // Pose beside the first locked door, key in hand, facing it.
    const key = run.keys[0];
    const door = run.maze.doors[0];
    if (key && door) {
      walkTo(run, key);
      const neighbour = [
        { x: door.x + 1, y: door.y },
        { x: door.x - 1, y: door.y },
        { x: door.x, y: door.y + 1 },
        { x: door.x, y: door.y - 1 },
      ].find((cell) => isWalkable(run.maze, cell, run.openedDoors));
      if (neighbour) {
        // Route with no key in hand, so the path goes around the door
        // instead of through it: the door stays locked for the pose.
        walkTo(run, neighbour, 0);
        run.facing = door.x > run.cell.x ? { x: 1, y: 0 }
          : door.x < run.cell.x ? { x: -1, y: 0 }
          : door.y > run.cell.y ? { x: 0, y: 1 } : { x: 0, y: -1 };
      }
    }
    scene = { screen: SCREEN_PLAY };
  } else if (name === 'play') {
    // Wander the real maze for a while: collect embers reachable without
    // crossing the exit, then head for the exit and stop a few cells short,
    // so the pose is mid-run: map partly filled, timer and steps running.
    const deadline = run.time + PLAY_SECONDS;
    const exitCell = `${run.maze.exit.x},${run.maze.exit.y}`;
    while (run.time < deadline) {
      let target = null;
      for (const ember of run.embers) {
        const route = findPath(run.maze, run.cell, ember, run.openedDoors, run.keysHeld, new Set([exitCell]));
        if (route.length > 0) {
          target = ember;
          break;
        }
      }
      if (!target) break;
      const before = { ...run.cell };
      walkTo(run, target, run.keysHeld, deadline, new Set([exitCell]));
      if (run.cell.x === before.x && run.cell.y === before.y) break;
    }
    if (run.time < deadline) {
      const route = findPath(run.maze, run.cell, run.maze.exit, run.openedDoors, run.keysHeld);
      walkRoute(run, route.slice(0, Math.max(0, route.length - 4)), deadline);
    }
    scene = { screen: SCREEN_PLAY };
  }
  // Start: the title screen over a fresh level-1 maze.
  run.flash = 0;
  run.shake = 0;
  return scene;
}
