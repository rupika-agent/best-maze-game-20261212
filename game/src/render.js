// Everything the player sees: the maze, the lantern-bearer, the side panel with
// the minimap that fills as you explore, the timed and counted run, and the
// title, level-clear, victory and pause screens.
import {
  MAZE_SIZE, MAZE_X, MAZE_Y, PALETTE, PANEL_WIDTH, PANEL_X, TILE,
  VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';
import { levelName } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_LEVEL = 'level';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_PAUSED = 'paused';

export function formatTime(seconds) {
  const total = Math.max(0, seconds);
  const minutes = Math.floor(total / 60);
  const secs = Math.floor(total % 60);
  const tenths = Math.floor((total * 10) % 10);
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawKey(ctx, x, y, size, color) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.12);
  ctx.beginPath();
  ctx.arc(x - size * 0.18, y, size * 0.26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + size * 0.05, y);
  ctx.lineTo(x + size * 0.45, y);
  ctx.moveTo(x + size * 0.3, y);
  ctx.lineTo(x + size * 0.3, y + size * 0.22);
  ctx.moveTo(x + size * 0.45, y);
  ctx.lineTo(x + size * 0.45, y + size * 0.22);
  ctx.stroke();
}

function drawMaze(ctx, state, now) {
  const { maze } = state;
  const cell = MAZE_SIZE / maze.cols;
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 14 : 0;
  const ox = MAZE_X + shakeX;
  const oy = MAZE_Y + shakeY;

  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, ox - 8, oy - 8, MAZE_SIZE + 16, MAZE_SIZE + 16, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const tile = maze.grid[y * maze.cols + x];
      const px = ox + x * cell;
      const py = oy + y * cell;
      if (tile === TILE.WALL) {
        ctx.fillStyle = PALETTE.wall;
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
        ctx.fillStyle = PALETTE.wallTop;
        ctx.fillRect(px, py, cell + 0.5, Math.max(2, cell * 0.16));
      } else {
        ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.floor : PALETTE.floorAlt;
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
      }
    }
  }

  // Snare traps: a cracked red tile until sprung.
  for (const trap of maze.traps) {
    const px = ox + trap.x * cell;
    const py = oy + trap.y * cell;
    const sprung = state.sprungTraps.has(`${trap.x},${trap.y}`);
    ctx.fillStyle = sprung ? '#3a2a2e' : 'rgba(239, 68, 68, 0.28)';
    ctx.fillRect(px + cell * 0.12, py + cell * 0.12, cell * 0.76, cell * 0.76);
    if (!sprung) {
      ctx.strokeStyle = PALETTE.trap;
      ctx.lineWidth = Math.max(1.5, cell * 0.06);
      ctx.beginPath();
      ctx.moveTo(px + cell * 0.3, py + cell * 0.3);
      ctx.lineTo(px + cell * 0.7, py + cell * 0.7);
      ctx.moveTo(px + cell * 0.7, py + cell * 0.3);
      ctx.lineTo(px + cell * 0.3, py + cell * 0.7);
      ctx.stroke();
    }
  }

  // Locked doors: amber slabs with a keyhole; opened ones read as floor.
  for (const door of maze.doors) {
    if (state.openedDoors.has(`${door.x},${door.y}`)) continue;
    const px = ox + door.x * cell;
    const py = oy + door.y * cell;
    ctx.fillStyle = PALETTE.door;
    roundRect(ctx, px + cell * 0.08, py + cell * 0.08, cell * 0.84, cell * 0.84, cell * 0.14);
    ctx.fill();
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(px + cell / 2, py + cell * 0.42, cell * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(px + cell * 0.46, py + cell * 0.42, cell * 0.08, cell * 0.24);
  }

  // The exit: a green gate that pulses, with its label above it.
  const exitPulse = 0.6 + 0.4 * Math.sin(now / 350);
  const ex = ox + maze.exit.x * cell;
  const ey = oy + maze.exit.y * cell;
  const glow = ctx.createRadialGradient(
    ex + cell / 2, ey + cell / 2, cell * 0.1,
    ex + cell / 2, ey + cell / 2, cell * 1.4,
  );
  glow.addColorStop(0, `rgba(74, 222, 128, ${0.55 * exitPulse})`);
  glow.addColorStop(1, 'rgba(74, 222, 128, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(ex - cell, ey - cell, cell * 3, cell * 3);
  ctx.fillStyle = PALETTE.exit;
  roundRect(ctx, ex + cell * 0.1, ey + cell * 0.1, cell * 0.8, cell * 0.8, cell * 0.16);
  ctx.fill();
  ctx.fillStyle = '#052e16';
  ctx.font = `bold ${Math.max(9, cell * 0.26)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', ex + cell / 2, ey + cell / 2);
  ctx.fillStyle = PALETTE.exitGlow;
  ctx.font = `bold ${Math.max(10, cell * 0.3)}px sans-serif`;
  ctx.fillText('EXIT', ex + cell / 2, ey - cell * 0.42);

  // Embers: warm orbs waiting to be collected.
  for (const ember of state.embers) {
    const cx = ox + (ember.x + 0.5) * cell;
    const cy = oy + (ember.y + 0.5) * cell;
    const flicker = 0.75 + 0.25 * Math.sin(now / 240 + ember.x * 1.7 + ember.y);
    const emberGlow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cell * 0.7);
    emberGlow.addColorStop(0, `rgba(251, 146, 60, ${0.7 * flicker})`);
    emberGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = emberGlow;
    ctx.fillRect(cx - cell * 0.7, cy - cell * 0.7, cell * 1.4, cell * 1.4);
    ctx.fillStyle = PALETTE.ember;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  // Keys on the floor.
  for (const key of state.keys) {
    const cx = ox + (key.x + 0.5) * cell;
    const cy = oy + (key.y + 0.5) * cell;
    const bob = Math.sin(now / 300 + key.x) * cell * 0.06;
    drawKey(ctx, cx, cy + bob, cell * 0.62, PALETTE.key);
  }

  // The click route, as a dotted guide.
  if (state.queue.length > 0 || state.target) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
    ctx.lineWidth = Math.max(2, cell * 0.08);
    ctx.setLineDash([cell * 0.18, cell * 0.18]);
    ctx.beginPath();
    ctx.moveTo(ox + (state.fx + 0.5) * cell, oy + (state.fy + 0.5) * cell);
    const route = [...(state.target ? [state.target] : []), ...state.queue];
    for (const step of route) ctx.lineTo(ox + (step.x + 0.5) * cell, oy + (step.y + 0.5) * cell);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // The lantern-bearer: warm glow, round body, a little lantern swinging.
  const px = ox + (state.fx + 0.5) * cell;
  const py = oy + (state.fy + 0.5) * cell;
  const bumpX = state.bump > 0 ? -state.facing.x * state.bump * cell * 0.3 : 0;
  const bumpY = state.bump > 0 ? -state.facing.y * state.bump * cell * 0.3 : 0;
  const lanternGlow = ctx.createRadialGradient(px, py, cell * 0.1, px, py, cell * 2.1);
  lanternGlow.addColorStop(0, 'rgba(255, 209, 102, 0.34)');
  lanternGlow.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = lanternGlow;
  ctx.fillRect(px - cell * 2.1, py - cell * 2.1, cell * 4.2, cell * 4.2);
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(px + bumpX, py + bumpY, cell * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.playerRing;
  ctx.lineWidth = Math.max(2, cell * 0.07);
  ctx.stroke();
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.arc(px + bumpX + state.facing.x * cell * 0.12, py + bumpY + state.facing.y * cell * 0.12, cell * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // A red flash when a trap springs.
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(239, 68, 68, ${state.flash * 0.22})`;
    ctx.fillRect(ox - 8, oy - 8, MAZE_SIZE + 16, MAZE_SIZE + 16);
  }
  ctx.restore();
  return { originX: ox, originY: oy, cellSize: cell };
}

