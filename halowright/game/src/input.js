// Keyboard and mouse collected each frame. Movement is digital; aim is the
// cursor in cabinet space. Shot mode can override the live devices.

export function createInput(canvas, view) {
  const keys = new Set();
  const mouse = { x: view.width * 0.5, y: view.height * 0.25, down: false, clicked: false };
  let restartTap = false;

  const mapKey = (event) => {
    const key = event.key;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') return 'left';
    if (key === 'ArrowRight' || key === 'd' || key === 'D') return 'right';
    if (key === ' ' || key === 'z' || key === 'Z' || key === 'j' || key === 'J') return 'fire';
    if (key === 'Enter') return 'start';
    if (key === 'r' || key === 'R') return 'restart';
    return null;
  };

  const toCabinet = (event) => {
    const bounds = canvas.getBoundingClientRect();
    const scale = Math.min(bounds.width / view.width, bounds.height / view.height);
    const left = bounds.left + (bounds.width - view.width * scale) / 2;
    const top = bounds.top + (bounds.height - view.height * scale) / 2;
    return {
      x: (event.clientX - left) / scale,
      y: (event.clientY - top) / scale,
    };
  };

  window.addEventListener('keydown', (event) => {
    const name = mapKey(event);
    if (!name) return;
    event.preventDefault();
    keys.add(name);
    if (name === 'restart' || name === 'start') restartTap = true;
  });
  window.addEventListener('keyup', (event) => {
    const name = mapKey(event);
    if (name) keys.delete(name);
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = toCabinet(event);
    mouse.x = point.x;
    mouse.y = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    const point = toCabinet(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.down = true;
    mouse.clicked = true;
    restartTap = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  const snapshot = () => {
    let walk = 0;
    if (keys.has('left')) walk -= 1;
    if (keys.has('right')) walk += 1;
    const fire = keys.has('fire') || mouse.clicked || mouse.down;
    const start = keys.has('start') || mouse.clicked;
    const restart = restartTap || keys.has('restart');
    const frame = {
      walk,
      fire,
      start,
      restart,
      aimX: mouse.x,
      aimY: mouse.y,
    };
    mouse.clicked = false;
    restartTap = false;
    return frame;
  };

  return { snapshot };
}
