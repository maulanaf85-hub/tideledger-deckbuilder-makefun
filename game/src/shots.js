// Screenshot staging: ?shot=cover|map|draft|boss freezes real game states —
// a flooded-form elite fight in Act II, the Act II chart mid-route, a draft
// after victory, and the Act III boss. All rendered by the game's own code.

import { draftChoices } from './cards.js';

export function stageShot(state, shot) {
  const rng = state.rng;
  if (shot === 'cover') {
    state.startRun();
    state.loadAct(1);
    state.hp = 54; state.maxHp = 80; state.gold = 187;
    state.gainRelic(); state.gainRelic(); state.gainRelic(); state.gainRelic();
    state.deck.push(...draftChoices(rng, 6, 1));
    const elite = state.mapNodes.find((n) => n.type === 'elite') ?? state.mapNodes[5];
    state.currentNode = elite.id;
    state.startCombat({ type: 'elite' });
    while (state.foes.length < 2) state.foes.push(state.makeFoe(1, { elite: true }));
    // mid-fight: tide broken, foes hurt and poisoned, hand full of flooded cards
    state.tide = 6;
    state.flooded = true;
    state.turn = 4;
    state.energy = 2;
    state.block = 11;
    state.strength = 2;
    if (state.foes[0]) { state.foes[0].hp = Math.round(state.foes[0].maxHp * 0.58); state.foes[0].poison = 5; state.foes[0].vuln = 1; }
    if (state.foes[1]) { state.foes[1].hp = Math.round(state.foes[1].maxHp * 0.81); state.foes[1].block = 8; }
    state.hand = draftChoices(rng, 5, 1);
    state.hand[0].upgraded = true;
    state.discardPile = draftChoices(rng, 7, 1);
    state.floater(880, 250, '🌊 THE TIDE BREAKS — FLOODED FORMS! 🌊', '#6be8ff', 30);
  } else if (shot === 'map') {
    state.startRun();
    state.loadAct(1);
    state.hp = 61; state.maxHp = 80; state.gold = 203;
    state.gainRelic(); state.gainRelic(); state.gainRelic();
    state.deck.push(...draftChoices(rng, 8, 1));
    // walk a plausible route halfway across the chart
    let node = state.mapNodes[0];
    for (let step = 0; step < 4; step++) {
      const nextId = node.next[Math.min(step % 2, node.next.length - 1)];
      node = state.mapNodes[nextId];
      node.done = true;
      state.currentNode = node.id;
    }
    state.refreshReachable();
    state.mode = 'map';
  } else if (shot === 'draft') {
    state.startRun();
    state.loadAct(0);
    state.hp = 66; state.gold = 124;
    state.gainRelic(); state.gainRelic();
    state.startCombat({ type: 'elite' });
    state.foes.forEach((f) => { f.hp = 0; });
    state.tide = 5; state.flooded = true;
    state.pendingGold = 58;
    state.mode = 'draft';
    state.draftCards = draftChoices(rng, 3, 1);
    state.draftCards[1].upgraded = true;
    state.choiceTitle = 'Elite felled — draft a card';
    state.choiceText = '+58 gold · Relic claimed. Add one card to your ledger, or skip.';
  } else if (shot === 'boss') {
    state.startRun();
    state.loadAct(2);
    state.hp = 47; state.maxHp = 88; state.gold = 264;
    for (let i = 0; i < 7; i++) state.gainRelic();
    state.deck.push(...draftChoices(rng, 14, 2));
    const boss = state.mapNodes[state.mapNodes.length - 1];
    state.currentNode = boss.id;
    state.startCombat({ type: 'boss' });
    state.tide = 7;
    state.flooded = true;
    state.turn = 6;
    state.energy = 3;
    state.block = 14;
    state.strength = 3;
    if (state.foes[0]) {
      state.foes[0].hp = Math.round(state.foes[0].maxHp * 0.64);
      state.foes[0].poison = 9;
      state.foes[0].strength = 4;
    }
    state.hand = draftChoices(rng, 5, 2);
    state.hand[2].upgraded = true;
    state.discardPile = draftChoices(rng, 11, 2);
  } else {
    return false;
  }
  state.foes.forEach((f) => { f.flash = 0; });
  state.frozen = true;
  return true;
}
