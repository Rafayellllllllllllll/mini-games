// Cabinet draw: the well, the iron halo, plates, rivets, slag and the wright.

import { COLOUR, CORE, RIM_RADIUS, VIEW, WRIGHT } from './config.js';
import { polar } from './halo.js';
import { wrightPoint } from './wright.js';
import { isOverheated, isPeakTemper } from './plates.js';
import { drawHud } from './hud.js';

export function resizeCabinet(canvas, view = VIEW) {
  const ratio = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const width = view.width;
  const height = view.height;
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  const scale = Math.min(window.innerWidth / width, window.innerHeight / height);
  const cssWidth = Math.round(width * scale);
  const cssHeight = Math.round(height * scale);
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - cssWidth) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - cssHeight) / 2)}px`;
  return ratio;
}

export function forceCabinetSize(canvas, width, height, ratio = 1) {
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.style.left = '0px';
  canvas.style.top = '0px';
}

export function drawFrame(ctx, run, ratio, aimX, aimY) {
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  paintBackdrop(ctx, run);
  paintWell(ctx, run);
  paintHalo(ctx, run);
  paintAttached(ctx, run);
  paintPlates(ctx, run);
  paintRivets(ctx, run);
  paintSlag(ctx, run);
  paintWright(ctx, run, aimX, aimY);
  drawHud(ctx, run);
}

function paintBackdrop(ctx, run) {
  const shake = run.halo.shake * 5;
  const ox = (run.time * 0 + shake) * (run.halo.shake > 0 ? Math.sin(run.time * 70) : 0);
  ctx.save();
  ctx.translate(ox, run.halo.flash * Math.cos(run.time * 50));
  const sky = ctx.createRadialGradient(CORE.x, CORE.y, 40, CORE.x, CORE.y, 620);
  sky.addColorStop(0, '#2a1810');
  sky.addColorStop(0.35, COLOUR.umber);
  sky.addColorStop(1, COLOUR.void);
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);

  ctx.strokeStyle = 'rgba(201, 163, 90, 0.08)';
  ctx.lineWidth = 1;
  for (let ring = 120; ring <= 520; ring += 50) {
    ctx.beginPath();
    ctx.arc(CORE.x, CORE.y, ring, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function paintWell(ctx, run) {
  const glow = ctx.createRadialGradient(CORE.x, CORE.y, 8, CORE.x, CORE.y, 110);
  glow.addColorStop(0, COLOUR.gold);
  glow.addColorStop(0.25, COLOUR.ember);
  glow.addColorStop(1, 'rgba(16, 12, 9, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CORE.x, CORE.y, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(CORE.x, CORE.y, 34, 0, Math.PI * 2);
  ctx.fillStyle = COLOUR.ink;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLOUR.brass;
  ctx.stroke();
}

function paintHalo(ctx, run) {
  const flash = run.halo.flash;
  ctx.beginPath();
  ctx.arc(CORE.x, CORE.y, RIM_RADIUS, 0, Math.PI * 2);
  ctx.strokeStyle = COLOUR.iron;
  ctx.lineWidth = 26;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CORE.x, CORE.y, RIM_RADIUS, 0, Math.PI * 2);
  ctx.strokeStyle = flash > 0 ? COLOUR.crimson : COLOUR.brass;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CORE.x, CORE.y, RIM_RADIUS - 16, 0, Math.PI * 2);
  ctx.strokeStyle = COLOUR.brassDeep;
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let index = 0; index < run.halo.cracks.length; index += 1) {
    const crack = run.halo.cracks[index];
    ctx.beginPath();
    ctx.arc(CORE.x, CORE.y, RIM_RADIUS, crack.angle - crack.width, crack.angle + crack.width);
    ctx.strokeStyle = COLOUR.crimson;
    ctx.lineWidth = 28;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CORE.x, CORE.y, RIM_RADIUS, crack.angle - crack.width * 0.4, crack.angle + crack.width * 0.4);
    ctx.strokeStyle = COLOUR.slag;
    ctx.lineWidth = 8;
    ctx.stroke();
  }
}

function paintAttached(ctx, run) {
  for (let index = 0; index < run.halo.attached.length; index += 1) {
    const piece = run.halo.attached[index];
    strokePlate(ctx, piece.angle, RIM_RADIUS, piece.arc, COLOUR.patina, COLOUR.brass, true);
  }
}

function strokePlate(ctx, angle, radius, arc, fill, rim, seated) {
  ctx.beginPath();
  ctx.arc(CORE.x, CORE.y, radius, angle - arc / 2, angle + arc / 2);
  ctx.strokeStyle = fill;
  ctx.lineWidth = seated ? 20 : 22;
  ctx.lineCap = 'butt';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CORE.x, CORE.y, radius, angle - arc / 2, angle + arc / 2);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 4;
  ctx.stroke();
}

function paintPlates(ctx, run) {
  for (let index = 0; index < run.plates.length; index += 1) {
    const plate = run.plates[index];
    if (plate.locked) continue;
    let fill = COLOUR.patina;
    let rim = COLOUR.patinaLight;
    if (isPeakTemper(plate)) {
      fill = COLOUR.gold;
      rim = COLOUR.spark;
    } else if (isOverheated(plate) || plate.diving) {
      fill = COLOUR.crimson;
      rim = COLOUR.slag;
    }
    strokePlate(ctx, plate.angle, plate.radius, plate.arc, fill, rim, false);
    ctx.beginPath();
    ctx.arc(CORE.x, CORE.y, plate.radius - 11, plate.angle - plate.socketArc / 2, plate.angle + plate.socketArc / 2);
    ctx.strokeStyle = isPeakTemper(plate) ? COLOUR.spark : COLOUR.cream;
    ctx.lineWidth = 5;
    ctx.stroke();
    if (plate.hitsNeeded > 1 && plate.hits === 0) {
      const boss = polar(plate.angle, plate.radius);
      ctx.beginPath();
      ctx.arc(boss.x, boss.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = COLOUR.cream;
      ctx.fill();
    }
    if (plate.diving || plate.warning > 0) {
      const tip = polar(plate.angle, RIM_RADIUS);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      const outer = polar(plate.angle, plate.radius);
      ctx.lineTo(outer.x, outer.y);
      ctx.strokeStyle = 'rgba(196, 60, 43, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

function paintRivets(ctx, run) {
  for (let index = 0; index < run.rivets.length; index += 1) {
    const rivet = run.rivets[index];
    ctx.beginPath();
    ctx.arc(rivet.x, rivet.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = COLOUR.spark;
    ctx.fill();
    ctx.strokeStyle = COLOUR.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function paintSlag(ctx, run) {
  for (let index = 0; index < run.slag.length; index += 1) {
    const spark = run.slag[index];
    const fade = 1 - spark.age / spark.life;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
    ctx.fillStyle = fade > 0.4 ? COLOUR.slag : COLOUR.ember;
    ctx.globalAlpha = Math.max(0.15, fade);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function paintWright(ctx, run, aimX, aimY) {
  const point = wrightPoint(run.wright);
  const blink = run.wright.invuln > 0 && Math.floor(run.wright.invuln * 12) % 2 === 0;
  if (blink) return;
  ctx.beginPath();
  ctx.moveTo(point.x, point.y);
  ctx.lineTo(aimX, aimY);
  ctx.strokeStyle = 'rgba(244, 234, 212, 0.2)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const feet = polar(run.wright.angle, RIM_RADIUS - 6);
  ctx.beginPath();
  ctx.moveTo(feet.x, feet.y);
  ctx.lineTo(point.x, point.y);
  ctx.strokeStyle = COLOUR.brass;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(point.x, point.y, WRIGHT.bodyRadius, 0, Math.PI * 2);
  ctx.fillStyle = COLOUR.linen;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLOUR.brassDeep;
  ctx.stroke();

  const visor = polar(run.wright.angle, run.wright.radius + 4);
  ctx.beginPath();
  ctx.arc(visor.x, visor.y, 7, 0, Math.PI * 2);
  ctx.fillStyle = COLOUR.ember;
  ctx.fill();
}
