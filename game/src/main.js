// Boot and the one loop: input is read every frame, the run advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// five screens: title, play, paused, level-clear and victory.
//
// ?seed=N fixes the maze layout. ?shot=start|play|doors|win (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import {
  ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput,
} from './input.js';
import {
  createRun, EVENT_BUMP, EVENT_DOOR, EVENT_EMBER, EVENT_EXIT, EVENT_KEY,
  EVENT_TRAP, isVictory, loadLevel, setRoute, stepRun,
} from './state.js';
import { cellFromPoint, findPath } from './path.js';
import {
  createRenderer, SCREEN_LEVEL, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
  SCREEN_VICTORY,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const run = createRun(createRandom(seed));
loadLevel(run, 1);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

function runShot(name) {
  // The doors scene needs a level that has a door; level 2 is the first.
  if (name === 'doors') loadLevel(run, 2);
  const scene = stageShot(name, run);
  let painted = 0;
  function paint() {
    renderer.draw(run, scene.screen, { best: readBest(), muted: audio.isMuted() });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    run.started = false;
    run.finished = false;
    run.time = 0;
    run.steps = 0;
    run.totalSteps = 0;
    run.score = 0;
    run.penaltySeconds = 0;
    loadLevel(run, 1);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Find the green exit.');
  }

  function clearLevel() {
    screen = SCREEN_LEVEL;
    if (isVictory(run)) {
      screen = SCREEN_VICTORY;
      audio.victory();
      if (best === 0 || run.time < best) {
        best = Math.floor(run.time);
        saveBest(best);
      }
      announce(`You escaped. Total time ${run.time.toFixed(1)} seconds.`);
    } else {
      audio.exit();
      announce(`Level ${run.level} clear.`);
    }
  }

  function playEvents(events) {
    if (events & EVENT_EMBER) audio.ember();
    if (events & EVENT_KEY) audio.key();
    if (events & EVENT_DOOR) audio.door();
    if (events & EVENT_TRAP) {
      audio.trap();
      announce(`Snare! Plus ${5} seconds.`);
    }
    if (events & EVENT_BUMP) audio.bump();
    if (events & EVENT_EXIT) clearLevel();
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) {
      audio.unlock();
      startGame();
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_LEVEL) {
      loadLevel(run, run.level + 1);
      screen = SCREEN_PLAY;
      announce(`Level ${run.level}. Find the green exit.`);
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_VICTORY) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    if (screen === SCREEN_TITLE) {
      audio.unlock();
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const view = renderer.mazeView(run);
    const cell = cellFromPoint(run.maze, click.x, click.y, view.cellSize, view.originX, view.originY);
    if (!cell) return;
    if (cell.x === run.cell.x && cell.y === run.cell.y) return;
    const route = findPath(run.maze, run.cell, cell, run.openedDoors, run.keysHeld);
    if (route.length > 0) setRoute(run, route);
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    playEvents(stepRun(run, input.direction()));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(run, screen, { best, muted: audio.isMuted() });
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberlight Maze. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
