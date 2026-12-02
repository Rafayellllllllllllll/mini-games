// Keyboard and mouse for walking, gathering, swinging the lantern, crafting and placing.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CRAFT = 4;
export const ACTION_USE = 8;
export const ACTION_SWING = 16;
export const ACTION_GATHER = 32;
export const ACTION_LANTERN = 64;
export const ACTION_CANCEL = 128;

const KEY_ACTIONS = {
  ' ': ACTION_CONFIRM | ACTION_SWING,
  enter: ACTION_CONFIRM,
  escape: ACTION_PAUSE | ACTION_CANCEL,
  p: ACTION_PAUSE,
  c: ACTION_CRAFT,
  f: ACTION_USE,
  e: ACTION_GATHER,
  l: ACTION_LANTERN,
  tab: ACTION_CRAFT,
};

export function createInput(canvas, toWorld) {
  const keys = new Set();
  const mouse = {
    x: 0,
    y: 0,
    wx: 0,
    wy: 0,
    down: false,
    clicked: false,
    rightClicked: false,
    inside: false,
  };
  let actions = 0;
  let slot = -1;

  function codeOf(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key.toLowerCase();
  }

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
    mouse.inside = mouse.x >= 0 && mouse.y >= 0 && mouse.x <= rect.width && mouse.y <= rect.height;
    const world = toWorld(mouse.x, mouse.y, rect.width, rect.height);
    mouse.wx = world.x;
    mouse.wy = world.y;
  }

  function onKeyDown(event) {
    const key = codeOf(event);
    if (key === 'tab') event.preventDefault();
    keys.add(key);
    const mapped = KEY_ACTIONS[key];
    if (mapped) {
      actions |= mapped;
      event.preventDefault();
    }
    if (key >= '1' && key <= '8') slot = Number(key) - 1;
  }

  function onKeyUp(event) {
    keys.delete(codeOf(event));
  }

  function onMouseMove(event) {
    point(event);
  }

  function onMouseDown(event) {
    point(event);
    if (event.button === 0) {
      mouse.down = true;
      mouse.clicked = true;
    } else if (event.button === 2) {
      mouse.rightClicked = true;
      actions |= ACTION_SWING;
    }
  }

  function onMouseUp(event) {
    if (event.button === 0) mouse.down = false;
  }

  function onContext(event) {
    event.preventDefault();
  }

  function onBlur() {
    keys.clear();
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', onContext);

  return {
    mouse,
    takeActions() {
      const taken = actions;
      const takenSlot = slot;
      const clicked = mouse.clicked;
      const rightClicked = mouse.rightClicked;
      actions = 0;
      slot = -1;
      mouse.clicked = false;
      mouse.rightClicked = false;
      return { flags: taken, slot: takenSlot, clicked, rightClicked };
    },
    axis() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      const len = Math.hypot(x, y);
      if (len > 0) {
        x /= len;
        y /= len;
      }
      return { x, y };
    },
    held(key) {
      return keys.has(key);
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('contextmenu', onContext);
    },
  };
}
