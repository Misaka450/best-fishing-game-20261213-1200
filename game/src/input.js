// input.js — keyboard + mouse state, one place. Callers read `held` each frame.
export class InputState {
  constructor() {
    this.spaceHeld = false;
    this.mouseHeld = false;
    this.pressed = new Set();   // edge-triggered keys since last frame
    this.mouseClick = false;    // edge-triggered mouse button since last frame
    this.mouseX = 0;
    this.mouseY = 0;
    this.keys = new Set();
  }

  /** True when the player is holding space or the mouse (cast charge / reel). */
  get held() {
    return this.spaceHeld || this.mouseHeld;
  }

  /** True when `key` went down this frame. */
  justPressed(key) {
    return this.pressed.has(key);
  }

  /** Forget this frame's edge triggers. */
  endFrame() {
    this.pressed.clear();
    this.mouseClick = false;
  }

  /** Convert client coordinates to canvas coordinates. */
  toCanvas(clientX, clientY, canvas) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  }
}

/** Wire keyboard and mouse listeners onto `canvas` and `window`. */
export function attachInput(input, canvas) {
  const down = (e) => {
    if (e.code === 'Space') { e.preventDefault(); if (!input.spaceHeld) input.pressed.add('Space'); input.spaceHeld = true; }
    if (e.repeat) return;
    input.keys.add(e.code);
    if (['KeyS', 'KeyL', 'KeyR', 'Digit1', 'Digit2', 'Digit3', 'ShiftLeft'].includes(e.code)) input.pressed.add(e.code);
  };
  const up = (e) => {
    if (e.code === 'Space') input.spaceHeld = false;
    input.keys.delete(e.code);
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointerdown', (e) => {
    const p = input.toCanvas(e.clientX, e.clientY, canvas);
    input.mouseX = p.x; input.mouseY = p.y;
    if (!input.mouseHeld) input.mouseClick = true;
    input.mouseHeld = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = input.toCanvas(e.clientX, e.clientY, canvas);
    input.mouseX = p.x; input.mouseY = p.y;
  });
  const release = () => { input.mouseHeld = false; };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
