// Canvas painter: the shelf, the sky's day and night, creatures, and a HUD that still reads when shrunk.
import { BUILD, COLOR, ITEM, TILE, TILE_KIND, VIEW } from './config.js';
import { hash2 } from './random.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { canMake, placementClear, recipes } from './craft.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
const TITLE_FONT = 'Georgia, "Palatino Linotype", Palatino, serif';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const light = document.createElement('canvas');
  const ltx = light.getContext('2d');
  let lastCssW = 0;
  let lastCssH = 0;
  const view = { scale: 1, ox: 0, oy: 0, cssW: 1, cssH: 1 };

  function resize() {
    const cssW = canvas.clientWidth || VIEW.width;
    const cssH = canvas.clientHeight || VIEW.height;
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const bw = Math.round(cssW * dpr);
    const bh = Math.round(cssH * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    if (light.width !== VIEW.width || light.height !== VIEW.height) {
      light.width = VIEW.width;
      light.height = VIEW.height;
    }
    const scale = Math.min(bw / VIEW.width, bh / VIEW.height);
    view.scale = scale;
    view.ox = Math.floor((bw - VIEW.width * scale) / 2);
    view.oy = Math.floor((bh - VIEW.height * scale) / 2);
    view.cssW = cssW;
    view.cssH = cssH;
    lastCssW = cssW;
    lastCssH = cssH;
  }

  function toWorld(cssX, cssY, cssW, cssH) {
    if (cssW !== lastCssW || cssH !== lastCssH) {
      // scale is computed in draw(); approximate with the last fit, or a fresh one
    }
    const dpr = canvas.width / (cssW || 1);
    const sx = (cssX * dpr - view.ox) / view.scale;
    const sy = (cssY * dpr - view.oy) / view.scale;
    return { x: sx + (toWorld.camX || 0), y: sy + (toWorld.camY || 0) };
  }

  function draw(world, best) {
    resize();
    const camX = Math.round(world.camera.x);
    const camY = Math.round(world.camera.y);
    toWorld.camX = camX;
    toWorld.camY = camY;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#100c12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
    ctx.beginPath();
    ctx.rect(0, 0, VIEW.width, VIEW.height);
    ctx.clip();

    drawSky(ctx, world);
    drawWorld(ctx, world, camX, camY);
    if (world.phase.ambient < 0.96) drawLighting(ctx, ltx, world, camX, camY);
    drawFloats(ctx, world, camX, camY);

    if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
    else {
      drawHud(ctx, world, best);
      drawInventory(ctx, world);
      if (world.craftOpen) drawCraft(ctx, world);
      if (world.placing) drawGhost(ctx, world, camX, camY);
      if (world.screen === SCREEN_PAUSED) drawBanner(ctx, 'Paused', 'Press Space or P to continue.');
      if (world.screen === SCREEN_OVER) drawOver(ctx, world, best);
    }
  }

  return { draw, toWorld, view };
}

