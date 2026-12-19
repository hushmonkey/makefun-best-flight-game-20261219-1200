// HUD overlay: altitude, speed, heading, fuel, vertical speed, damage, phase.

const C = '#b8d8ff';
const WARN = '#ff8a66';

export function hud(ctx, w, h, world) {
  ctx.font = '14px monospace';
  const mx = 16;
  let my = 26;
  const line = (label, value, color) => {
    ctx.fillStyle = color || C;
    ctx.fillText(`${label}: ${value}`, mx, my);
    my += 22;
  };

  const speed = Math.hypot(world.vx, world.vy).toFixed(0);
  const alt = Math.max(0, world.groundY - world.y).toFixed(0);
  const vs = (world.vy * -2).toFixed(0);
  const hdg = ((world.angle * 180 / Math.PI + 360) % 360).toFixed(0);
  const fuel = world.fuel.toFixed(0);
  const damage = world.damage.toFixed(0);

  line('SPD', speed + ' kn');
  line('ALT', alt + ' ft');
  line('VSI', vs + ' ft/min');
  line('HDG', hdg + ' deg');
  line('FUEL', fuel + '%', world.fuel < 150 ? WARN : C);
  line('DMG', damage + '%', world.damage > 400 ? WARN : C);
  line('PHASE', world.phase.toUpperCase());

  // airspeed tape (right side)
  ctx.strokeStyle = C;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w - 40, 40);
  ctx.lineTo(w - 40, h - 60);
  ctx.stroke();
  ctx.fillStyle = C;
  ctx.font = '12px monospace';
  ctx.fillText('SPD', w - 44, 30);

  // attitude indicator (bottom left)
  const ax = 110, ay = h - 110, ar = 60;
  ctx.strokeStyle = C;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ax, ay, ar, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ax - ar, ay);
  ctx.lineTo(ax + ar, ay);
  ctx.stroke();
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(world.angle);
  ctx.fillStyle = 'rgba(120, 160, 200, 0.25)';
  ctx.beginPath();
  ctx.moveTo(-ar, 0);
  ctx.lineTo(ar, 0);
  ctx.lineTo(0, -ar);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = C;
  ctx.fillText('ATT', ax - ar, ay + ar + 18);

  // throttle bar (bottom right)
  const bx = w - 40, by = h - 120, bw = 14, bh = 80;
  ctx.strokeStyle = C;
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, bh);
  const fill = (world.thrust * bh).toFixed(0);
  ctx.fillStyle = C;
  ctx.fillRect(bx, by + bh - fill, bw, fill);
  ctx.fillText('THR', bx - 24, by + bh + 14);
}
