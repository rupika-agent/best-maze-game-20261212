// Keyboard and mouse: arrow keys / WASD to walk, click a cell to walk there,
// Enter or click to confirm, P to pause, M to mute, R to restart the run.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;

const KEY_DIRECTION = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let actions = 0;
  let click = null;

  function onKeyDown(event) {
    if (event.repeat) {
      if (KEY_DIRECTION[event.code]) event.preventDefault();
      return;
    }
    if (KEY_DIRECTION[event.code]) {
      held.add(KEY_DIRECTION[event.code]);
      pressed.add(KEY_DIRECTION[event.code]);
      event.preventDefault();
    } else if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyM') {
      actions |= ACTION_MUTE;
    } else if (event.code === 'KeyR') {
      actions |= ACTION_RESTART;
    }
  }

  function onKeyUp(event) {
    held.delete(KEY_DIRECTION[event.code]);
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    click = {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** The direction held right now, preferring the most recent press. */
    direction() {
      const order = ['up', 'down', 'left', 'right'];
      let best = null;
      for (const dir of order) if (pressed.has(dir)) best = dir;
      if (best) return best;
      for (const dir of order) if (held.has(dir)) return dir;
      return null;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      pressed.clear();
      return taken;
    },
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
