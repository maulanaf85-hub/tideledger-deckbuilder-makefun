// Canvas rendering: the harbour at dusk, foes with readable intents, your
// hand of ledger-cards fanned along the bottom, the tide gauge, the run map
// with its road ahead, and draft / shop / event / rest screens.

import { ACTS, VIEW } from './config.js';
import { cardForm, cardText, RARITY_COLORS } from './cards.js';
import { ROOM } from './map-gen.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '', cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
  return cy;
}

export function drawBackdrop(ctx, state, now) {
  const act = ACTS[state.act];
  const sky = ctx.createLinearGradient(0, 0, 0, 520);
  sky.addColorStop(0, act.sky);
  sky.addColorStop(1, act.sea);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // moon + stars
  ctx.fillStyle = '#f7efdb';
  ctx.beginPath(); ctx.arc(1130, 96, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = act.sky;
  ctx.beginPath(); ctx.arc(1146, 86, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173) % VIEW.width, sy = (i * 97) % 300;
    ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(now / 900 + i));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // distant masts and rooftops
  ctx.fillStyle = 'rgba(4,10,16,.55)';
  for (let i = 0; i < 9; i++) {
    const mx = 40 + i * 150;
    ctx.fillRect(mx, 330 - (i % 3) * 26, 5, 190);
    ctx.beginPath();
    ctx.moveTo(mx + 2, 336 - (i % 3) * 26);
    ctx.lineTo(mx + 44, 420);
    ctx.lineTo(mx + 2, 420);
    ctx.closePath(); ctx.fill();
  }
  // sea with tide wash rising as the tide gauge fills
  const tideY = 520 - state.tide * 7;
  ctx.fillStyle = act.sea;
  ctx.fillRect(0, tideY, VIEW.width, VIEW.height - tideY);
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 16) {
      const y = tideY + 14 + row * 34 + Math.sin(now / 620 + x / 90 + row) * 4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.globalAlpha = 0.5 - row * 0.1;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // quay deck
  ctx.fillStyle = act.deck;
  ctx.fillRect(0, 512, VIEW.width, 64);
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  for (let x = 0; x < VIEW.width; x += 86) ctx.fillRect(x, 512, 3, 64);
  ctx.fillStyle = 'rgba(255,255,255,.08)';
  ctx.fillRect(0, 512, VIEW.width, 4);
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(5,12,20,.88)';
  ctx.fillRect(0, 0, VIEW.width, 52);
  ctx.fillStyle = '#1d3a4d';
  ctx.fillRect(0, 52, VIEW.width, 2);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe38c';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('TIDELEDGER', 20, 34);
  ctx.fillStyle = '#93a7c4';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(ACTS[state.act].name, 196, 34);
  // hp
  bar(ctx, 520, 16, 210, 20, state.hp / state.maxHp, '#ff5a6e', `♥ ${state.hp}/${state.maxHp}`);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(`◉ ${state.gold} gold`, 760, 35);
  ctx.fillStyle = '#c8d6ea';
  ctx.fillText(`Deck ${state.deck.length}`, 900, 35);
  // relics row
  ctx.font = '13px Georgia, serif';
  state.relics.slice(0, 6).forEach((relic, i) => {
    const rx = 992 + i * 42;
    ctx.fillStyle = '#233650';
    roundRect(ctx, rx, 10, 38, 32, 7); ctx.fill();
    ctx.strokeStyle = '#c9a227'; ctx.stroke();
    ctx.fillStyle = '#ffe38c';
    ctx.textAlign = 'center';
    ctx.fillText(relic.glyph, rx + 19, 32);
    ctx.textAlign = 'left';
  });
  if (state.relics.length > 6) {
    ctx.fillStyle = '#93a7c4';
    ctx.fillText(`+${state.relics.length - 6}`, 992 + 6 * 42, 32);
  }
}

function bar(ctx, x, y, w, h, frac, color, text) {
  ctx.fillStyle = '#1a2636';
  roundRect(ctx, x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) { roundRect(ctx, x, y, Math.max(12, w * Math.min(1, frac)), h, 6); ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, x + w / 2, y + h - 5);
  ctx.textAlign = 'left';
}

