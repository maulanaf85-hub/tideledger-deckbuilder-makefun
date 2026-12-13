// Tideledger: three acts of harbour ledger-keeping against the rising tide.
// Every card you play is an entry in the ledger — and raises the tide by one.
// At tide 5 the water breaks: your cards gain their flooded form, but the
// foes ride the surge too. Finish the fight before the ledger drowns.

export const VIEW = { width: 1280, height: 800 };

export const ACTS = [
  { name: 'Act I — The Low Quay', rooms: 16, sky: '#0e2a3d', sea: '#14506e', deck: '#3d2c1c', accent: '#ffd97a' },
  { name: 'Act II — Customs & Kraken', rooms: 16, sky: '#1d1a3d', sea: '#2c2a6e', deck: '#2c2138', accent: '#c8b8ff' },
  { name: 'Act III — The Drowned Exchange', rooms: 16, sky: '#33131f', sea: '#5e1f33', deck: '#38202a', accent: '#ffb0a0' },
];

// 12 foe archetypes x 4 tempers = 48 foes; 9 named bosses guard the acts.
export const FOE_ARCHETYPES = [
  { name: 'Harbour Gull', glyph: 'gull', hp: 26, dmg: 6, color: '#e8eef7' },
  { name: 'Barnacle Brute', glyph: 'crab', hp: 44, dmg: 9, color: '#c96f4a' },
  { name: 'Tide Smuggler', glyph: 'hood', hp: 34, dmg: 8, color: '#5d8a6b' },
  { name: 'Ledger Wraith', glyph: 'wraith', hp: 30, dmg: 10, color: '#9fd8e8' },
  { name: 'Customs Hound', glyph: 'hound', hp: 38, dmg: 9, color: '#a8895a' },
  { name: 'Net Mender', glyph: 'spider', hp: 32, dmg: 7, color: '#7a6ba8' },
  { name: 'Salt Revenant', glyph: 'skeleton', hp: 40, dmg: 10, color: '#d8d2c0' },
  { name: 'Powder Monkey', glyph: 'monkey', hp: 28, dmg: 11, color: '#b3542e' },
  { name: 'Fog Lantern', glyph: 'lantern', hp: 36, dmg: 8, color: '#ffd97a' },
  { name: 'Dredge Golem', glyph: 'golem', hp: 58, dmg: 12, color: '#6b7a85' },
  { name: 'Pearl Diver', glyph: 'diver', hp: 42, dmg: 10, color: '#4a9db8' },
  { name: 'Storm Petrel', glyph: 'petrel', hp: 30, dmg: 9, color: '#5a6b8a' },
];
export const FOE_TEMPERS = ['', 'Frenzied ', 'Ancient ', 'Gilded '];
export const BOSSES = [
  'The Harbourmaster', 'Mother of Tides', 'The Ninth Auditor',
  'Kraken of the Manifest', 'The Drowned Chancellor', 'Widow Brine',
  'The Last Lighthouse', 'Admiral Undertow', 'THE LEDGER ITSELF',
];

// 16 relic kinds x 4 materials = 64 relics, each with a real rule.
export const RELIC_KINDS = [
  { name: 'Abacus', rule: 'Draw +1 card on turn 1' },
  { name: 'Brine Flask', rule: 'Heal 2 after every fight' },
  { name: 'Tide Table', rule: 'Start each fight at tide 2' },
  { name: 'Iron Quill', rule: 'Attacks deal +1 damage' },
  { name: 'Wax Seal', rule: 'Gain 4 Block on turn 1' },
  { name: 'Coin Purse', rule: '+25% gold from fights' },
  { name: 'Storm Glass', rule: 'Elites drop an extra relic' },
  { name: 'Anchor Charm', rule: 'Take 1 less damage per hit' },
  { name: 'Gull Feather', rule: 'First card each turn costs 0' },
  { name: 'Salt Cake', rule: '+8 max HP' },
  { name: 'Ledger Ribbon', rule: 'Upgrade a card after each boss' },
  { name: 'Fog Bell', rule: 'Enemies start Weak' },
  { name: 'Pearl Button', rule: 'Shops are 20% cheaper' },
  { name: 'Diver\u2019s Knife', rule: 'Deal 6 damage on turn 1' },
  { name: 'Manifest Page', rule: 'Draft choices +1 card' },
  { name: 'Ember Wick', rule: 'Flooded form at tide 4' },
];
export const RELIC_MATERIALS = ['Brass', 'Verdigris', 'Pearl', 'Emberglass'];

// 36 harbour events: a choice, a price, a story.
const EVENT_SEEDS = [
  ['The Sunken Strongbox', 'A strongbox glints under the pier, chained to a drowned clerk.'],
  ['Gulls With Opinions', 'A parliament of gulls has judged your ledger and found it wanting.'],
  ['The Night Ferry', 'A ferry with no lantern offers passage — for a memory, or gold.'],
  ['Customs Inspection', 'An officer demands to see every card you own. All of them. Twice.'],
  ['The Singing Net', 'A net hums a shanty in four-part harmony. It wants a verse.'],
  ['Bottled Storm', 'A bottle labelled "DO NOT SHAKE" is already shaking.'],
  ['The Widow\u2019s Ledger', 'Widow Brine keeps accounts older than the harbour. She offers a page.'],
  ['Low Tide Market', 'For one hour the seabed is a market. Everything is half price and damp.'],
  ['The Drowned Bell', 'Under the water, a bell tolls for a ship that has not sunk yet.'],
  ['Smuggler\u2019s Cache', 'Tea, silk, and something that ticks. The owner is not coming back.'],
  ['The Lighthouse Keeper', 'He has not slept in nine years. He will trade rest for stories.'],
  ['Kraken\u2019s Tithe', 'A tentacle rises, palm up, patient as a tax collector.'],
];
export const EVENTS = EVENT_SEEDS.flatMap(([title, text], i) => [
  { title, text, act: 0, seed: i },
  { title: `${title} — Again`, text: `${text} The tide remembers you.`, act: 1, seed: i },
  { title: `${title} — The Deep Version`, text: `${text} This time, the water is listening.`, act: 2, seed: i },
]);

export const TUNING = {
  maxHp: 72,
  energy: 3,
  handSize: 5,
  tideBreak: 5,
  startGold: 99,
};
