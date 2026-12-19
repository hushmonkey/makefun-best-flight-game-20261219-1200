// Canvas 2D rendering: sky, terrain, aircraft, rings, runway.

const SKY_TOP = '#0b1220';
const SKY_HORIZON = '#4a7ea5';
const GROUND = '#2d4a22';
const RUNWAY = '#7a7a7a';
const RUNWAY_EDGE = '#ffffff';
const AIRCRAFT = '#e8e8e8';
const AIRCRAFT_DARK = '#9aa5b1';

export function render(ctx, w, h, world, shots) {
  const cx = w / 2 - 24;   // aircraft centre x
  const cy = h / 2 - 10;   // aircraft centre y
  const cam = world.camX;

  // ---- sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  skyGrad.addColorStop(0, SKY_TOP);
  skyGrad.addColorStop(1, SKY_HORIZON);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h * 0.62);

  // ---- sun
  ctx.fillStyle = 'rgba(255, 220, 150, 0.35)';
  ctx.beginPath();
  ctx.arc(w * 0.82, h * 0.16, 46, 0, Math.PI * 2);
  ctx.fill();

  // ---- horizon line
  const horizonY = h * 0.62;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(w, horizonY);
  ctx.stroke();

  // ---- terrain (scrolling ground below horizon)
  ctx.fillStyle = GROUND;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // ground texture detail
  ctx.strokeStyle = 'rgba(40, 70, 30, 0.5)';
  ctx.lineWidth = 1;
  for (let gx = Math.floor(cam / 40) * 40 - 40; gx < cam + w; gx += 40) {
    const sx = gx - cam;
    const top = horizonY + (Math.sin(gx * 0.02) * 6);
    ctx.beginPath();
    ctx.moveTo(sx, horizonY);
    ctx.lineTo(sx + 40, horizonY + (Math.sin((gx + 40) * 0.02) * 6));
    ctx.stroke();
  }

  // ---- runway at start
  const rwX = world.runwayX - cam;
  const rwW = world.runwayW;
  const rwY = horizonY - 4;
  ctx.fillStyle = RUNWAY;
  ctx.fillRect(rwX, rwY, rwW, 14);
  ctx.strokeStyle = RUNWAY_EDGE;
  ctx.lineWidth = 3;
  ctx.strokeRect(rwX, rwY, rwW, 14);
  // runway markings
  ctx.fillStyle = '#ffffff';
  for (let m = rwX + 12; m < rwX + rwW; m += 34) {
    ctx.fillRect(m, rwY + 2, 16, 6);
  }

  // ---- flight rings
  ctx.strokeStyle = '#00ff88';
  ctx.lineWidth = 4;
  ctx.setLineDash([6, 6]);
  for (const r of world.rings) {
    const rx = r.x - cam;
    const ry = horizonY - r.y + (h / 2 - 200);
    if (rx + r.w > -40 && rx < w + 40) {
      ctx.beginPath();
      ctx.ellipse(rx, ry, r.w / 2, r.h / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (!r.passed) {
        ctx.fillStyle = '#00ff88';
        ctx.font = '11px monospace';
        ctx.fillText('R', rx - 4, ry + 4);
      }
    }
  }
  ctx.setLineDash([]);

  // ---- aircraft
  drawAircraft(ctx, cx, cy, world);

  // ---- contact with ground hint
  if (world.phase === 'taxi' || world.phase === 'landed') {
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(0, horizonY - 4, w, 4);
  }
}

function drawAircraft(ctx, cx, cy, world) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(world.angle);
  ctx.rotate(world.roll * 0.5);

  const f = 24;  // fuselage length
  const w = 10;  // fuselage width
  const wp = 52; // wingspan
  const wt = 8;  // wing thickness
  const tl = 16; // tail length
  const tw = 10; // tail width

  // fuselage
  ctx.fillStyle = AIRCRAFT;
  ctx.beginPath();
  ctx.moveTo(f / 2, 0);
  ctx.lineTo(-f / 2, -w / 2);
  ctx.lineTo(-f / 2 + 6, -w / 2);
  ctx.lineTo(-f / 2 + 6, w / 2);
  ctx.lineTo(-f / 2, w / 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = AIRCRAFT_DARK;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // cockpit
  ctx.fillStyle = '#b8c6d8';
  ctx.beginPath();
  ctx.ellipse(f / 2 - 5, 0, 5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // wings
  ctx.fillStyle = AIRCRAFT;
  ctx.beginPath();
  ctx.moveTo(-wp / 2, -wt / 2);
  ctx.lineTo(wp / 2, -wt / 2);
  ctx.lineTo(wp / 2 + 2, wt / 2);
  ctx.lineTo(-wp / 2 - 2, wt / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // tail
  ctx.beginPath();
  ctx.moveTo(-f / 2 + 6, -tw / 2);
  ctx.lineTo(-f / 2 - tl, -tw / 2);
  ctx.lineTo(-f / 2 - tl, tw / 2);
  ctx.lineTo(-f / 2 + 6, tw / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // engine glow when thrusting
  if (world.thrust > 0.15) {
    ctx.fillStyle = `rgba(255, 120, 40, ${0.4 + world.thrust * 0.4})`;
    ctx.beginPath();
    ctx.moveTo(-f / 2 - 6, -w / 2 + 4);
    ctx.lineTo(-f / 2 - 12 - world.thrust * 8, 0);
    ctx.lineTo(-f / 2 - 6, w / 2 - 4);
    ctx.closePath();
    ctx.fill();
  }

  // damage flash
  if (world.damage > 200) {
    ctx.strokeStyle = 'rgba(255, 60, 60, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, f / 2 + 4, w / 2 + 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
