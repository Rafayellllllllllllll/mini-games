// Score at the top, lives in the corner, ring (wave) number, and the game-over board.

import { COLOUR, SCREEN, VIEW, WRIGHT } from './config.js';

function serif(size, weight = '700') {
  return `${weight} ${size}px Palatino Linotype, Palatino, Book Antiqua, Georgia, Liberation Serif, serif`;
}

function sans(size, weight = '700') {
  return `${weight} ${size}px system-ui, Segoe UI, Liberation Sans, sans-serif`;
}

export function drawHud(ctx, run) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = COLOUR.cream;
  ctx.font = sans(18, '600');
  ctx.fillText('HALOWRIGHT', VIEW.width / 2, 18);

  ctx.fillStyle = COLOUR.gold;
  ctx.font = sans(44, '800');
  ctx.fillText(String(run.score).padStart(6, '0'), VIEW.width / 2, 40);

  if (run.combo > 1 && run.screen === SCREEN.PLAY) {
    ctx.fillStyle = COLOUR.brass;
    ctx.font = sans(16, '700');
    ctx.fillText(`TEMPER  ×${run.combo.toFixed(2)}`, VIEW.width / 2, 88);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = COLOUR.linen;
  ctx.font = sans(16, '600');
  ctx.fillText('LIVES', 36, 22);
  for (let index = 0; index < WRIGHT.maxLives; index += 1) {
    const x = 44 + index * 28;
    const y = 58;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = index < run.lives ? COLOUR.gold : COLOUR.soot;
    ctx.fill();
    ctx.strokeStyle = COLOUR.brassDeep;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = COLOUR.linen;
  ctx.font = sans(16, '600');
  ctx.fillText('RING', VIEW.width - 36, 22);
  ctx.fillStyle = COLOUR.cream;
  ctx.font = sans(32, '800');
  ctx.fillText(String(run.wave).padStart(2, '0'), VIEW.width - 36, 44);

  if (run.banner && run.screen === SCREEN.PLAY) {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLOUR.warning;
    ctx.font = sans(20, '700');
    ctx.fillText(run.banner, VIEW.width / 2, 116);
  }

  if (run.screen === SCREEN.TITLE) drawTitle(ctx);
  if (run.screen === SCREEN.OVER) drawOver(ctx, run);
  ctx.restore();
}

function drawTitle(ctx) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(7, 5, 4, 0.42)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = COLOUR.gold;
  ctx.font = serif(86);
  ctx.fillText('HALOWRIGHT', VIEW.width / 2, 210);
  ctx.fillStyle = COLOUR.linen;
  ctx.font = sans(22, '600');
  ctx.fillText('PIN THE BROKEN HALO', VIEW.width / 2, 310);
  ctx.font = sans(18, '500');
  ctx.fillStyle = COLOUR.cream;
  ctx.fillText('A / D or arrows walk the rim. Mouse aims. Click or Space throws a rivet.', VIEW.width / 2, 470);
  ctx.fillText('Pin a plate at peak temper for a multiplier. Diving plates smash the sector you stand in.', VIEW.width / 2, 500);
  ctx.fillStyle = COLOUR.gold;
  ctx.font = sans(20, '700');
  ctx.fillText('CLICK, ENTER OR SPACE TO FORGE', VIEW.width / 2, 560);
}

function drawOver(ctx, run) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(7, 5, 4, 0.58)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = COLOUR.crimson;
  ctx.font = serif(78);
  ctx.fillText('HALO BROKEN', VIEW.width / 2, 180);
  ctx.fillStyle = COLOUR.linen;
  ctx.font = sans(20, '600');
  ctx.fillText(run.lastDeath || 'THE RING COULD NOT HOLD', VIEW.width / 2, 280);
  ctx.fillStyle = COLOUR.gold;
  ctx.font = sans(24, '700');
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 340);
  ctx.font = sans(64, '800');
  ctx.fillText(String(run.finalScore).padStart(6, '0'), VIEW.width / 2, 374);
  ctx.fillStyle = COLOUR.cream;
  ctx.font = sans(18, '600');
  ctx.fillText(`Reached ring ${String(run.wave).padStart(2, '0')}    Best temper ×${run.bestCombo.toFixed(2)}`, VIEW.width / 2, 460);
  ctx.fillStyle = COLOUR.gold;
  ctx.font = sans(20, '700');
  ctx.fillText('PRESS R OR CLICK TO FORGE AGAIN', VIEW.width / 2, 540);
}

export { serif, sans };
