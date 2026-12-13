// Tideledger — a roguelike deckbuilder of harbour accounts. State machine:
// title -> map -> combat / draft / shop / event / rest -> next act -> victory.
// Combat: 3 energy, a hand of ledger-cards, foes with readable intents, and
// the tide — every card played raises it; at the break your cards flood.

import { ACTS, BOSSES, EVENTS, FOE_ARCHETYPES, FOE_TEMPERS, RELIC_KINDS, RELIC_MATERIALS, TUNING, VIEW } from './config.js';
import { makeRng } from './random.js';
import { buildActMap } from './map-gen.js';
import { cardForm, cardPrice, draftChoices, starterDeck } from './cards.js';
import { drawBackdrop, drawCard, drawChoiceScreen, drawCombatHud, drawFloaters, drawFoe, drawHand, drawKeeper, drawMap, drawTopBar, roundRect } from './render.js';
import { stageShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const rng = makeRng(params.get('seed') ?? 'tideledger');

const RELIC_GLYPHS = ['▦', '⚗', '≈', '✒', '⬢', '◉', '◐', '⚓', '✦', '▩', '❀', '♪', '●', '†', '▤', '✧'];

const state = {
  mode: 'title',
  frozen: false,
  act: 0,
  hp: TUNING.maxHp, maxHp: TUNING.maxHp,
  gold: TUNING.startGold,
  deck: [], relics: [],
  mapNodes: [], currentNode: 0, reachable: new Set(),
  foes: [], hand: [], drawPile: [], discardPile: [],
  energy: TUNING.energy, maxEnergy: TUNING.energy,
  block: 0, strength: 0, weak: 0, tide: 0, flooded: false,
  turn: 1, freeFirst: false, targetIndex: 0,
  mouse: { x: 0, y: 0 }, hoverCard: -1, clickables: [],
  floaters: [], choiceTitle: '', choiceText: '',
  draftCards: [], shopCards: [], eventChoices: [], pendingGold: 0,
  stats: { fights: 0, elites: 0, bosses: 0, cardsPlayed: 0, goldEarned: 0, rooms: 0 },
};

function hasRelic(kindName) {
  return state.relics.some((r) => r.kind === kindName);
}

function gainRelic() {
  const owned = new Set(state.relics.map((r) => r.name));
  for (let tries = 0; tries < 40; tries++) {
    const kind = rng.pick(RELIC_KINDS);
    const material = rng.pick(RELIC_MATERIALS);
    const name = `${material} ${kind.name}`;
    if (owned.has(name)) continue;
    const relic = { name, kind: kind.name, rule: kind.rule, glyph: RELIC_GLYPHS[RELIC_KINDS.indexOf(kind)] };
    state.relics.push(relic);
    if (kind.name === 'Salt Cake') { state.maxHp += 8; state.hp += 8; }
    return relic;
  }
  return null;
}

function startRun() {
  state.act = 0;
  state.hp = TUNING.maxHp;
  state.maxHp = TUNING.maxHp;
  state.gold = TUNING.startGold;
  state.deck = starterDeck();
  state.relics = [];
  state.stats = { fights: 0, elites: 0, bosses: 0, cardsPlayed: 0, goldEarned: 0, rooms: 0 };
  loadAct(0);
  state.mode = 'map';
}
state.startRun = startRun;

function loadAct(act) {
  state.act = act;
  state.mapNodes = buildActMap(act, rng);
  state.currentNode = 0;
  state.mapNodes[0].done = true;
  refreshReachable();
}

function refreshReachable() {
  state.reachable = new Set(state.mapNodes[state.currentNode].next);
}

function makeFoe(act, { elite = false, boss = false } = {}) {
  const arch = rng.pick(FOE_ARCHETYPES);
  const temper = FOE_TEMPERS[Math.min(3, act + (elite ? 1 : 0))];
  const hpScale = 1 + act * 0.45 + (elite ? 0.55 : 0) + (boss ? 2.6 : 0);
  const foe = {
    name: boss ? BOSSES[Math.min(BOSSES.length - 1, act * 3 + rng.int(0, 2))] : `${temper}${arch.name}`,
    glyph: arch.glyph,
    color: arch.color,
    maxHp: Math.round(arch.hp * hpScale * rng.range(0.92, 1.12)),
    dmg: Math.round(arch.dmg * (1 + act * 0.3) * (elite ? 1.25 : 1) * (boss ? 1.5 : 1)),
    block: 0, poison: 0, weak: 0, vuln: 0, strength: 0,
    boss, elite, phase: rng.range(0, 6.28), flash: 0, intent: null,
  };
  foe.hp = foe.maxHp;
  rollIntent(foe);
  return foe;
}

function rollIntent(foe) {
  const roll = rng.next();
  if (roll < 0.58) {
    const hits = rng.chance(0.22) ? 2 : 1;
    foe.intent = { kind: 'attack', value: Math.max(1, Math.round(foe.dmg / hits)), hits };
  } else if (roll < 0.76) {
    foe.intent = { kind: 'block', value: Math.round(foe.dmg * 0.9) };
  } else if (roll < 0.9) {
    foe.intent = { kind: 'buff', label: 'Strength', value: foe.boss ? 3 : 2 };
  } else {
    foe.intent = { kind: 'debuff', label: 'Weak', value: 1 };
  }
}

function startCombat(node) {
  state.mode = 'combat';
  state.nodeType = node.type;
  const count = node.type === 'boss' ? 1 : node.type === 'elite' ? rng.int(1, 2) : rng.int(1, 3);
  state.foes = [];
  for (let i = 0; i < count; i++) {
    state.foes.push(makeFoe(state.act, { elite: node.type === 'elite', boss: node.type === 'boss' }));
  }
  if (node.type === 'boss') sfx.bell();
  state.drawPile = rng.shuffle([...state.deck]);
  state.discardPile = [];
  state.hand = [];
  state.block = hasRelic('Wax Seal') ? 4 : 0;
  state.strength = 0;
  state.weak = 0;
  state.tide = hasRelic('Tide Table') ? 2 : 0;
  state.turn = 1;
  state.targetIndex = 0;
  if (hasRelic('Fog Bell')) state.foes.forEach((f) => { f.weak = 1; });
  if (hasRelic('Diver\u2019s Knife') && state.foes.length) damageFoe(state.foes[0], 6);
  startTurn(true);
}
state.startCombat = startCombat;

function tideBreakPoint() {
  return hasRelic('Ember Wick') ? TUNING.tideBreak - 1 : TUNING.tideBreak;
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (!state.drawPile.length) {
      state.drawPile = rng.shuffle(state.discardPile);
      state.discardPile = [];
    }
    if (state.drawPile.length) state.hand.push(state.drawPile.pop());
  }
}

