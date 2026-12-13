// Emberdeep — enemy definitions and intent helpers.
// An enemy cycles through its pattern of intents, one per round, so its next
// move is always telegraphed: the player plans around the intent it shows.

const ENEMY_DEFS = {
  soot: {
    id: 'soot', name: 'Soot Sprite', hp: 18, emoji: '👻', color: '#9aa7ff',
    patterns: [
      { type: 'attack', value: 5 },
      { type: 'attack', value: 7 },
      { type: 'block', value: 6 },
    ],
  },
  bat: {
    id: 'bat', name: 'Ember Bat', hp: 16, emoji: '🦇', color: '#ff9a5c',
    patterns: [
      { type: 'attack', value: 4 },
      { type: 'buff', value: 3 },
      { type: 'attack', value: 6 },
    ],
  },
  maw: {
    id: 'maw', name: 'Gravel Maw', hp: 26, emoji: '🪨', color: '#b8a88a',
    patterns: [
      { type: 'attack', value: 8 },
      { type: 'block', value: 8 },
      { type: 'attack', value: 4, times: 2 },
    ],
  },
  husk: {
    id: 'husk', name: 'Thorn Husk', hp: 30, emoji: '🌵', color: '#8fd07a',
    patterns: [
      { type: 'attack', value: 7 },
      { type: 'block', value: 10 },
      { type: 'attack', value: 8 },
    ],
  },
  stalker: {
    id: 'stalker', name: 'Gloom Stalker', hp: 42, emoji: '🌑', color: '#c77dff',
    patterns: [
      { type: 'attack', value: 10 },
      { type: 'attack', value: 7, times: 2 },
      { type: 'block', value: 12 },
    ],
  },
  warden: {
    id: 'warden', name: 'The Hollow Warden', hp: 64, emoji: '👑', color: '#ffd166',
    patterns: [
      { type: 'attack', value: 12 },
      { type: 'attack', value: 8, times: 2 },
      { type: 'block', value: 14 },
      { type: 'buff', value: 4 },
    ],
  },
};

// A live enemy in combat. intent is the move it will make on its next turn.
function makeEnemy(id) {
  const d = ENEMY_DEFS[id];
  return {
    id, name: d.name, emoji: d.emoji, color: d.color,
    hp: d.hp, maxHp: d.hp, block: 0, burn: 0, strength: 0,
    pattern: d.patterns, pIndex: 0, intent: null,
  };
}

// Advance to the enemy's next intent in its pattern.
function rollIntent(e) {
  e.intent = e.pattern[e.pIndex % e.pattern.length];
  e.pIndex++;
}

// Human-readable intent, with strength already added to attack numbers.
function intentText(e) {
  const it = e.intent;
  if (!it) return '';
  if (it.type === 'attack') {
    const v = it.value + e.strength;
    return '⚔️ ' + (it.times ? v + '×' + it.times : '' + v);
  }
  if (it.type === 'block') return '🛡️ ' + it.value;
  if (it.type === 'buff') return '✦ +' + it.value + ' STR';
  return '';
}

// Short plain-English line for the combat log.
function intentLine(e) {
  const it = e.intent;
  if (!it) return '';
  if (it.type === 'attack') {
    const v = it.value + e.strength;
    return e.name + ' attacks for ' + (it.times ? v + ' × ' + it.times : v) + '.';
  }
  if (it.type === 'block') return e.name + ' raises ' + it.value + ' Block.';
  if (it.type === 'buff') return e.name + ' gathers strength (+' + it.value + ').';
  return '';
}
