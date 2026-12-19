// Game entry: loop, state, wiring. Playable in desktop Chrome from game/index.html.
import { installInput, key, mouse } from './input.js';
import { newWorld, update, resetRings } from './world.js';
import { render } from './render.js';
import { hud } from './hud.js';

const canvas = document.getElementById('game');
const hudCanvas = document.getElementById('hud');
const ctx = canvas.getContext('2d');
const hctx = hudCanvas.getContext('2d');

let width = innerWidth;
let height = innerHeight;
canvas.width = width;
canvas.height = height;
hudCanvas.width = width;
hudCanvas.height = height;

window.addEventListener('resize', () => {
  width = innerWidth;
  height = innerHeight;
  canvas.width = width;
  canvas.height = height;
  hudCanvas.width = width;
  hudCanvas.height = height;
});

installInput(canvas);

const world = newWorld();
resetRings(world);

// demo mode via URL query: ?shot=start|play|end
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot === 'play') {
  // start already airborne
  world.phase = 'air';
  world.y = 300;
  world.vx = 70;
  world.vy = -2;
  world.angle = -0.15;
  world.thrust = 0.6;
  world.fuel = 850;
} else if (shot === 'end') {
  // already landed
  world.phase = 'landed';
  world.y = world.groundY - 22;
  world.vx = 0;
  world.vy = 0;
  world.angle = 0;
  world.roll = 0;
}

let last = performance.now();
let paused = false;

function frame(now) {
  const dt = Math.min((now - last) / 16.667, 3);
  last = now;

  if (!paused) update(world, { key, mouse }, dt);

  ctx.clearRect(0, 0, width, height);
  render(ctx, width, height, world);
  hctx.clearRect(0, 0, width, height);
  hud(hctx, width, height, world);

  // start hint
  if (world.phase === 'taxi' && world.t < 8) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Hold SHIFT to throttle up, arrows to pitch and roll. Reach 55 kn to take off.', width / 2, height / 2 + 120);
    ctx.textAlign = 'start';
  }
  if (world.phase === 'crashed') {
    ctx.fillStyle = 'rgba(255,60,60,0.85)';
    ctx.font = '24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CRASHED — press R to restart', width / 2, height / 2 + 40);
    ctx.textAlign = 'start';
  }
  if (world.phase === 'landed') {
    ctx.fillStyle = 'rgba(120,255,120,0.85)';
    ctx.font = '24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LANDED — press R to fly again', width / 2, height / 2 + 40);
    ctx.textAlign = 'start';
  }

  if (key('KeyR')) {
    Object.assign(world, newWorld());
    resetRings(world);
    paused = false;
  }
  if (key('Escape')) paused = !paused;

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