function startTurn(first = false) {
  state.energy = state.maxEnergy;
  state.freeFirst = hasRelic('Gull Feather');
  if (!first) state.block = 0;
  drawCards(TUNING.handSize + (first && hasRelic('Abacus') ? 1 : 0));
  state.flooded = state.tide >= tideBreakPoint();
}

function floater(x, y, text, color = '#ffffff', size = 26) {
  state.floaters.push({ x, y, text, color, size, life: 1.25, maxLife: 1.25 });
}
state.floater = floater;

function foePosition(index) {
  const n = state.foes.length;
  const spread = n === 1 ? [880] : n === 2 ? [760, 1010] : [660, 870, 1080];
  return { x: spread[index] ?? 880, y: 408 };
}

function damageFoe(foe, amount, ignoreBlock = false) {
  let dmg = amount;
  if (foe.vuln > 0) dmg = Math.round(dmg * 1.5);
  if (!ignoreBlock && foe.block > 0) {
    const absorbed = Math.min(foe.block, dmg);
    foe.block -= absorbed;
    dmg -= absorbed;
  }
  foe.hp -= dmg;
  foe.flash = 1;
  const index = state.foes.indexOf(foe);
  const pos = foePosition(index);
  floater(pos.x, pos.y - 110, dmg > 0 ? `-${dmg}` : 'BLOCKED', dmg > 0 ? '#ffd94d' : '#c8d6ea', 30);
  if (dmg > 0) sfx.hit(); else sfx.block();
  return dmg;
}

