// The card pool: 240 cards generated from 40 harbour verbs, 6 suits of cargo
// and real effect templates — each in 3 forms (plain, upgraded +, and the
// flooded form it takes when the tide breaks), 720 forms in all. Every card
// is playable: damage, block, draw, energy, poison, strength, vulnerable,
// weak, heal and gold, alone and in combination.

const VERBS = [
  ['Strike', 'dmg'], ['Ledger Cut', 'dmg'], ['Harpoon', 'dmg'], ['Broadside', 'dmgAll'],
  ['Anchor Drop', 'dmgBlock'], ['Cargo Slam', 'dmg'], ['Quill Jab', 'dmgDraw'], ['Net Cast', 'weak'],
  ['Tar Pot', 'poison'], ['Brine Splash', 'vuln'], ['Guard the Manifest', 'block'], ['Hull Plating', 'block'],
  ['Sandbag Wall', 'blockDraw'], ['Tide Ward', 'block'], ['Deep Breath', 'heal'], ['Salt Ration', 'healBlock'],
  ['Read the Table', 'draw'], ['Audit', 'drawEnergy'], ['Favourable Wind', 'energy'], ['Rigging Trick', 'draw'],
  ['Raise the Crew', 'strength'], ['Sharpen Hooks', 'strength'], ['Double Entry', 'dmgTwice'], ['Overcharge', 'dmgGold'],
  ['Smuggler\u2019s Cut', 'dmgGold'], ['Dredge', 'poisonAll'], ['Kraken\u2019s Grip', 'dmgWeak'], ['Fog Screen', 'blockWeak'],
  ['Lantern Swing', 'dmgVuln'], ['Keelhaul', 'dmg'], ['Manifest Error', 'draw'], ['Ballast Shift', 'blockEnergy'],
  ['Storm Surge', 'dmgAll'], ['Pearl Harvest', 'gold'], ['Wreck Salvage', 'goldDraw'], ['Bell Toll', 'dmgAllWeak'],
  ['Undertow', 'poison'], ['Gull Swarm', 'dmgTwice'], ['Iron Ration', 'heal'], ['Final Reckoning', 'finisher'],
];
const SUITS = ['of the Quay', 'of Brine', 'of Ledgers', 'of Gulls', 'of the Deep', 'of Embers'];
const RARITY = ['common', 'common', 'uncommon', 'uncommon', 'rare', 'rare'];

export const RARITY_COLORS = { common: '#b8c4d4', uncommon: '#6be8a8', rare: '#ffd94d', starter: '#e8eef7' };

function effectsFor(kind, tier) {
  const t = tier; // 0..5 by suit: later suits hit harder and cost more
  switch (kind) {
    case 'dmg': return { cost: t >= 4 ? 2 : 1, dmg: 6 + t * 2 };
    case 'dmgAll': return { cost: 2, dmgAll: 5 + t * 2 };
    case 'dmgBlock': return { cost: 1, dmg: 5 + t, block: 4 + t };
    case 'dmgDraw': return { cost: 1, dmg: 4 + t, draw: 1 };
    case 'dmgTwice': return { cost: 1, dmg: 3 + t, hits: 2 };
    case 'dmgGold': return { cost: 1, dmg: 5 + t, gold: 4 + t * 2 };
    case 'dmgWeak': return { cost: 1, dmg: 5 + t, weak: 1 };
    case 'dmgVuln': return { cost: 1, dmg: 5 + t, vuln: 1 };
    case 'dmgAllWeak': return { cost: 2, dmgAll: 4 + t, weakAll: 1 };
    case 'weak': return { cost: 0, weak: 2 };
    case 'vuln': return { cost: 0, vuln: 2 };
    case 'poison': return { cost: 1, poison: 4 + t * 2 };
    case 'poisonAll': return { cost: 2, poisonAll: 3 + t };
    case 'block': return { cost: 1, block: 7 + t * 2 };
    case 'blockDraw': return { cost: 1, block: 5 + t, draw: 1 };
    case 'blockWeak': return { cost: 1, block: 6 + t, weak: 1 };
    case 'blockEnergy': return { cost: 0, block: 3 + t, energy: 1 };
    case 'heal': return { cost: 1, heal: 5 + t * 2 };
    case 'healBlock': return { cost: 1, heal: 3 + t, block: 4 + t };
    case 'draw': return { cost: t >= 3 ? 1 : 0, draw: 2 };
    case 'drawEnergy': return { cost: 1, draw: 2, energy: 1 };
    case 'energy': return { cost: 0, energy: 1, draw: t >= 3 ? 1 : 0 };
    case 'strength': return { cost: 1, strength: 1 + (t >= 4 ? 1 : 0) };
    case 'gold': return { cost: 0, gold: 10 + t * 5 };
    case 'goldDraw': return { cost: 1, gold: 8 + t * 4, draw: 1 };
    case 'finisher': return { cost: 3, dmg: 18 + t * 3 };
    default: return { cost: 1, dmg: 6 };
  }
}

