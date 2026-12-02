// Dusk-tide glass-crabs and night ash-moths: the two dangers that make a hearth worth building.
import { BUILD, STAT } from './config.js';
import { hurt } from './player.js';

export function spawnThreats(world, dt) {
  const phase = world.phase.name;
  const player = world.player;
  if (phase === 'dusk' || phase === 'night') {
    const crabs = world.threats.filter((t) => t.kind === 'crab').length;
    const want = phase === 'night' ? 4 : 3;
    world.spawnCool.crab = Math.max(0, world.spawnCool.crab - dt);
    if (crabs < want && world.spawnCool.crab <= 0) {
      const point = edgeWaterPoint(world, player);
      if (point) {
        world.threats.push(makeCrab(point.x, point.y, world.rng));
        world.spawnCool.crab = world.rng.range(3.5, 6.5);
      }
    }
  }
  if (phase === 'night') {
    const moths = world.threats.filter((t) => t.kind === 'moth').length;
    world.spawnCool.moth = Math.max(0, world.spawnCool.moth - dt);
    if (moths < 5 && world.spawnCool.moth <= 0) {
      const point = ashPoint(world, player);
      if (point) {
        world.threats.push(makeMoth(point.x, point.y, world.rng));
        world.spawnCool.moth = world.rng.range(2.2, 4.4);
      }
    }
  }
  if (phase === 'day' || phase === 'dawn') {
    for (const threat of world.threats) threat.flee = Math.max(threat.flee, 1.5);
  }
}

export function makeCrab(x, y, rng) {
  return {
    kind: 'crab',
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 15,
    health: 3,
    bite: 0,
    sidle: rng ? rng.range(0, Math.PI * 2) : 0,
    flee: 0,
    alert: 0,
  };
}

export function makeMoth(x, y, rng) {
  return {
    kind: 'moth',
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 11,
    health: 2,
    flutter: rng ? rng.range(0, Math.PI * 2) : 0,
    flee: 0,
    alert: 0,
  };
}

export function stepThreats(world, dt) {
  const player = world.player;
  for (const threat of world.threats) {
    threat.flee = Math.max(0, threat.flee - dt);
    threat.alert = Math.max(0, threat.alert - dt);
    if (threat.kind === 'crab') stepCrab(world, threat, player, dt);
    else stepMoth(world, threat, player, dt);
  }
  world.threats = world.threats.filter((threat) => threat.health > 0 && inBounds(world, threat));
}

export function swingHits(world) {
  const player = world.player;
  const reach = 54;
  let hits = 0;
  const ang = player.facing >= 0 ? 0 : Math.PI;
  const ox = player.x + Math.cos(ang) * 22;
  const oy = player.y - 4;
  for (const threat of world.threats) {
    if (Math.hypot(threat.x - ox, threat.y - oy) > reach + threat.radius) continue;
    threat.health -= 1;
    threat.flee = 0.8;
    const dirx = threat.x - player.x;
    const diry = threat.y - player.y;
    const len = Math.hypot(dirx, diry) || 1;
    threat.x += (dirx / len) * 28;
    threat.y += (diry / len) * 28;
    threat.alert = 0.6;
    hits += 1;
  }
  return hits;
}

function stepCrab(world, crab, player, dt) {
  crab.sidle += dt * 5;
  crab.bite = Math.max(0, crab.bite - dt);
  const toX = player.x - crab.x;
  const toY = player.y - crab.y;
  const dist = Math.hypot(toX, toY) || 1;
  const light = world.lightAt(crab.x, crab.y);
  let ax = 0;
  let ay = 0;
  if (crab.flee > 0 || light > 0.72) {
    ax = -toX / dist;
    ay = -toY / dist;
  } else if (dist < 260) {
    crab.alert = Math.max(crab.alert, 0.2);
    const side = Math.sin(crab.sidle) * 0.7;
    ax = toX / dist + (-toY / dist) * side;
    ay = toY / dist + (toX / dist) * side;
  } else {
    ax = Math.cos(crab.sidle * 0.35);
    ay = Math.sin(crab.sidle * 0.28);
  }
  for (const building of world.buildings) {
    const gap = Math.hypot(building.x - crab.x, building.y - crab.y);
    const keep = (BUILD[building.kind]?.radius ?? 16) + crab.radius + 6;
    if (gap < keep + 18) {
      ax -= ((building.x - crab.x) / (gap || 1)) * 1.4;
      ay -= ((building.y - crab.y) / (gap || 1)) * 1.4;
    }
  }
  const len = Math.hypot(ax, ay) || 1;
  const speed = crab.flee > 0 ? 90 : 72;
  crab.vx = (ax / len) * speed;
  crab.vy = (ay / len) * speed;
  crab.x += crab.vx * dt;
  crab.y += crab.vy * dt;
  if (dist < crab.radius + player.radius + 4 && crab.bite <= 0 && crab.flee <= 0) {
    if (hurt(player, STAT.crabDamage)) {
      crab.bite = 0.9;
      world.float(player.x, player.y - 24, 'Pinched!', '#e35a4a');
    }
  }
}

function stepMoth(world, moth, player, dt) {
  moth.flutter += dt * 9;
  const toX = player.x - moth.x;
  const toY = player.y - 10 - moth.y;
  const dist = Math.hypot(toX, toY) || 1;
  const light = world.lightAt(moth.x, moth.y);
  let ax;
  let ay;
  if (light > 0.42 || moth.flee > 0) {
    ax = -toX / dist + Math.cos(moth.flutter) * 0.4;
    ay = -toY / dist + Math.sin(moth.flutter * 1.3) * 0.4;
  } else {
    moth.alert = Math.max(moth.alert, 0.2);
    ax = toX / dist + Math.cos(moth.flutter) * 0.35;
    ay = toY / dist + Math.sin(moth.flutter * 1.4) * 0.35;
  }
  const len = Math.hypot(ax, ay) || 1;
  const speed = 86 + Math.sin(moth.flutter) * 14;
  moth.vx = (ax / len) * speed;
  moth.vy = (ay / len) * speed;
  moth.x += moth.vx * dt;
  moth.y += moth.vy * dt;
  if (dist < moth.radius + player.radius && light < 0.5) {
    if (player.invuln <= 0) {
      hurt(player, STAT.mothDps * dt * 4);
      player.invuln = 0.12;
    }
  }
}

function edgeWaterPoint(world, player) {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const ang = world.rng.range(0, Math.PI * 2);
    const dist = world.rng.range(220, 340);
    const x = player.x + Math.cos(ang) * dist;
    const y = player.y + Math.sin(ang) * dist;
    const kind = world.tileAt(x, y);
    if (kind === 1 || kind === 2 || kind === 3) return { x, y };
  }
  return null;
}

function ashPoint(world, player) {
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const ang = world.rng.range(0, Math.PI * 2);
    const dist = world.rng.range(180, 320);
    const x = player.x + Math.cos(ang) * dist;
    const y = player.y + Math.sin(ang) * dist;
    const kind = world.tileAt(x, y);
    if (kind === 6 || kind === 7 || kind === 5) return { x, y };
  }
  return { x: player.x + 240, y: player.y - 120 };
}

function inBounds(world, threat) {
  return threat.x > -40 && threat.y > -40 && threat.x < world.map.w * 40 + 40 && threat.y < world.map.h * 40 + 40;
}