function targetFoe() {
  const alive = state.foes.filter((f) => f.hp > 0);
  if (!alive.length) return null;
  if (!state.foes[state.targetIndex] || state.foes[state.targetIndex].hp <= 0) {
    state.targetIndex = state.foes.indexOf(alive[0]);
  }
  return state.foes[state.targetIndex];
}

function playCard(index) {
  if (state.mode !== 'combat') return;
  const card = state.hand[index];
  if (!card) return;
  const free = state.freeFirst && index === 0;
  if (!free && card.cost > state.energy) {
    floater(640, 520, 'Not enough energy', '#ffb0a0', 22);
    return;
  }
  if (!free) state.energy -= card.cost;
  state.freeFirst = false;
  state.hand.splice(index, 1);
  state.discardPile.push(card);
  state.stats.cardsPlayed++;
  sfx.card();
  const f = cardForm(card, state.flooded);
  const target = targetFoe();
  const atkBonus = state.strength + (hasRelic('Iron Quill') ? 1 : 0);
  const weakFactor = state.weak > 0 ? 0.75 : 1;
  if (f.dmg && target) {
    const hits = f.hits ?? 1;
    for (let h = 0; h < hits; h++) {
      if (target.hp > 0) damageFoe(target, Math.round((f.dmg + atkBonus) * weakFactor));
    }
  }
  if (f.dmgAll) {
    for (const foe of state.foes) {
      if (foe.hp > 0) damageFoe(foe, Math.round((f.dmgAll + atkBonus) * weakFactor));
    }
  }
  if (f.block) { state.block += f.block; floater(215, 300, `+${f.block} Block`, '#6be8d4', 24); sfx.block(); }
  if (f.poison && target) { target.poison += f.poison; floater(foePosition(state.targetIndex).x, 300, `☠ ${f.poison}`, '#8fe388', 24); sfx.poison(); }
  if (f.poisonAll) state.foes.forEach((foe) => { foe.poison += f.poisonAll; });
  if (f.weak && target) target.weak += f.weak;
  if (f.vuln && target) target.vuln += f.vuln;
  if (f.weakAll) state.foes.forEach((foe) => { foe.weak += f.weakAll; });
  if (f.draw) drawCards(f.draw);
  if (f.energy) state.energy += f.energy;
  if (f.strength) { state.strength += f.strength; floater(215, 300, `Strength +${f.strength}`, '#ffd97a', 24); }
  if (f.heal) {
    state.hp = Math.min(state.maxHp, state.hp + f.heal);
    floater(215, 300, `+${f.heal} HP`, '#8fe388', 24);
  }
  if (f.gold) { state.gold += f.gold; sfx.coin(); floater(215, 330, `+${f.gold} gold`, '#ffd94d', 22); }

  // the ledger entry raises the tide
  state.tide = Math.min(8, state.tide + 1);
  if (!state.flooded && state.tide >= tideBreakPoint()) {
    state.flooded = true;
    sfx.tide();
    floater(640, 250, '🌊 THE TIDE BREAKS — FLOODED FORMS! 🌊', '#6be8ff', 30);
  }
  checkCombatEnd();
}
state.playCard = playCard;

function hurtPlayer(amount) {
  let dmg = amount;
  if (hasRelic('Anchor Charm')) dmg = Math.max(0, dmg - 1);
  if (state.block > 0) {
    const absorbed = Math.min(state.block, dmg);
    state.block -= absorbed;
    dmg -= absorbed;
  }
  state.hp -= dmg;
  floater(215, 280, dmg > 0 ? `-${dmg}` : 'BLOCKED', dmg > 0 ? '#ff8a75' : '#c8d6ea', 30);
  if (dmg > 0) sfx.hurt(); else sfx.block();
  if (state.hp <= 0) {
    state.hp = 0;
    state.mode = 'defeat';
    sfx.defeat();
  }
}

