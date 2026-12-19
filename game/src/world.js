// Aircraft physics, terrain, missions and game state.
// Side-scrolling flight: the aircraft stays near the centre, the world moves beneath it.

const G = 0.28;        // gravity
const LIFT_PER_SPEED = 0.014; // lift coefficient
const DRAG = 0.997;    // air resistance per frame
const ROLL_RATE = 0.012;
const PITCH_RATE = 0.010;
const THRUST_MAX = 0.35;
const THRUST_IDLE = 0.02;
const FUEL_BURN = 0.012;
const DAMAGE_RATE = 0.04;

export const WORLD_W = 4000;
export const WORLD_H = 900;

export function newWorld() {
  return {
    t: 0,                // simulation time (seconds)
    score: 0,
    phase: 'taxi',       // taxi | takeoff | air | landed | crashed
    // aircraft state
    x: 180, y: 340,      // world position
    vx: 0, vy: 0,        // velocity
    angle: 0,            // radians, 0 = level flight
    roll: 0,             // radians, bank angle
    thrust: THRUST_IDLE,
    fuel: 1000,
    damage: 0,
    // terrain
    groundY: 520,        // runway level
    // camera follows aircraft x
    camX: 0,
    // missions
    rings: [],
    ringsPassed: 0,
    runwayX: 60,
    runwayW: 260,
    // controls target
    wantPitch: 0,        // -1..1
    wantRoll: 0,         // -1..1
    wantThrust: 0,       // -1..1
  };
}

const TERRAIN_SEG = 60;
function groundHeight(wx) {
  let h = 0;
  for (let o = 0; o < 4; o++) {
    const f = Math.pow(2, o);
    const a = 14 / f;
    h += a * Math.sin(wx * 0.0035 * f + o * 1.7) * Math.cos(wx * 0.0011 * f);
  }
  return 560 + h;
}

function ringNear(wx) {
  const r = Math.floor(wx / TERRAIN_SEG);
  return r * TERRAIN_SEG + TERRAIN_SEG / 2;
}

export function update(world, input, dt) {
  const k = input;
  world.t += dt;

  // control targets
  world.wantPitch = (k.key('ArrowUp') || k.key('KeyW') ? -1 : 0) + (k.key('ArrowDown') || k.key('KeyS') ? 1 : 0);
  world.wantRoll = (k.key('ArrowLeft') || k.key('KeyA') ? -1 : 0) + (k.key('ArrowRight') || k.key('KeyD') ? 1 : 0);
  if (k.key('KeyW') && k.key('KeyS')) world.wantPitch = 0;
  if (k.key('KeyA') && k.key('KeyD')) world.wantRoll = 0;
  world.wantThrust = (k.key('ShiftLeft') || k.key('ShiftRight') ? 1 : 0) + (k.key('KeyB') ? -1 : 0);

  // phase gate: on runway until speed enough
  if (world.phase === 'taxi') {
    world.vx *= 0.98; // ground friction
    const acc = (world.thrust - 0.06) * 0.15;
    world.vx += acc;
    if (world.vx < 0) world.vx = 0;
    world.y = world.groundY - 22;
    world.angle = 0;
    world.roll = 0;
    if (world.vx > 55) world.phase = 'takeoff';
  } else if (world.phase === 'landed') {
    world.vx *= 0.96;
    world.y = world.groundY - 22;
    world.angle = 0;
    world.roll = 0;
  } else if (world.phase === 'crashed') {
    world.vx *= 0.99;
    world.angle += 0.02;
    world.y += 1.2 * dt * 60;
    if (world.y > WORLD_H) world.y = WORLD_H;
  } else {
    // air physics
    // thrust
    const tStep = 0.018;
    if (world.wantThrust > 0) world.thrust = Math.min(1, world.thrust + tStep);
    else if (world.wantThrust < 0) world.thrust = Math.max(0, world.thrust - tStep);
    const thrust = THRUST_IDLE + world.thrust * (THRUST_MAX - THRUST_IDLE);

    // pitch/roll smoothing
    world.angle += (world.wantPitch * PITCH_RATE - world.angle) * 0.12;
    world.roll += (world.wantRoll * ROLL_RATE - world.roll) * 0.10;

    // lift: depends on speed and angle of attack
    const speed = Math.hypot(world.vx, world.vy);
    const aoa = world.angle;
    const lift = speed * speed * LIFT_PER_SPEED * Math.cos(aoa) * Math.cos(world.roll);
    const side = speed * speed * LIFT_PER_SPEED * Math.sin(world.roll) * 0.5;

    // forces
    const gx = G * Math.sin(world.angle);
    const gy = G * Math.cos(world.angle);
    world.vx += thrust * Math.cos(world.angle) - gx - side * Math.sin(world.roll);
    world.vy += thrust * Math.sin(world.angle) + gy - lift + side * Math.cos(world.roll);
    world.vx *= DRAG;
    world.vy *= DRAG;

    // fuel
    world.fuel -= FUEL_BURN * (1 + world.thrust);
    if (world.fuel < 0) world.fuel = 0;

    // integrate
    world.x += world.vx;
    world.y += world.vy;
    world.camX = world.x - 300;

    // terrain collision
    const gyh = groundHeight(world.x);
    if (world.y + 22 > gyh) {
      world.y = gyh - 22;
      if (Math.abs(world.vx) > 40 || Math.abs(world.vy) > 12 || Math.abs(world.angle) > 0.5) {
        world.phase = 'crashed';
        world.damage = Math.min(1000, world.damage + 400);
      } else {
        world.phase = 'landed';
      }
    }

    // rings
    for (let i = world.rings.length - 1; i >= 0; i--) {
      const r = world.rings[i];
      if (r.passed) continue;
      const dx = world.x - (world.camX + r.x);
      const dy = world.y - r.y;
      if (Math.abs(dx) < 26 && Math.abs(dy) < r.h / 2 + 14) {
        r.passed = true;
        world.ringsPassed++;
        world.score += 50;
      }
      if (world.x - world.camX > r.x + 200) r.passed = true;
    }
    while (world.rings.length > 0 && world.rings[0].x < world.camX - 300) world.rings.shift();
    while (world.rings.length < 6) {
      const last = world.rings.length === 0 ? world.camX + 500 : world.rings[world.rings.length - 1].x;
      const rx = last + TERRAIN_SEG * 3;
      const ry = 260 + Math.sin(rx * 0.002) * 90;
      world.rings.push({ x: rx, y: ry, h: 70, w: 40, passed: false });
    }

    // score
    world.score += dt * 0.6;
    if (world.fuel <= 0 && world.phase !== 'crashed') {
      world.phase = 'crashed';
      world.damage = Math.min(1000, world.damage + 200);
    }
  }
}

export function resetRings(world) {
  world.rings = [];
  world.ringsPassed = 0;
  for (let i = 0; i < 5; i++) {
    const rx = 500 + i * TERRAIN_SEG * 3;
    const ry = 280 + Math.sin(rx * 0.002) * 70;
    world.rings.push({ x: rx, y: ry, h: 70, w: 40, passed: false });
  }
}
