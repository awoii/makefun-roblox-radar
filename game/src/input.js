// Starlight Surveyor — keyboard and mouse: thrust keys, click-to-fly, and
// click-to-select. All input funnels into one small state object.

/** Fresh input state: which thrust keys are held, and the last click. */
export function createInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    brake: false,
    click: null, // {x, y} in screen px, consumed by the main loop
  };
}

const KEYMAP = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'brake',
};

/**
 * Wire the page's keyboard and mouse. `onAction` gets 'scan' | 'pause' |
 * 'mute' | 'launch' | 'again' for the single-press keys; clicks arrive in
 * `input.click` for the main loop to read.
 */
export function bindInput(input, canvas, onAction) {
  window.addEventListener('keydown', (e) => {
    const field = KEYMAP[e.code];
    if (field) {
      input[field] = true;
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyE') onAction('scan');
    if (e.code === 'KeyP') onAction('pause');
    if (e.code === 'KeyM') onAction('mute');
    if (e.code === 'Enter') onAction('launch');
    if (e.code === 'Escape') onAction('escape');
  });
  window.addEventListener('keyup', (e) => {
    const field = KEYMAP[e.code];
    if (field) input[field] = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.brake = false;
  });
  canvas.addEventListener('pointerdown', (e) => {
    input.click = { x: e.clientX, y: e.clientY };
  });
  // Keep arrow keys and space from scrolling the page.
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
}

/** Translate a screen click into world coordinates through the camera. */
export function screenToWorld(click, cam) {
  return { x: click.x + cam.x, y: click.y + cam.y };
}