function endTurn() {
  if (state.mode !== 'combat') return;
  state.discardPile.push(...state.hand);
  state.hand = [];
  // foes act on their intents; the surge strengthens them while flooded
  for (const foe of state.foes) {
    if (foe.hp <= 0 || state.mode !== 'combat') continue;
    if (foe.poison > 0) {
      foe.hp -= foe.poison;
      const pos = foePosition(state.foes.indexOf(foe));
      floater(pos.x, pos.y - 110, `☠ -${foe.poison}`, '#8fe388', 26);
      foe.poison = Math.max(0, foe.poison - 1);
      if (foe.hp <= 0) continue;
    }
    foe.block = 0;
    const intent = foe.intent;
    if (intent.kind === 'attack') {
      const surge = state.flooded ? 2 : 0;
      const perHit = Math.max(1, Math.round((intent.value + foe.strength + surge) * (foe.weak > 0 ? 0.75 : 1)));
      for (let h = 0; h < intent.hits; h++) hurtPlayer(perHit);
    } else if (intent.kind === 'block') {
      foe.block += intent.value;
    } else if (intent.kind === 'buff') {
      foe.strength += intent.value;
    } else if (intent.kind === 'debuff') {
      state.weak += intent.value;
      floater(215, 300, 'Weak!', '#c8b8ff', 24);
    }
    if (foe.weak > 0) foe.weak--;
    if (foe.vuln > 0) foe.vuln--;
    rollIntent(foe);
  }
  if (state.weak > 0) state.weak--;
  state.turn++;
  if (state.mode === 'combat' && !checkCombatEnd()) startTurn();
}
state.endTurn = endTurn;

function checkCombatEnd() {
  if (state.mode !== 'combat') return true;
  if (!state.foes.every((f) => f.hp <= 0)) return false;
  state.stats.fights++;
  if (state.nodeType === 'elite') state.stats.elites++;
  if (state.nodeType === 'boss') state.stats.bosses++;
  let gold = rng.int(14, 26) + state.act * 8 + (state.nodeType === 'elite' ? 30 : 0) + (state.nodeType === 'boss' ? 80 : 0);
  if (hasRelic('Coin Purse')) gold = Math.round(gold * 1.25);
  state.gold += gold;
  state.stats.goldEarned += gold;
  state.pendingGold = gold;
  if (hasRelic('Brine Flask')) state.hp = Math.min(state.maxHp, state.hp + 2);
  sfx.coin();
  if (state.nodeType === 'elite' || (state.nodeType === 'boss')) {
    const relic = gainRelic();
    if (relic) state.pendingRelic = relic;
    if (state.nodeType === 'elite' && hasRelic('Storm Glass')) gainRelic();
  }
  if (hasRelic('Ledger Ribbon') && state.nodeType === 'boss') {
    const upgradable = state.deck.filter((c) => !c.upgraded);
    if (upgradable.length) rng.pick(upgradable).upgraded = true;
  }
  openDraft();
  return true;
}

function openDraft() {
  state.mode = 'draft';
  const count = 3 + (hasRelic('Manifest Page') ? 1 : 0);
  state.draftCards = draftChoices(rng, count, state.act);
  state.choiceTitle = state.nodeType === 'boss' ? 'The boss falls — claim your spoils' : 'Victory — draft a card';
  state.choiceText = `+${state.pendingGold} gold${state.pendingRelic ? ` · Relic: ${state.pendingRelic.name} (${state.pendingRelic.rule})` : ''}. Add one card to your ledger, or skip.`;
  state.pendingRelic = null;
  sfx.draft();
}