function drawMinimap(ctx, state) {
  const { maze } = state;
  const size = 272;
  const x0 = PANEL_X + (PANEL_WIDTH - size) / 2;
  const y0 = 118;
  const cell = size / maze.cols;
  ctx.fillStyle = PALETTE.unexplored;
  roundRect(ctx, x0 - 6, y0 - 6, size + 12, size + 12, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      if (!state.explored.has(`${x},${y}`)) continue;
      const tile = maze.grid[y * maze.cols + x];
      ctx.fillStyle = tile === TILE.WALL ? PALETTE.wall : PALETTE.explored;
      ctx.fillRect(x0 + x * cell, y0 + y * cell, cell + 0.5, cell + 0.5);
    }
  }
  // The exit shows on the map only once the player has seen it.
  if (state.explored.has(`${maze.exit.x},${maze.exit.y}`)) {
    ctx.fillStyle = PALETTE.exit;
    ctx.fillRect(x0 + maze.exit.x * cell, y0 + maze.exit.y * cell, cell + 0.5, cell + 0.5);
  }
  for (const door of maze.doors) {
    if (!state.explored.has(`${door.x},${door.y}`) || state.openedDoors.has(`${door.x},${door.y}`)) continue;
    ctx.fillStyle = PALETTE.door;
    ctx.fillRect(x0 + door.x * cell, y0 + door.y * cell, cell + 0.5, cell + 0.5);
  }
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(x0 + (state.fx + 0.5) * cell, y0 + (state.fy + 0.5) * cell, Math.max(3, cell * 0.55), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.playerRing;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  return y0 + size + 6;
}