export const CARD_POOL = [];
for (let v = 0; v < VERBS.length; v++) {
  for (let s = 0; s < SUITS.length; s++) {
    const [verb, kind] = VERBS[v];
    CARD_POOL.push({
      id: v * SUITS.length + s,
      name: `${verb} ${SUITS[s]}`,
      kind,
      rarity: RARITY[s],
      ...effectsFor(kind, s),
    });
  }
}

export function starterDeck() {
  const strike = CARD_POOL.find((c) => c.name === 'Strike of the Quay');
  const guard = CARD_POOL.find((c) => c.name === 'Guard the Manifest of the Quay');
  const audit = CARD_POOL.find((c) => c.name === 'Audit of Brine');
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push({ ...strike, rarity: 'starter' });
  for (let i = 0; i < 4; i++) deck.push({ ...guard, rarity: 'starter' });
  deck.push({ ...audit, rarity: 'starter' });
  return deck.map((c, i) => ({ ...c, uid: `s${i}`, upgraded: false }));
}

let uidCounter = 1000;
export function draftChoices(rng, count, act) {
  const out = [];
  const seen = new Set();
  while (out.length < count) {
    const roll = rng.next();
    const rarity = roll < 0.55 - act * 0.08 ? 'common' : roll < 0.88 ? 'uncommon' : 'rare';
    const options = CARD_POOL.filter((c) => c.rarity === rarity && !seen.has(c.id));
    const card = rng.pick(options);
    seen.add(card.id);
    out.push({ ...card, uid: `c${uidCounter++}`, upgraded: false });
  }
  return out;
}

// A card's three forms: plain, upgraded (+), flooded (tide at break point).
export function cardForm(card, flooded) {
  const up = card.upgraded ? 1 : 0;
  const fl = flooded ? 1 : 0;
  const boost = up * 3 + fl * 2;
  const f = { ...card };
  if (f.dmg) f.dmg += boost;
  if (f.dmgAll) f.dmgAll += up * 2 + fl * 2;
  if (f.block) f.block += boost;
  if (f.poison) f.poison += up * 2 + fl * 2;
  if (f.poisonAll) f.poisonAll += up + fl;
  if (f.heal) f.heal += boost;
  if (f.gold) f.gold += up * 5 + fl * 3;
  if (up && f.draw) f.draw += 1;
  f.displayName = card.name + (card.upgraded ? '+' : '') + (flooded ? ' ≈' : '');
  return f;
}

export function cardText(f) {
  const parts = [];
  if (f.dmg) parts.push(f.hits ? `Deal ${f.dmg} damage ${f.hits} times.` : `Deal ${f.dmg} damage.`);
  if (f.dmgAll) parts.push(`Deal ${f.dmgAll} damage to ALL foes.`);
  if (f.block) parts.push(`Gain ${f.block} Block.`);
  if (f.poison) parts.push(`Apply ${f.poison} Poison.`);
  if (f.poisonAll) parts.push(`Apply ${f.poisonAll} Poison to ALL.`);
  if (f.weak) parts.push(`Apply ${f.weak} Weak.`);
  if (f.vuln) parts.push(`Apply ${f.vuln} Vulnerable.`);
  if (f.weakAll) parts.push(`Apply ${f.weakAll} Weak to ALL.`);
  if (f.draw) parts.push(`Draw ${f.draw} card${f.draw > 1 ? 's' : ''}.`);
  if (f.energy) parts.push(`Gain ${f.energy} Energy.`);
  if (f.strength) parts.push(`Gain ${f.strength} Strength.`);
  if (f.heal) parts.push(`Heal ${f.heal} HP.`);
  if (f.gold) parts.push(`Gain ${f.gold} gold.`);
  parts.push('Tide +1.');
  return parts.join(' ');
}

export function cardPrice(card) {
  return card.rarity === 'rare' ? 150 : card.rarity === 'uncommon' ? 90 : 55;
}