function finishNode() {
  state.mapNodes[state.currentNode].done = true;
  state.stats.rooms++;
  if (state.nodeType === 'boss') {
    if (state.act >= ACTS.length - 1) {
      state.mode = 'victory';
      sfx.victory();
      return;
    }
    loadAct(state.act + 1);
    state.mode = 'map';
    floater(640, 220, ACTS[state.act].name, '#ffe38c', 34);
    return;
  }
  refreshReachable();
  state.mode = 'map';
}
state.finishNode = finishNode;

function enterNode(node) {
  if (state.mode !== 'map' || !state.reachable.has(node.id) || node.done) return;
  state.currentNode = node.id;
  state.nodeType = node.type;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(node);
  } else if (node.type === 'shop') {
    state.mode = 'shop';
    state.shopCards = draftChoices(rng, 4, state.act);
    state.choiceTitle = 'The Low Tide Market';
    state.choiceText = `Gold: ${state.gold}. Buy a card, remove a card for 75, or leave.`;
  } else if (node.type === 'rest') {
    state.mode = 'rest';
    state.choiceTitle = 'A Dry Ledger-Desk';
    state.choiceText = 'Rest and heal 30% of max HP, or upgrade a card in your deck.';
  } else if (node.type === 'event') {
    state.mode = 'event';
    const event = rng.pick(EVENTS.filter((e) => e.act === state.act));
    state.choiceTitle = event.title;
    state.choiceText = event.text;
    state.eventChoices = [
      { label: 'Pay 40 gold — gain a relic', apply: () => { if (state.gold >= 40) { state.gold -= 40; gainRelic(); } } },
      { label: 'Risk it — lose 8 HP, draft a rare card', apply: () => { state.hp = Math.max(1, state.hp - 8); state.deck.push(draftChoices(rng, 1, 2)[0]); } },
      { label: 'Walk away', apply: () => {} },
    ];
  }
}
state.enterNode = enterNode;

function drawChoiceCards(ctx) {
  const cards = state.mode === 'draft' ? state.draftCards : state.shopCards;
  const cardW = 196, cardH = 272;
  const totalW = cards.length * (cardW + 26) - 26;
  const startX = 640 - totalW / 2;
  cards.forEach((card, i) => {
    if (!card) return;
    const x = startX + i * (cardW + 26), y = 238;
    const price = state.mode === 'shop'
      ? Math.round(cardPrice(card) * (hasRelic('Pearl Button') ? 0.8 : 1)) : null;
    const affordable = price === null || state.gold >= price;
    state.clickables.push({
      x, y, w: cardW, h: cardH,
      action: () => {
        if (state.mode === 'draft') {
          state.deck.push(card);
          sfx.draft();
          finishNode();
        } else if (affordable) {
          state.gold -= price;
          state.deck.push(card);
          state.shopCards[i] = null;
          sfx.coin();
        }
      },
    });
    drawCard(ctx, card, x, y, cardW, cardH, { playable: affordable, price });
  });
  // skip / leave / remove buttons
  const buttons = [];
  if (state.mode === 'draft') buttons.push({ label: 'Skip — take no card', action: () => finishNode() });
  if (state.mode === 'shop') {
    buttons.push({
      label: 'Remove a card (75 gold)',
      action: () => {
        if (state.gold >= 75 && state.deck.length > 5) {
          state.gold -= 75;
          const idx = state.deck.findIndex((c) => c.rarity === 'starter');
          state.deck.splice(idx >= 0 ? idx : 0, 1);
          sfx.coin();
        }
      },
    });
    buttons.push({ label: 'Leave the market', action: () => finishNode() });
  }
  buttons.forEach((btn, i) => {
    const w = 300, x = 640 - (buttons.length * (w + 20) - 20) / 2 + i * (w + 20), y = 552;
    drawButton(ctx, state, x, y, w, 52, btn.label, btn.action);
  });
}

function drawButton(ctx, state, x, y, w, h, label, action) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  ctx.fillStyle = hover ? '#2c5e7a' : '#1d3a4d';
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = '#ffe38c'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
  ctx.textAlign = 'left';
  state.clickables.push({ x, y, w, h, action });
}