function drawSky(ctx, world) {
  const phase = world.phase;
  const t = phase.time;
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  if (phase.name === 'day') {
    sky.addColorStop(0, '#7fb7dc');
    sky.addColorStop(0.45, '#b9d6ea');
    sky.addColorStop(1, '#f0d7a4');
  } else if (phase.name === 'dusk') {
    const k = (t - 52) / 18;
    sky.addColorStop(0, mix('#3a2158', '#1a1430', k));
    sky.addColorStop(0.4, mix('#c45c3a', '#6a2a48', k));
    sky.addColorStop(0.72, '#e08a3a');
    sky.addColorStop(1, '#f2b15a');
  } else if (phase.name === 'night') {
    sky.addColorStop(0, '#070814');
    sky.addColorStop(0.5, '#12162a');
    sky.addColorStop(0.82, '#2a1a28');
    sky.addColorStop(1, '#3a2218');
  } else {
    sky.addColorStop(0, '#6a86b8');
    sky.addColorStop(0.55, '#e8b898');
    sky.addColorStop(1, '#f3d4a8');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  if (phase.name === 'night' || phase.name === 'dusk') {
    ctx.save();
    ctx.globalAlpha = phase.name === 'night' ? 0.9 : 0.35;
    for (let i = 0; i < 48; i += 1) {
      const sx = hash2(i, 3, 9) * VIEW.width;
      const sy = hash2(i, 7, 4) * 260 + 10;
      const r = 0.7 + hash2(i, 1, 2) * 1.4;
      ctx.fillStyle = '#f6f0d8';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    const moonX = phase.name === 'night' ? 1040 : 980;
    const moonY = phase.name === 'night' ? 88 : 110;
    const glow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 54);
    glow.addColorStop(0, 'rgba(240,230,200,0.9)');
    glow.addColorStop(1, 'rgba(240,230,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(moonX - 54, moonY - 54, 108, 108);
    ctx.fillStyle = '#f3ead0';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(20,16,28,0.28)';
    ctx.beginPath();
    ctx.arc(moonX + 8, moonY - 4, 16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const sunX = phase.name === 'dawn' ? 220 : 1080;
    const sunY = phase.name === 'dawn' ? 140 : 96;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 90);
    glow.addColorStop(0, 'rgba(255,230,140,0.95)');
    glow.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
    ctx.fillStyle = '#ffe38a';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWorld(ctx, world, camX, camY) {
  const c0 = Math.max(0, Math.floor(camX / TILE) - 1);
  const r0 = Math.max(0, Math.floor(camY / TILE) - 1);
  const c1 = Math.min(world.map.w - 1, Math.floor((camX + VIEW.width) / TILE) + 1);
  const r1 = Math.min(world.map.h - 1, Math.floor((camY + VIEW.height) / TILE) + 1);
  for (let row = r0; row <= r1; row += 1) {
    for (let col = c0; col <= c1; col += 1) {
      const kind = world.map.tiles[row * world.map.w + col];
      const x = col * TILE - camX;
      const y = row * TILE - camY;
      drawTile(ctx, kind, x, y, col, row, world);
    }
  }
  const nodes = [...world.resources].filter((n) => n.stock > 0);
  nodes.sort((a, b) => a.y - b.y);
  for (const node of nodes) drawResource(ctx, node, world, camX, camY);
  const built = [...world.buildings].sort((a, b) => a.y - b.y);
  for (const building of built) drawBuilding(ctx, building, world, camX, camY);
  const critters = [...world.threats].sort((a, b) => a.y - b.y);
  const actors = [...critters, world.player].sort((a, b) => a.y - b.y);
  for (const actor of actors) {
    if (actor === world.player) drawPlayer(ctx, world, camX, camY);
    else if (actor.kind === 'crab') drawCrab(ctx, actor, world, camX, camY);
    else drawMoth(ctx, actor, world, camX, camY);
  }
}

function drawTile(ctx, kind, x, y, col, row, world) {
  const vary = hash2(col, row, world.seed);
  let top;
  let edge;
  if (kind === TILE_KIND.brine) {
    top = vary > 0.5 ? '#163a44' : '#14343e';
    edge = '#0e262c';
  } else if (kind === TILE_KIND.pool) {
    top = vary > 0.5 ? '#1d5458' : '#1a4b52';
    edge = '#14383c';
  } else if (kind === TILE_KIND.salt) {
    top = vary > 0.55 ? '#d8cbb4' : '#cfc0a6';
    edge = '#a89478';
  } else if (kind === TILE_KIND.basalt) {
    top = vary > 0.5 ? '#3a3346' : '#322c3e';
    edge = '#211c28';
  } else if (kind === TILE_KIND.warm) {
    top = vary > 0.5 ? '#4a322c' : '#42302a';
    edge = '#2a1c18';
  } else if (kind === TILE_KIND.seam) {
    top = '#4a2a22';
    edge = '#2a1612';
  } else {
    top = vary > 0.5 ? '#5a5550' : '#524e4a';
    edge = '#353230';
  }
  ctx.fillStyle = edge;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = top;
  ctx.fillRect(x, y, TILE, TILE - 3);
  if (kind === TILE_KIND.salt && world.phase.tide > 0.4) {
    ctx.fillStyle = `rgba(30, 90, 100, ${0.18 + world.phase.tide * 0.22})`;
    ctx.fillRect(x, y + 16, TILE, TILE - 16);
  }
  if (kind === TILE_KIND.seam) {
    const flicker = 0.55 + Math.sin(world.animTime * 6 + col * 0.7 + row) * 0.25;
    ctx.fillStyle = `rgba(255, 130, 40, ${flicker})`;
    ctx.fillRect(x + 14, y + 8, 10, 24);
    ctx.fillStyle = `rgba(255, 220, 90, ${flicker})`;
    ctx.fillRect(x + 17, y + 12, 4, 16);
  }
  if (kind === TILE_KIND.brine || kind === TILE_KIND.pool) {
    ctx.strokeStyle = 'rgba(160, 220, 210, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const wy = y + 12 + Math.sin(world.animTime * 1.4 + col + row) * 3;
    ctx.moveTo(x + 4, wy);
    ctx.lineTo(x + TILE - 4, wy + 2);
    ctx.stroke();
  }
}

function drawResource(ctx, node, world, camX, camY) {
  const x = node.x - camX;
  const y = node.y - camY;
  const wave = Math.sin(world.animTime * 2 + node.wobble) * 2;
  if (node.kind === 'emberkelp') {
    for (let i = 0; i < 3; i += 1) {
      const lean = Math.sin(world.animTime * 1.6 + node.wobble + i) * 5;
      ctx.strokeStyle = i === 1 ? '#e08a28' : '#b44c18';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + i * 5 - 5, y + 10);
      ctx.quadraticCurveTo(x + lean, y - 6 + wave, x + lean * 0.4 + i * 2, y - 22 - i * 3);
      ctx.stroke();
    }
    ctx.fillStyle = '#f2c14a';
    ctx.beginPath();
    ctx.arc(x + wave * 0.4, y - 24, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.kind === 'driftAsh') {
    ctx.fillStyle = '#6a6460';
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 14, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a8480';
    ctx.beginPath();
    ctx.ellipse(x - 3, y, 8, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.kind === 'driftwood') {
    ctx.strokeStyle = '#6a4a30';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 2);
    ctx.lineTo(x + 13, y - 4);
    ctx.stroke();
    ctx.strokeStyle = '#8a6240';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.lineTo(x + 2, y - 8);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#8a8490';
    rounded(ctx, x - 9, y - 6, 12, 10, 3);
    ctx.fill();
    ctx.fillStyle = '#6a6570';
    rounded(ctx, x - 1, y - 2, 10, 8, 3);
    ctx.fill();
  }
  if (world.gatherTarget === node) {
    ctx.strokeStyle = 'rgba(242, 211, 107, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBuilding(ctx, building, world, camX, camY) {
  const x = building.x - camX;
  const y = building.y - camY;
  if (building.kind === 'windbreak') {
    ctx.fillStyle = '#3a2a22';
    rounded(ctx, x - 26, y - 8, 52, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#6a4a32';
    for (let i = -2; i <= 2; i += 1) {
      ctx.fillRect(x + i * 10 - 3, y - 22, 6, 26);
    }
    ctx.fillStyle = '#8a6a48';
    ctx.fillRect(x - 24, y - 16, 48, 5);
    nameplate(ctx, x, y + 20, 'Windbreak');
  } else {
    ctx.fillStyle = '#3a3538';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 28, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6a6264';
    ctx.beginPath();
    ctx.arc(x - 16, y, 8, 0, Math.PI * 2);
    ctx.arc(x + 16, y, 8, 0, Math.PI * 2);
    ctx.arc(x, y - 12, 9, 0, Math.PI * 2);
    ctx.arc(x - 10, y + 6, 7, 0, Math.PI * 2);
    ctx.arc(x + 11, y + 6, 7, 0, Math.PI * 2);
    ctx.fill();
    if (building.lit) {
      const flick = 0.75 + Math.sin(world.animTime * 9 + building.x) * 0.2;
      const g = ctx.createRadialGradient(x, y - 8, 2, x, y - 8, 38);
      g.addColorStop(0, `rgba(255, 230, 120, ${0.9 * flick})`);
      g.addColorStop(0.4, `rgba(255, 140, 40, ${0.45 * flick})`);
      g.addColorStop(1, 'rgba(255, 80, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y - 8, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe58a';
      ctx.beginPath();
      ctx.moveTo(x, y - 26 - flick * 6);
      ctx.lineTo(x + 7, y - 6);
      ctx.lineTo(x - 7, y - 6);
      ctx.closePath();
      ctx.fill();
    }
    nameplate(ctx, x, y + 26, 'Wick-hearth');
  }
}

function drawPlayer(ctx, world, camX, camY) {
  const p = world.player;
  const x = p.x - camX;
  const y = p.y - camY;
  const bob = Math.sin(p.stepPhase) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // cloak
  ctx.fillStyle = p.hurtFlash > 0 ? '#8a4038' : '#1f5d62';
  ctx.beginPath();
  ctx.moveTo(x - 11, y + 8);
  ctx.quadraticCurveTo(x - 16, y - 6 + bob, x - 4, y - 16 + bob);
  ctx.lineTo(x + 4, y - 16 + bob);
  ctx.quadraticCurveTo(x + 16, y - 6 + bob, x + 11, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e7a7e';
  ctx.beginPath();
  ctx.ellipse(x, y - 4 + bob, 7, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // hood
  ctx.fillStyle = '#163e42';
  ctx.beginPath();
  ctx.ellipse(x, y - 16 + bob, 8, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8d2b0';
  ctx.beginPath();
  ctx.arc(x + p.facing * 1, y - 15 + bob, 3.2, 0, Math.PI * 2);
  ctx.fill();
  // lantern pole
  const lx = x + p.facing * 16;
  const ly = y - 10 + bob + (p.swing > 0 ? Math.sin((1 - p.swing / 0.34) * Math.PI) * -16 : 0);
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + p.facing * 6, y - 6 + bob);
  ctx.lineTo(lx, ly + 10);
  ctx.stroke();
  if (p.lanternOn && p.fuel > 0) {
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 34);
    g.addColorStop(0, 'rgba(255, 230, 120, 0.9)');
    g.addColorStop(1, 'rgba(255, 180, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f4d56a';
    rounded(ctx, lx - 6, ly - 8, 12, 14, 3);
    ctx.fill();
    ctx.strokeStyle = '#c4a24a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fff6c0';
    ctx.beginPath();
    ctx.arc(lx, ly, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#6a6248';
    rounded(ctx, lx - 6, ly - 8, 12, 14, 3);
    ctx.fill();
  }
}

function drawCrab(ctx, crab, world, camX, camY) {
  const x = crab.x - camX;
  const y = crab.y - camY;
  const sidle = Math.sin(crab.sidle) * 2;
  ctx.save();
  ctx.translate(x, y + sidle);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 10, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8fd4cc';
  ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i += 1) {
    if (i === 0) continue;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(i * 10, 8 + Math.sin(crab.sidle + i) * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(90, 210, 200, 0.82)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 255, 250, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#143438';
  ctx.beginPath();
  ctx.arc(-5, -2, 2, 0, Math.PI * 2);
  ctx.arc(5, -2, 2, 0, Math.PI * 2);
  ctx.fill();
  // claws
  ctx.fillStyle = '#b8f0ea';
  ctx.beginPath();
  ctx.ellipse(-16, -4, 6, 4, -0.5, 0, Math.PI * 2);
  ctx.ellipse(16, -4, 6, 4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (crab.alert > 0) {
    ctx.fillStyle = '#e35a4a';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('!', x, y - 22);
  }
}

function drawMoth(ctx, moth, world, camX, camY) {
  const x = moth.x - camX;
  const y = moth.y - camY;
  const flap = Math.sin(moth.flutter) * 0.45;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(200, 160, 120, 0.35)';
  ctx.beginPath();
  ctx.ellipse(-12, 0, 12, 7 + flap * 4, -0.4, 0, Math.PI * 2);
  ctx.ellipse(12, 0, 12, 7 + flap * 4, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c4a090';
  ctx.beginPath();
  ctx.ellipse(-11, 0, 11, 6 + flap * 3, -0.4, 0, Math.PI * 2);
  ctx.ellipse(11, 0, 11, 6 + flap * 3, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a28';
  ctx.beginPath();
  ctx.ellipse(0, 0, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb04a';
  ctx.beginPath();
  ctx.arc(-2, -3, 1.4, 0, Math.PI * 2);
  ctx.arc(2, -3, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (moth.alert > 0) {
    ctx.fillStyle = '#e35a4a';
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('!', x, y - 20);
  }
}

function drawLighting(ctx, ltx, world, camX, camY) {
  const darkness = 1 - world.phase.ambient;
  ltx.setTransform(1, 0, 0, 1, 0, 0);
  ltx.clearRect(0, 0, VIEW.width, VIEW.height);
  ltx.fillStyle = `rgba(7, 8, 16, ${0.22 + darkness * 0.72})`;
  ltx.fillRect(0, 0, VIEW.width, VIEW.height);
  ltx.globalCompositeOperation = 'destination-out';
  const punches = [];
  if (world.player.lanternOn && world.player.fuel > 0) {
    punches.push({ x: world.player.x + world.player.facing * 16 - camX, y: world.player.y - 18 - camY, r: 168 });
  }
  for (const building of world.buildings) {
    if (building.kind === 'hearth' && building.lit) {
      punches.push({ x: building.x - camX, y: building.y - 8 - camY, r: 210 });
    }
  }
  for (let row = 0; row < world.map.h; row += 1) {
    for (let col = 0; col < world.map.w; col += 1) {
      if (world.map.tiles[row * world.map.w + col] !== TILE_KIND.seam) continue;
      const x = col * TILE + TILE / 2 - camX;
      const y = row * TILE + TILE / 2 - camY;
      if (x > -40 && y > -40 && x < VIEW.width + 40 && y < VIEW.height + 40) {
        punches.push({ x, y, r: 46 });
      }
    }
  }
  for (const light of punches) {
    const g = ltx.createRadialGradient(light.x, light.y, light.r * 0.12, light.x, light.y, light.r);
    g.addColorStop(0, 'rgba(0,0,0,0.92)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.45)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ltx.fillStyle = g;
    ltx.beginPath();
    ltx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
    ltx.fill();
  }
  ltx.globalCompositeOperation = 'source-over';
  ctx.drawImage(ltx.canvas, 0, 0);
}

function drawFloats(ctx, world, camX, camY) {
  ctx.textAlign = 'center';
  ctx.font = `bold 16px ${FONT}`;
  for (const f of world.floats) {
    ctx.globalAlpha = Math.min(1, f.life * 1.4);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(16,12,14,0.7)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x - camX, f.y - camY);
    ctx.fillText(f.text, f.x - camX, f.y - camY);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world, best) {
  const p = world.player;
  plaque(ctx, 18, 16, 268, 122);
  bar(ctx, 36, 36, 232, 22, p.health / 100, COLOR.health, 'HEALTH');
  bar(ctx, 36, 68, 232, 22, p.hunger / 100, COLOR.hunger, 'HUNGER');
  bar(ctx, 36, 100, 232, 22, p.fuel / 100, COLOR.fuel, 'LANTERN');

  const label = world.phase.name.toUpperCase();
  const nightish = world.phase.name === 'night' || world.phase.name === 'dusk';
  plaque(ctx, 490, 12, 300, 66);
  const iconX = 536;
  const iconY = 45;
  if (nightish) {
    const moon = ctx.createRadialGradient(iconX, iconY, 2, iconX, iconY, 20);
    moon.addColorStop(0, '#f3ead0');
    moon.addColorStop(1, 'rgba(243,234,208,0.1)');
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(iconX, iconY, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3ead0';
    ctx.beginPath();
    ctx.arc(iconX, iconY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(24,18,16,0.55)';
    ctx.beginPath();
    ctx.arc(iconX + 5, iconY - 3, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const sun = ctx.createRadialGradient(iconX, iconY, 2, iconX, iconY, 22);
    sun.addColorStop(0, '#ffe38a');
    sun.addColorStop(1, 'rgba(255,180,60,0.05)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(iconX, iconY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe38a';
    ctx.beginPath();
    ctx.arc(iconX, iconY, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLOR.hudInk;
  ctx.font = `bold 34px ${TITLE_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(label, 662, 46);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = COLOR.hudDim;
  ctx.fillText(nightish ? 'Keep the light' : 'Tide is kind', 662, 66);

  plaque(ctx, 994, 16, 268, 72);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOR.hudInk;
  ctx.font = `bold 18px ${TITLE_FONT}`;
  ctx.fillText('Cinderwake Hollow', 1010, 40);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = COLOR.hudDim;
  ctx.fillText(`Nights kept  ${world.nightsLived}   Best  ${best}`, 1010, 62);
  ctx.fillText(`Score  ${world.score}`, 1010, 78);

  if (world.hint && world.screen === SCREEN_PLAY) {
    ctx.textAlign = 'center';
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = 'rgba(16,12,14,0.55)';
    const text = world.hint;
    const width = Math.min(760, ctx.measureText(text).width + 28);
    rounded(ctx, 640 - width / 2, 88, width, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#f4efe4';
    ctx.fillText(text, 640, 108);
  }
}

function drawInventory(ctx, world) {
  const inv = world.inventory;
  const size = 58;
  const gap = 8;
  const total = inv.slots.length * (size + gap) - gap;
  const left = 640 - total / 2;
  const top = 628;
  plaque(ctx, left - 14, top - 16, total + 28, size + 36);
  ctx.fillStyle = COLOR.hudDim;
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('INVENTORY', 640, top - 2);
  for (let i = 0; i < inv.slots.length; i += 1) {
    const x = left + i * (size + gap);
    const y = top + 4;
    ctx.fillStyle = i === inv.selected ? '#4a3a28' : '#241e1a';
    rounded(ctx, x, y, size, size, 8);
    ctx.fill();
    ctx.strokeStyle = i === inv.selected ? '#f2d36b' : '#8a7054';
    ctx.lineWidth = i === inv.selected ? 3 : 1.5;
    ctx.stroke();
    const slot = inv.slots[i];
    if (slot) {
      drawItemIcon(ctx, slot.id, x + size / 2, y + 24, 1);
      ctx.fillStyle = '#f4efe4';
      ctx.font = `bold 12px ${FONT}`;
      ctx.fillText(String(slot.count), x + size / 2, y + 50);
    } else {
      ctx.fillStyle = '#6a6258';
      ctx.font = `11px ${FONT}`;
      ctx.fillText(String(i + 1), x + size / 2, y + 34);
    }
  }
}

function drawCraft(ctx, world) {
  plaque(ctx, 40, 160, 340, 430);
  ctx.fillStyle = COLOR.hudInk;
  ctx.font = `bold 22px ${TITLE_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('Work the hollow', 58, 192);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = COLOR.hudDim;
  ctx.fillText('Click a recipe. Buildings are placed next.', 58, 214);
  const near = world.nearHearth(80) !== null;
  recipes().forEach((recipe, index) => {
    const y = 232 + index * 84;
    const ok = canMake(recipe, world.inventory.slots, near);
    ctx.fillStyle = ok ? '#3a3028' : '#2a2420';
    rounded(ctx, 56, y, 308, 74, 8);
    ctx.fill();
    ctx.strokeStyle = ok ? '#f2d36b' : '#5a4a3a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = COLOR.hudInk;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(recipe.name, 70, y + 24);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = COLOR.hudDim;
    ctx.fillText(needsText(recipe), 70, y + 44);
    ctx.fillText(recipe.hint, 70, y + 62);
  });
}

function drawGhost(ctx, world, camX, camY) {
  const recipe = world.placing;
  const x = world.ghostX ?? world.player.x + 50;
  const y = world.ghostY ?? world.player.y;
  const ok = placementClear(world, recipe.build, x, y);
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = ok ? '#f2d36b' : '#e35a4a';
  ctx.beginPath();
  ctx.arc(x - camX, y - camY, BUILD[recipe.build].radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = ok ? '#f2d36b' : '#e35a4a';
  ctx.fillText(ok ? `Place ${recipe.name}` : 'Not here', x - camX, y - camY - 30);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10, 8, 12, 0.28)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4efe4';
  ctx.font = `bold 64px ${TITLE_FONT}`;
  ctx.fillText('Cinderwake Hollow', 640, 150);
  ctx.font = `22px ${TITLE_FONT}`;
  ctx.fillStyle = '#e0a24a';
  ctx.fillText("A lantern-tender's watch on a cooling lava shelf", 640, 188);
  plaque(ctx, 300, 230, 680, 300);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOR.hudInk;
  ctx.font = `18px ${FONT}`;
  const lines = [
    'Day: gather emberkelp, drift-ash, driftwood and stone.',
    'Craft a wick, then raise a wick-hearth and a windbreak.',
    'Roast kelp at the hearth. Feed the lantern with wicks.',
    'Dusk brings glass-crabs on the tide. Night looses ash-moths.',
    'Moths will not cross a lit hearth. Swing the lantern at crabs.',
    'Hunger and cold drain you if the light dies. Survive the dawns.',
    '',
    'WASD or arrows move. Mouse aims and gathers. Space swings.',
    'C crafts. F uses the selected item. L toggles the lantern. P pauses.',
  ];
  lines.forEach((line, i) => {
    ctx.fillStyle = i >= 7 ? COLOR.hudDim : COLOR.hudInk;
    ctx.fillText(line, 330, 270 + i * 28);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2d36b';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('Press Space or click to tend the hollow', 640, 575);
}

function drawOver(ctx, world, best) {
  ctx.fillStyle = 'rgba(8,6,10,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  plaque(ctx, 360, 180, 560, 280);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOR.hudInk;
  ctx.font = `bold 36px ${TITLE_FONT}`;
  ctx.fillText('The watch ends', 640, 240);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = COLOR.hudDim;
  ctx.fillText(world.overReason, 640, 276);
  ctx.fillStyle = COLOR.hudInk;
  ctx.fillText(`Nights kept  ${world.nightsLived}    Score  ${world.score}    Best  ${best}`, 640, 320);
  ctx.fillStyle = '#f2d36b';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('Press Space or click to begin again', 640, 390);
}

function drawBanner(ctx, title, sub) {
  ctx.fillStyle = 'rgba(8,6,10,0.4)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  plaque(ctx, 400, 260, 480, 140);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOR.hudInk;
  ctx.font = `bold 36px ${TITLE_FONT}`;
  ctx.fillText(title, 640, 320);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = COLOR.hudDim;
  ctx.fillText(sub, 640, 356);
}

function drawItemIcon(ctx, id, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (id === 'emberkelp') {
    ctx.strokeStyle = '#e08a28';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.quadraticCurveTo(-6, -2, 0, -12);
    ctx.moveTo(0, 10);
    ctx.quadraticCurveTo(6, 0, 3, -10);
    ctx.stroke();
    ctx.fillStyle = '#f2c14a';
    ctx.beginPath();
    ctx.arc(0, -12, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'driftAsh') {
    ctx.fillStyle = '#8a8480';
    ctx.beginPath();
    ctx.ellipse(0, 2, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'driftwood') {
    ctx.strokeStyle = '#8a6240';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 3);
    ctx.lineTo(11, -3);
    ctx.stroke();
  } else if (id === 'stone') {
    ctx.fillStyle = '#8a8490';
    rounded(ctx, -8, -6, 16, 12, 3);
    ctx.fill();
  } else if (id === 'wick') {
    ctx.fillStyle = '#d8cbb4';
    ctx.fillRect(-2, -10, 4, 16);
    ctx.fillStyle = '#f2d36b';
    ctx.beginPath();
    ctx.arc(0, -12, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'roastedKelp') {
    ctx.fillStyle = '#b85a28';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c14a';
    ctx.fillRect(-1, -2, 2, 4);
  }
  ctx.restore();
}

export function inventoryHit(x, y) {
  const size = 58;
  const gap = 8;
  const total = 8 * (size + gap) - gap;
  const left = 640 - total / 2;
  const top = 632;
  if (y < top || y > top + size) return -1;
  for (let i = 0; i < 8; i += 1) {
    const sx = left + i * (size + gap);
    if (x >= sx && x <= sx + size) return i;
  }
  return -1;
}

export function craftHit(x, y) {
  if (x < 56 || x > 364) return -1;
  for (let i = 0; i < recipes().length; i += 1) {
    const ry = 232 + i * 84;
    if (y >= ry && y <= ry + 74) return i;
  }
  return -1;
}

function bar(ctx, x, y, w, h, amount, color, label) {
  ctx.fillStyle = '#1a1512';
  rounded(ctx, x, y, w, h, 6);
  ctx.fill();
  const filled = Math.max(0, Math.min(1, amount));
  ctx.fillStyle = color;
  if (filled > 0.01) {
    ctx.save();
    ctx.beginPath();
    rounded(ctx, x + 2, y + 2, (w - 4) * filled, h - 4, 4);
    ctx.clip();
    ctx.fillRect(x + 2, y + 2, (w - 4) * filled, h - 4);
    ctx.restore();
  }
  ctx.fillStyle = '#f4efe4';
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + 15);
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.ceil(amount * 100)), x + w - 8, y + 15);
}

function plaque(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24, 18, 16, 0.86)';
  rounded(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = COLOR.hudEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function nameplate(ctx, x, y, text) {
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = 'rgba(24,18,16,0.78)';
  rounded(ctx, x - w / 2, y - 12, w, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#f4efe4';
  ctx.fillText(text, x, y + 1);
}

function needsText(recipe) {
  return Object.entries(recipe.needs)
    .map(([id, n]) => `${n} ${ITEM[id].name}`)
    .join('  ·  ') + (recipe.near === 'hearth' ? '  ·  at hearth' : '');
}

function rounded(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function mix(a, b, t) {
  const pa = hex(a);
  const pb = hex(b);
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(pa[0] + (pb[0] - pa[0]) * k);
  const g = Math.round(pa[1] + (pb[1] - pa[1]) * k);
  const bl = Math.round(pa[2] + (pb[2] - pa[2]) * k);
  return `rgb(${r},${g},${bl})`;
}

function hex(color) {
  const n = color.replace('#', '');
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}