const GLYPH_DRAW = {
  gull(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x, y, 34 * s, 24 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 30 * s, y - 18 * s, 15 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.moveTo(x + 42 * s, y - 18 * s); ctx.lineTo(x + 62 * s, y - 12 * s); ctx.lineTo(x + 42 * s, y - 8 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c8d6ea';
    ctx.beginPath(); ctx.ellipse(x - 6 * s, y - 4 * s, 24 * s, 13 * s, -0.4, 0, Math.PI * 2); ctx.fill();
    eye(ctx, x + 34 * s, y - 21 * s, s);
  },
  crab(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x, y, 40 * s, 27 * s, 0, 0, Math.PI * 2); ctx.fill();
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.arc(x + side * 52 * s, y - 22 * s, 17 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 6 * s;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x + side * 34 * s, y + (8 + i * 8) * s);
        ctx.lineTo(x + side * 58 * s, y + (22 + i * 9) * s);
        ctx.stroke();
      }
    }
    eye(ctx, x - 12 * s, y - 26 * s, s); eye(ctx, x + 12 * s, y - 26 * s, s);
  },
  hood(ctx, x, y, s, color) {
    robe(ctx, x, y, s, color);
    ctx.fillStyle = '#0d1520';
    ctx.beginPath(); ctx.arc(x, y - 30 * s, 17 * s, 0, Math.PI * 2); ctx.fill();
    eye(ctx, x - 6 * s, y - 31 * s, s, '#6be8d4'); eye(ctx, x + 6 * s, y - 31 * s, s, '#6be8d4');
  },
  wraith(ctx, x, y, s, color) {
    ctx.globalAlpha = 0.88;
    robe(ctx, x, y, s, color);
    ctx.globalAlpha = 1;
    eye(ctx, x - 7 * s, y - 32 * s, s, '#0d2a3d'); eye(ctx, x + 7 * s, y - 32 * s, s, '#0d2a3d');
  },
  hound(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x, y, 40 * s, 23 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 38 * s, y - 16 * s, 17 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x + 48 * s, y - 12 * s, 18 * s, 10 * s);
    ctx.beginPath(); ctx.moveTo(x + 28 * s, y - 30 * s); ctx.lineTo(x + 36 * s, y - 48 * s); ctx.lineTo(x + 42 * s, y - 28 * s); ctx.closePath(); ctx.fill();
    for (const lx of [-26, -12, 20, 32]) ctx.fillRect(x + lx * s, y + 16 * s, 8 * s, 24 * s);
    eye(ctx, x + 42 * s, y - 20 * s, s);
  },
  spider(ctx, x, y, s, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 5 * s;
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + side * 16 * s, y);
      ctx.lineTo(x + side * 52 * s, y + (-26 + i * 17) * s);
      ctx.stroke();
    }
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, 26 * s, 0, Math.PI * 2); ctx.fill();
    eye(ctx, x - 8 * s, y - 6 * s, s, '#ff5a6e'); eye(ctx, x + 8 * s, y - 6 * s, s, '#ff5a6e');
  },
  skeleton(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y - 34 * s, 19 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 9 * s, y - 20 * s, 18 * s, 9 * s);
    ctx.strokeStyle = color; ctx.lineWidth = 5 * s;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(x, y + (-6 + i * 11) * s, (20 - i * 2) * s, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
    eye(ctx, x - 7 * s, y - 36 * s, s, '#14100c'); eye(ctx, x + 7 * s, y - 36 * s, s, '#14100c');
  },
  monkey(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, 30 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8c39a';
    ctx.beginPath(); ctx.ellipse(x, y + 4 * s, 19 * s, 16 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x - 30 * s, y - 8 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 30 * s, y - 8 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
    eye(ctx, x - 8 * s, y - 4 * s, s); eye(ctx, x + 8 * s, y - 4 * s, s);
  },
  lantern(ctx, x, y, s, color) {
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 70 * s);
    glow.addColorStop(0, 'rgba(255,217,122,.8)');
    glow.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 70 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c2114';
    ctx.fillRect(x - 22 * s, y - 34 * s, 44 * s, 68 * s);
    ctx.fillStyle = color;
    ctx.fillRect(x - 15 * s, y - 25 * s, 30 * s, 50 * s);
    eye(ctx, x - 7 * s, y - 6 * s, s, '#5d3d17'); eye(ctx, x + 7 * s, y - 6 * s, s, '#5d3d17');
  },
  golem(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    roundRect(ctx, x - 36 * s, y - 44 * s, 72 * s, 84 * s, 12 * s); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.fillRect(x - 36 * s, y - 10 * s, 72 * s, 6 * s);
    ctx.fillRect(x - 4 * s, y - 44 * s, 6 * s, 34 * s);
    ctx.fillStyle = '#5d8a6b';
    ctx.beginPath(); ctx.arc(x - 24 * s, y - 40 * s, 12 * s, 0, Math.PI * 2); ctx.fill();
    eye(ctx, x - 13 * s, y - 24 * s, s, '#ffd94d'); eye(ctx, x + 13 * s, y - 24 * s, s, '#ffd94d');
  },
  diver(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y - 22 * s, 27 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.beginPath(); ctx.arc(x, y - 22 * s, 27 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    ctx.fillStyle = '#0d2a3d';
    ctx.beginPath(); ctx.arc(x, y - 20 * s, 15 * s, 0, Math.PI * 2); ctx.fill();
    robe(ctx, x, y + 34 * s, s * 0.9, color);
    eye(ctx, x - 5 * s, y - 22 * s, s, '#6be8ff'); eye(ctx, x + 5 * s, y - 22 * s, s, '#6be8ff');
  },
  petrel(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x, y, 30 * s, 20 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 10 * s, y - 8 * s);
    ctx.quadraticCurveTo(x - 62 * s, y - 44 * s, x - 78 * s, y - 6 * s);
    ctx.quadraticCurveTo(x - 40 * s, y + 4 * s, x - 8 * s, y + 8 * s);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 26 * s, y - 14 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
    eye(ctx, x + 30 * s, y - 17 * s, s, '#ffd94d');
  },
};

