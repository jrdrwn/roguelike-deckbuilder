// Emberdeep — card definitions and deck helpers.
// Every card is data here; the effect of each card id lives in game.js (playCard).
// No imports, no network: this file only defines plain data and small helpers.

const CARD_DEFS = {
  strike:     { id: 'strike',     name: 'Strike',       cost: 1, type: 'attack', target: 'enemy', emoji: '⚔️', text: 'Deal 6 damage.' },
  guard:      { id: 'guard',      name: 'Guard',        cost: 1, type: 'skill',  target: 'self',  emoji: '🛡️', text: 'Gain 5 Block.' },
  kindle:     { id: 'kindle',     name: 'Kindle',       cost: 0, type: 'skill',  target: 'self',  emoji: '🔥', text: 'Gain 2 Energy. Draw 1 card.' },
  cinder:     { id: 'cinder',     name: 'Cinder Slash', cost: 1, type: 'attack', target: 'enemy', emoji: '🌋', text: 'Deal 8 damage. Apply 2 Burn.' },
  heavy:      { id: 'heavy',      name: 'Heavy Blow',   cost: 2, type: 'attack', target: 'enemy', emoji: '🔨', text: 'Deal 12 damage.' },
  ironwall:   { id: 'ironwall',   name: 'Iron Wall',    cost: 2, type: 'skill',  target: 'self',  emoji: '🧱', text: 'Gain 11 Block.' },
  quickstep:  { id: 'quickstep',  name: 'Quick Step',   cost: 0, type: 'skill',  target: 'self',  emoji: '💨', text: 'Draw 2 cards.' },
  spark:      { id: 'spark',      name: 'Spark',        cost: 1, type: 'attack', target: 'all',   emoji: '✨', text: 'Deal 4 damage to ALL enemies.' },
  leech:      { id: 'leech',      name: 'Leech',        cost: 1, type: 'attack', target: 'enemy', emoji: '🩸', text: 'Deal 5 damage. Heal 5 HP.' },
  focus:      { id: 'focus',      name: 'Focus',        cost: 1, type: 'skill',  target: 'self',  emoji: '🎯', text: 'Gain 2 Energy.' },
  riposte:    { id: 'riposte',    name: 'Riposte',      cost: 1, type: 'attack', target: 'enemy', emoji: '🤺', text: 'Deal 4 damage. Gain 4 Block.' },
  backstab:   { id: 'backstab',   name: 'Backstab',     cost: 1, type: 'attack', target: 'enemy', emoji: '🗡️', text: 'Deal 7 damage. +4 if the target is Burning.' },
  whetstone:  { id: 'whetstone',  name: 'Whetstone',    cost: 1, type: 'skill',  target: 'self',  emoji: '🪓', text: 'Your attacks deal +4 damage this turn.' },
  secondwind: { id: 'secondwind', name: 'Second Wind',  cost: 1, type: 'skill',  target: 'self',  emoji: '🌬️', text: 'Draw 1 card. Gain 3 Block.' },
  nova:       { id: 'nova',       name: 'Ember Nova',   cost: 2, type: 'attack', target: 'all',   emoji: '☄️', text: 'Deal 10 damage to ALL enemies. Apply 3 Burn.' },
  stoneskin:  { id: 'stoneskin',  name: 'Stone Skin',   cost: 1, type: 'skill',  target: 'self',  emoji: '🪨', text: 'Gain 7 Block. Draw 1 card.' },
  sneak:      { id: 'sneak',      name: 'Sneak',        cost: 0, type: 'attack', target: 'enemy', emoji: '🥷', text: 'Deal 3 damage. Draw 1 card.' },
  rally:      { id: 'rally',      name: 'Rally',        cost: 1, type: 'skill',  target: 'self',  emoji: '📯', text: 'Heal 6 HP. Draw 1 card.' },
};

// The deck every run starts with: five Strikes, four Guards, one Kindle.
const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike', 'strike',
  'guard', 'guard', 'guard', 'guard',
  'kindle',
];

// Cards that can appear as a reward after a fight.
const REWARD_POOL = [
  'cinder', 'heavy', 'ironwall', 'quickstep', 'spark', 'leech', 'focus',
  'riposte', 'backstab', 'whetstone', 'secondwind', 'nova', 'stoneskin',
  'sneak', 'rally',
];

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

// A card instance in a deck/hand/pile: just an id plus a unique handle.
function makeCard(id) {
  return { uid: Math.random().toString(36).slice(2, 10), id };
}

function cardDef(card) {
  return CARD_DEFS[card.id];
}

// Three distinct random reward choices.
function rollRewardChoices() {
  return shuffle(REWARD_POOL).slice(0, 3);
}
