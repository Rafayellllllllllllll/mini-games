// Slag sparks thrown when a plate overheats or smashes the rim.

import { CORE } from './config.js';
import { polar, radiusOf } from './halo.js';

export function createSlag() {
  return [];
}

export function clearSlag(sparks) {
  sparks.length = 0;
}

export function burstSlag(sparks, angle, radius, stream, count, outward) {
  for (let index = 0; index < count; index += 1) {
    const spread = angle + stream.float(-0.4, 0.4);
    const speed = stream.float(80, 220) * (outward ? 1 : -1);
    const origin = polar(spread, radius);
    sparks.push({
      x: origin.x,
      y: origin.y,
      vx: Math.cos(spread) * speed + stream.float(-40, 40),
      vy: Math.sin(spread) * speed + stream.float(-40, 40),
      life: stream.float(0.35, 0.7),
      age: 0,
      size: stream.float(2.5, 5.5),
    });
  }
}

export function stepSlag(sparks, dt) {
  for (let index = sparks.length - 1; index >= 0; index -= 1) {
    const spark = sparks[index];
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= 0.99;
    spark.vy *= 0.99;
    spark.age += dt;
    if (spark.age >= spark.life || radiusOf(spark.x, spark.y, CORE) < 40) {
      sparks.splice(index, 1);
    }
  }
}

export function slagHitsWright(sparks, point, radius) {
  for (let index = 0; index < sparks.length; index += 1) {
    const spark = sparks[index];
    if (Math.hypot(spark.x - point.x, spark.y - point.y) < radius + spark.size) {
      return true;
    }
  }
  return false;
}