function drawPanel(ctx, state, info, minimapBottom) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('EMBERLIGHT MAZE', PANEL_X + 16, 44);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '15px sans-serif';
  ctx.fillText('Find the green EXIT. The map fills as you explore.', PANEL_X + 16, 68);

  ctx.fillStyle = PALETTE.dimText;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('MAP — EXPLORED SO FAR', PANEL_X + 16, 104);

  let y = minimapBottom + 26;
  const stat = (label, value, x) => {
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(label, x, y);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(value, x, y + 36);
  };
  stat('TIME', formatTime(state.time), PANEL_X + 16);
  stat('STEPS', String(state.steps), PANEL_X + 216);
  y += 62;
  const stat2 = (label, value, x) => {
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(label, x, y);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(value, x, y + 28);
  };
  stat2('LEVEL', levelName(state.level), PANEL_X + 16);
  stat2('SCORE', String(state.score), PANEL_X + 216);
  y += 52;
  stat2('KEYS', String(state.keysHeld), PANEL_X + 16);
  stat2('EMBERS', `${state.embersGot} / ${state.embersGot + state.embers.length}`, PANEL_X + 216);
  y += 48;
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '14px sans-serif';
  ctx.fillText(`Best total time: ${info.best ? formatTime(info.best) : '—'}`, PANEL_X + 16, y);
  if (state.penaltySeconds > 0) {
    ctx.fillStyle = PALETTE.danger;
    ctx.fillText(`Trap penalties: +${state.penaltySeconds}s`, PANEL_X + 216, y);
  }
  y += 30;
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(PANEL_X + 16, y, PANEL_WIDTH - 32, 1);
  y += 26;
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = '14px sans-serif';
  const lines = [
    'Move: WASD / arrow keys — or click a cell to walk there',
    'Keys open amber doors · Embers are +100 · Snares cost +5s',
    'P pause · M mute · R restart · Enter start',
  ];
  for (const line of lines) {
    ctx.fillText(line, PANEL_X + 16, y);
    y += 22;
  }
  if (info.muted) {
    ctx.fillStyle = PALETTE.danger;
    ctx.fillText('Muted (M to unmute)', PANEL_X + 16, y);
  }
}

function drawOverlay(ctx, title, lines, hint) {
  ctx.fillStyle = 'rgba(10, 12, 22, 0.78)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(title, VIEW_WIDTH / 2, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '24px sans-serif';
  let y = 360;
  for (const line of lines) {
    ctx.fillText(line, VIEW_WIDTH / 2, y);
    y += 38;
  }
  if (hint) {
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '18px sans-serif';
    ctx.fillText(hint, VIEW_WIDTH / 2, y + 30);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  return {
    draw(state, screen, info) {
      const now = performance.now();
      ctx.fillStyle = PALETTE.background;
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      const mazeView = drawMaze(ctx, state, now);
      const minimapBottom = drawMinimap(ctx, state);
      drawPanel(ctx, state, info, minimapBottom);

      if (screen === SCREEN_TITLE) {
        drawOverlay(ctx, 'EMBERLIGHT MAZE', [
          'A lantern, a maze, and one green door out.',
          'Keys open amber doors. Embers are worth points.',
          'Snares cost you five seconds. Wrong turns cost more.',
        ], 'Press Enter or click the maze to begin');
      } else if (screen === SCREEN_PAUSED) {
        drawOverlay(ctx, 'PAUSED', [`${levelName(state.level)} — ${formatTime(state.time)} · ${state.steps} steps`], 'Press P or Enter to keep going');
      } else if (screen === SCREEN_LEVEL) {
        const next = state.level + 1;
        drawOverlay(ctx, `LEVEL ${state.level} CLEAR`, [
          `Time ${formatTime(state.levelTime)} · ${state.levelSteps} steps`,
          `Time bonus +${state.levelBonus} · Score ${state.score}`,
          next <= 5 ? `Next: Level ${next} — a bigger maze, more doors, more snares.` : '',
        ].filter(Boolean), 'Press Enter for the next maze');
      } else if (screen === SCREEN_VICTORY) {
        drawOverlay(ctx, 'YOU ESCAPED', [
          `All five mazes cleared in ${formatTime(state.time)}.`,
          `${state.totalSteps} steps · ${state.score} points · ${state.penaltySeconds}s lost to snares.`,
          'The lantern never went out.',
        ], 'Press Enter or R to run it again');
      }
      ctx.textAlign = 'left';
    },
    mazeView(state) {
      const { maze } = state;
      const cell = MAZE_SIZE / maze.cols;
      return { originX: MAZE_X, originY: MAZE_Y, cellSize: cell };
    },
  };
}