function drawEventRest(ctx) {
  const options = state.mode === 'event'
    ? state.eventChoices.map((c) => ({ label: c.label, action: () => { c.apply(); finishNode(); } }))
    : [
      {
        label: `Rest — heal ${Math.round(state.maxHp * 0.3)} HP`,
        action: () => { state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.3)); finishNode(); },
      },
      {
        label: 'Upgrade a random card (+)',
        action: () => {
          const upgradable = state.deck.filter((c) => !c.upgraded);
          if (upgradable.length) rng.pick(upgradable).upgraded = true;
          finishNode();
        },
      },
    ];
  options.forEach((opt, i) => {
    drawButton(ctx, state, 390, 300 + i * 84, 500, 60, opt.label, opt.action);
  });
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(5,12,20,.62)';
  ctx.fillRect(0, 54, VIEW.width, VIEW.height - 54);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe38c';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('TIDELEDGER', 640, 220);
  ctx.fillStyle = '#c8d6ea';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Every card you play raises the tide. At the break, your cards flood — and so do the foes.', 640, 262);
  ctx.fillStyle = '#e8eef7';
  ctx.font = '19px Georgia, serif';
  const lines = [
    '240 cards in 720 forms · 64 relics · 48 foes · 9 bosses · 36 events',
    '3 acts × 16 rooms: battles, elites, shops, rests and a boss at the end of each chart.',
    'Click a card (or press 1–9) to play it · click a foe to target · End Turn when spent.',
    'Draft after every fight. Build the ledger that drowns the harbour last.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 330 + i * 36));
  drawButton(ctx, state, 490, 510, 300, 64, '⚓  SET SAIL', () => startRun());
  ctx.textAlign = 'left';
}

function drawEndScreen(ctx) {
  ctx.fillStyle = 'rgba(5,12,20,.78)';
  ctx.fillRect(0, 54, VIEW.width, VIEW.height - 54);
  ctx.textAlign = 'center';
  const won = state.mode === 'victory';
  ctx.fillStyle = won ? '#ffe38c' : '#ff8a75';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText(won ? 'THE LEDGER BALANCES' : 'THE TIDE TAKES THE LEDGER', 640, 200);
  ctx.fillStyle = '#e8eef7';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText(won
    ? 'Three acts charted, nine bosses audited, and the harbour owes YOU.'
    : `You fell in ${ACTS[state.act].name}, with ${state.hp} HP and a deck of ${state.deck.length}.`, 640, 242);
  const rows = [
    ['Rooms charted', String(state.stats.rooms)],
    ['Fights won', String(state.stats.fights)],
    ['Elites & bosses felled', `${state.stats.elites} + ${state.stats.bosses}`],
    ['Cards played', String(state.stats.cardsPlayed)],
    ['Deck size', String(state.deck.length)],
    ['Relics held', String(state.relics.length)],
    ['Gold earned', String(state.stats.goldEarned)],
  ];
  ctx.font = '19px Georgia, serif';
  rows.forEach(([k, v], i) => {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#93a7c4';
    ctx.fillText(k, 624, 306 + i * 34);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(v, 656, 306 + i * 34);
  });
  ctx.textAlign = 'center';
  if (state.relics.length) {
    ctx.fillStyle = '#ffe38c';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText(state.relics.slice(0, 4).map((r) => r.name).join(' · '), 640, 566);
  }
  drawButton(ctx, state, 490, 600, 300, 60, '⚓  SAIL AGAIN', () => startRun());
  ctx.textAlign = 'left';
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

canvas.addEventListener('mousemove', (ev) => {
  const rect = canvas.getBoundingClientRect();
  state.mouse.x = (ev.clientX - rect.left) * (VIEW.width / rect.width);
  state.mouse.y = (ev.clientY - rect.top) * (VIEW.height / rect.height);
  state.hoverCard = -1;
  for (const c of state.clickables) {
    if (c.hoverIndex !== undefined &&
        state.mouse.x >= c.x && state.mouse.x <= c.x + c.w &&
        state.mouse.y >= c.y && state.mouse.y <= c.y + c.h) {
      state.hoverCard = c.hoverIndex;
    }
  }
});
canvas.addEventListener('click', () => {
  if (state.frozen) return;
  // foe targeting first
  if (state.mode === 'combat') {
    for (let i = 0; i < state.foes.length; i++) {
      const pos = foePosition(i);
      if (Math.hypot(state.mouse.x - pos.x, state.mouse.y - pos.y) < 78 && state.foes[i].hp > 0) {
        state.targetIndex = i;
        return;
      }
    }
  }
  for (let i = state.clickables.length - 1; i >= 0; i--) {
    const c = state.clickables[i];
    if (state.mouse.x >= c.x && state.mouse.x <= c.x + c.w &&
        state.mouse.y >= c.y && state.mouse.y <= c.y + c.h) {
      c.action();
      return;
    }
  }
});
window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'enter') {
    if (state.mode === 'combat') endTurn();
    else if (state.mode === 'title' || state.mode === 'victory' || state.mode === 'defeat') startRun();
  } else if (key === 'm') setMuted(!isMuted());
  else if (/^[1-9]$/.test(key) && state.mode === 'combat') playCard(Number(key) - 1);
});

