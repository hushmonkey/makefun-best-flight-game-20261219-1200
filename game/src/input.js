// Input state: keyboard and mouse, polled each frame.
const KEYS = {};
const MOUSE = { x: 0, y: 0, down: false };

export function installInput(canvas) {
  window.addEventListener('keydown', (e) => { KEYS[e.code] = true; });
  window.addEventListener('keyup', (e) => { KEYS[e.code] = false; });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    MOUSE.x = (e.clientX - r.left) / r.width;
    MOUSE.y = (e.clientY - r.top) / r.height;
  });
  canvas.addEventListener('mousedown', () => { MOUSE.down = true; });
  canvas.addEventListener('mouseup', () => { MOUSE.down = false; });
  canvas.addEventListener('mouseleave', () => { MOUSE.down = false; });
  window.addEventListener('blur', () => { Object.keys(KEYS).forEach((k) => { KEYS[k] = false; }); });
}

export function key(code) { return !!KEYS[code]; }
export function mouse() { return MOUSE; }