function robe(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 30 * s, y + 42 * s);
  ctx.quadraticCurveTo(x - 34 * s, y - 30 * s, x, y - 46 * s);
  ctx.quadraticCurveTo(x + 34 * s, y - 30 * s, x + 30 * s, y + 42 * s);
  ctx.lineTo(x + 16 * s, y + 32 * s); ctx.lineTo(x + 5 * s, y + 44 * s);
  ctx.lineTo(x - 6 * s, y + 32 * s); ctx.lineTo(x - 17 * s, y + 44 * s);
  ctx.closePath(); ctx.fill();
}

function eye(ctx, x, y, s, color = '#14100c') {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, 3.2 * s, 0, Math.PI * 2); ctx.fill();
}

export function drawFoe(ctx, foe, x, y, scale, now) {
  const bob = Math.sin(now / 480 + foe.phase) * 5;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(x, y + 58 * scale, 52 * scale, 11 * scale, 0, 0, Math.PI * 2); ctx.fill();
  const draw = GLYPH_DRAW[foe.glyph] ?? GLYPH_DRAW.hood;
  draw(ctx, x, y + bob, scale, foe.color);
  if (foe.flash > 0) {
    ctx.globalAlpha = foe.flash * 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y + bob, 52 * scale, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // name + hp + block + statuses
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(5,12,20,.78)';
  const labelW = Math.max(150, foe.name.length * 9 + 30);
  roundRect(ctx, x - labelW / 2, y + 66 * scale, labelW, 52, 8); ctx.fill();
  ctx.fillStyle = foe.boss ? '#ff8a75' : '#ffffff';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(foe.name, x, y + 66 * scale + 20);
  bar(ctx, x - 62, y + 66 * scale + 27, 124, 15, foe.hp / foe.maxHp, '#ff5a6e', `${foe.hp}/${foe.maxHp}`);
  const statuses = [];
  if (foe.block > 0) statuses.push(`🛡${foe.block}`);
  if (foe.poison > 0) statuses.push(`☠${foe.poison}`);
  if (foe.weak > 0) statuses.push(`Weak ${foe.weak}`);
  if (foe.vuln > 0) statuses.push(`Vuln ${foe.vuln}`);
  if (foe.strength) statuses.push(`Str ${foe.strength > 0 ? '+' : ''}${foe.strength}`);
  if (statuses.length) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(statuses.join('  '), x, y + 66 * scale + 60);
  }
  // intent bubble — readable before the hit lands
  const intent = foe.intent;
  if (intent) {
    const iy = y - 96 * scale + bob;
    ctx.fillStyle = intent.kind === 'attack' ? '#7a1f2b' : intent.kind === 'buff' ? '#5d4a17' : '#1d4d5e';
    roundRect(ctx, x - 64, iy - 19, 128, 34, 17); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Georgia, serif';
    const text = intent.kind === 'attack' ? `⚔ ${intent.value}${intent.hits > 1 ? `×${intent.hits}` : ''}`
      : intent.kind === 'block' ? `🛡 ${intent.value}`
      : intent.kind === 'buff' ? `↑ ${intent.label}` : `✦ ${intent.label}`;
    ctx.fillText(text, x, iy + 4);
  }
  ctx.textAlign = 'left';
}