function render(now) {
  state.clickables = [];
  drawBackdrop(ctx, state, now);
  if (state.mode === 'combat' || state.mode === 'draft') {
    drawKeeper(ctx, state, now);
    state.foes.forEach((foe, i) => {
      if (foe.hp <= 0) return;
      const pos = foePosition(i);
      if (i === state.targetIndex && state.mode === 'combat') {
        ctx.strokeStyle = 'rgba(255,227,140,.9)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(pos.x, pos.y + 58, 66, 16, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffe38c';
        ctx.font = 'bold 15px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('▼ TARGET', pos.x, pos.y - 138);
        ctx.textAlign = 'left';
      }
      drawFoe(ctx, foe, pos.x, pos.y, foe.boss ? 1.45 : foe.elite ? 1.18 : 1, now);
    });
  }
  drawTopBar(ctx, state);
  if (state.mode === 'title') drawTitle(ctx);
  else if (state.mode === 'map') drawMap(ctx, state, now);
  else if (state.mode === 'combat') {
    drawCombatHud(ctx, state, now);
    drawHand(ctx, state);
    ctx.fillStyle = 'rgba(5,12,20,.8)';
    roundRect(ctx, 470, 66, 340, 34, 17); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Turn ${state.turn} · ${state.nodeType === 'boss' ? 'BOSS FIGHT' : state.nodeType === 'elite' ? 'ELITE FIGHT' : 'Battle'}`, 640, 89);
    ctx.textAlign = 'left';
  } else if (state.mode === 'draft' || state.mode === 'shop') {
    drawChoiceScreen(ctx, state);
    drawChoiceCards(ctx);
  } else if (state.mode === 'event' || state.mode === 'rest') {
    drawChoiceScreen(ctx, state);
    drawEventRest(ctx);
  } else if (state.mode === 'victory' || state.mode === 'defeat') {
    drawEndScreen(ctx);
  }
  drawFloaters(ctx, state);
}

function update(dt) {
  for (const f of state.floaters) { f.life -= dt; f.y -= 34 * dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  for (const foe of state.foes) foe.flash = Math.max(0, foe.flash - dt * 3);
}

state.gainRelic = gainRelic;
state.loadAct = loadAct;
state.refreshReachable = refreshReachable;
state.makeFoe = makeFoe;
state.rng = rng;
startRun();
state.mode = 'title';

const shot = params.get('shot');
if (shot && stageShot(state, shot)) {
  let frames = 0;
  const settle = (now) => {
    update(1 / 60);
    render(now);
    if (++frames < 12) requestAnimationFrame(settle);
    else window.__shotReady = true;
  };
  requestAnimationFrame(settle);
} else {
  let last = performance.now();
  const frame = (now) => {
    update(Math.min(0.05, (now - last) / 1000));
    last = now;
    render(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