export function drawKeeper(ctx, state, now) {
  const x = 215, y = 415 + Math.sin(now / 540) * 4;
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(x, y + 62, 54, 11, 0, 0, Math.PI * 2); ctx.fill();
  robe(ctx, x, y, 1.25, '#1f5e5e');
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(x, y - 44, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#173f3f';
  ctx.beginPath(); ctx.arc(x, y - 50, 19, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 24, y - 52, 48, 6);
  eye(ctx, x - 6, y - 44, 1.1); eye(ctx, x + 6, y - 44, 1.1);
  // the great ledger under one arm, quill in hand
  ctx.fillStyle = '#5d3d17';
  roundRect(ctx, x + 26, y - 16, 44, 56, 4); ctx.fill();
  ctx.fillStyle = '#f7efdb';
  ctx.fillRect(x + 31, y - 11, 34, 46);
  ctx.strokeStyle = '#b39b63';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(x + 35, y - 2 + i * 9); ctx.lineTo(x + 61, y - 2 + i * 9); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 6);
  ctx.quadraticCurveTo(x - 58, y - 34, x - 40, y - 52);
  ctx.quadraticCurveTo(x - 26, y - 26, x - 26, y + 2);
  ctx.closePath(); ctx.fill();
  // block + strength chips
  ctx.textAlign = 'center';
  const chips = [];
  if (state.block > 0) chips.push(`🛡 Block ${state.block}`);
  if (state.strength) chips.push(`Strength +${state.strength}`);
  if (state.weak > 0) chips.push(`Weak ${state.weak}`);
  chips.forEach((chip, i) => {
    ctx.fillStyle = 'rgba(5,12,20,.85)';
    roundRect(ctx, x - 62, y + 74 + i * 30, 124, 25, 12); ctx.fill();
    ctx.strokeStyle = '#6be8d4'; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(chip, x, y + 74 + i * 30 + 17);
  });
  ctx.textAlign = 'left';
}

export function drawCard(ctx, card, x, y, w, h, { flooded = false, hover = false, playable = true, price = null } = {}) {
  const f = cardForm(card, flooded);
  const rarity = RARITY_COLORS[card.rarity] ?? '#b8c4d4';
  ctx.save();
  if (hover) { ctx.translate(x + w / 2, y + h / 2); ctx.scale(1.07, 1.07); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  roundRect(ctx, x + 4, y + 6, w, h, 14); ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, flooded ? '#173d52' : '#24344d');
  grad.addColorStop(1, flooded ? '#0f2c3d' : '#16233a');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = playable ? rarity : '#54657c';
  ctx.lineWidth = hover ? 3.4 : 2.2;
  ctx.stroke();
  // art window: suit glyph over waves
  ctx.fillStyle = flooded ? '#1d5e7a' : '#2c4a6e';
  roundRect(ctx, x + 10, y + 56, w - 20, h * 0.3, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)';
  ctx.lineWidth = 1.2;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let px = 0; px <= w - 24; px += 8) {
      const py = y + 66 + row * 18 + Math.sin(px / 22 + row) * 3;
      if (px === 0) ctx.moveTo(x + 12 + px, py); else ctx.lineTo(x + 12 + px, py);
    }
    ctx.stroke();
  }
  ctx.fillStyle = rarity;
  ctx.font = `${Math.round(h * 0.2)}px Georgia, serif`;
  ctx.textAlign = 'center';
  const glyph = f.dmg || f.dmgAll ? '⚔' : f.block ? '🛡' : f.poison || f.poisonAll ? '☠'
    : f.heal ? '♥' : f.gold ? '◉' : f.draw ? '✦' : f.strength ? '↑' : '≈';
  ctx.fillText(glyph, x + w / 2, y + 56 + h * 0.23);
  // name
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${w > 170 ? 15.5 : 14}px Georgia, serif`;
  wrapText(ctx, f.displayName, x + w / 2 + 8, y + 21, w - 58, 16);
  // cost orb
  ctx.fillStyle = playable ? '#1d7a8c' : '#3a4a5e';
  ctx.beginPath(); ctx.arc(x + 20, y + 20, 16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffe38c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(String(f.cost), x + 20, y + 27);
  // rarity ribbon + text
  ctx.fillStyle = rarity;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText(card.rarity.toUpperCase() + (flooded ? ' · FLOODED' : ''), x + w / 2, y + 72 + h * 0.3);
  ctx.fillStyle = '#e8eef7';
  ctx.font = `${w > 170 ? 14.5 : 13.5}px Georgia, serif`;
  wrapText(ctx, cardText(f), x + w / 2, y + 94 + h * 0.3, w - 24, 18);
  if (price !== null) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(`◉ ${price}`, x + w / 2, y + h - 12);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawCombatHud(ctx, state, now) {
  // energy orbs
  for (let i = 0; i < state.maxEnergy; i++) {
    const x = 56 + i * 46, y = 648;
    ctx.fillStyle = i < state.energy ? '#1d9db8' : '#22344d';
    ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffe38c'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', x, y + 6);
  }
  ctx.fillStyle = '#c8d6ea';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(`Energy ${state.energy}/${state.maxEnergy}`, 56 + state.maxEnergy * 23 - 23, 690);
  // tide gauge
  const tx = 56, ty = 706;
  ctx.fillStyle = '#93a7c4';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.flooded ? 'TIDE — FLOODED!' : 'TIDE', tx, ty - 6);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i < state.tide ? (state.flooded ? '#ff8a75' : '#2e9db8') : '#22344d';
    roundRect(ctx, tx + i * 21, ty, 17, 15, 4); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(`${state.tide}`, tx + 8 * 21 + 6, ty + 13);
  // piles
  pile(ctx, 1150, 648, state.drawPile.length, 'DRAW', '#2c4a6e');
  pile(ctx, 1218, 648, state.discardPile.length, 'DISCARD', '#4d3442');
  // end turn button
  const btn = { x: 1078, y: 548, w: 172, h: 56 };
  const hover = state.mouse.x >= btn.x && state.mouse.x <= btn.x + btn.w &&
    state.mouse.y >= btn.y && state.mouse.y <= btn.y + btn.h;
  ctx.fillStyle = hover ? '#b3542e' : '#8a3d20';
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 14); ctx.fill();
  ctx.strokeStyle = '#ffe38c'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('END TURN ⏎', btn.x + btn.w / 2, btn.y + 36);
  state.clickables.push({ ...btn, action: () => state.endTurn() });
  ctx.textAlign = 'left';
  void now;
}

function pile(ctx, x, y, count, label, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x - 26, y - 36, 52, 72, 8); ctx.fill();
  ctx.strokeStyle = '#c8d6ea'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(count), x, y + 2);
  ctx.font = 'bold 10px Georgia, serif';
  ctx.fillStyle = '#c8d6ea';
  ctx.fillText(label, x, y + 50);
  ctx.textAlign = 'left';
}

export function drawHand(ctx, state) {
  const hand = state.hand;
  const cardW = 168, cardH = 238;
  const totalW = Math.min(880, hand.length * 178);
  const startX = 640 - totalW / 2;
  hand.forEach((card, i) => {
    const cx = hand.length === 1 ? 640 - cardW / 2 : startX + (totalW - cardW) * (i / Math.max(1, hand.length - 1));
    const hover = state.hoverCard === i;
    const cy = hover ? 540 : 578 + Math.abs(i - (hand.length - 1) / 2) * 7;
    const playable = card.cost <= state.energy || (state.freeFirst && i === 0);
    state.clickables.push({
      x: cx, y: cy, w: cardW, h: cardH,
      action: () => state.playCard(i),
      hoverIndex: i,
    });
    drawCard(ctx, card, cx, cy, cardW, cardH, { flooded: state.flooded, hover, playable });
    // hotkey number
    ctx.fillStyle = 'rgba(5,12,20,.85)';
    ctx.beginPath(); ctx.arc(cx + cardW - 18, cy + 18, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe38c';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), cx + cardW - 18, cy + 23);
    ctx.textAlign = 'left';
  });
}

export function drawFloaters(ctx, state) {
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = `bold ${f.size}px Georgia, serif`;
    ctx.fillStyle = 'rgba(0,0,0,.7)';
    ctx.fillText(f.text, f.x + 2, f.y + 2);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function drawMap(ctx, state, now) {
  ctx.fillStyle = 'rgba(5,12,20,.55)';
  ctx.fillRect(0, 54, VIEW.width, VIEW.height - 54);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe38c';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(ACTS[state.act].name, 640, 112);
  ctx.fillStyle = '#c8d6ea';
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText('Chart your course — 16 rooms, one boss, no way back.', 640, 140);
  // roads
  for (const node of state.mapNodes) {
    for (const nextId of node.next) {
      const target = state.mapNodes[nextId];
      const reachable = state.reachable.has(node.id) && state.reachable.has(nextId);
      ctx.strokeStyle = node.done && target.done ? '#ffe38c' : reachable ? 'rgba(255,227,140,.85)' : 'rgba(147,167,196,.4)';
      ctx.lineWidth = reachable ? 3.4 : 2;
      ctx.setLineDash(node.done ? [] : [7, 7]);
      ctx.beginPath();
      ctx.moveTo(node.x, node.y + 40);
      ctx.quadraticCurveTo((node.x + target.x) / 2, (node.y + target.y) / 2 + 40, target.x, target.y + 40);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const node of state.mapNodes) {
    const room = ROOM[node.type];
    const isCurrent = node.id === state.currentNode;
    const canGo = state.reachable.has(node.id) && !node.done;
    const r = node.type === 'boss' ? 40 : 31;
    if (canGo) {
      ctx.strokeStyle = `rgba(255,227,140,${0.6 + 0.4 * Math.sin(now / 300)})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(node.x, node.y + 40, r + 9, 0, Math.PI * 2); ctx.stroke();
      state.clickables.push({
        x: node.x - r - 8, y: node.y + 40 - r - 8, w: (r + 8) * 2, h: (r + 8) * 2,
        action: () => state.enterNode(node),
      });
    }
    ctx.fillStyle = node.done ? '#2e4d3a' : isCurrent ? '#5e4a17' : '#16283e';
    ctx.beginPath(); ctx.arc(node.x, node.y + 40, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = room.color;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = room.color;
    ctx.font = `${node.type === 'boss' ? 34 : 27}px Georgia, serif`;
    ctx.fillText(node.done ? '✓' : room.icon, node.x, node.y + 40 + 10);
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillStyle = '#e8eef7';
    ctx.fillText(room.label, node.x, node.y + 40 + r + 20);
    if (isCurrent) {
      ctx.fillStyle = '#ffe38c';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText('▼ YOU', node.x, node.y + 40 - r - 14);
    }
  }
  ctx.textAlign = 'left';
}

export function drawChoiceScreen(ctx, state) {
  ctx.fillStyle = 'rgba(5,12,20,.78)';
  ctx.fillRect(0, 54, VIEW.width, VIEW.height - 54);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe38c';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText(state.choiceTitle, 640, 140);
  ctx.fillStyle = '#c8d6ea';
  ctx.font = 'italic 18px Georgia, serif';
  wrapText(ctx, state.choiceText, 640, 178, 880, 25);
  ctx.textAlign = 'left';
}
